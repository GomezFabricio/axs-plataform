import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sql } from "@payloadcms/db-postgres";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { nuevaReferencia, pesos } from "@/cobros/dominio/dinero";
import type { SucesoDeCobro } from "@/cobros/eventos";
import { alSuceder, anotarSuceso, olvidarOyentes } from "@/cobros/eventos";
import { ErrorDelProveedor, MENSAJE_PROVEEDOR_NO_RESPONDIO } from "@/cobros/puertos";
import type { ProveedorDePagos } from "@/cobros/puertos";
import { conCandado } from "@/cobros/servicios/candado";
import { crearCobroUnico } from "@/cobros/servicios/cobroUnico";
import { CLAVE_DEL_CANDADO_DE_LA_CORRIDA, conciliar } from "@/cobros/servicios/conciliar";
import type { ResumenDeConciliar } from "@/cobros/servicios/conciliar";
import { guardarAviso } from "@/cobros/servicios/guardarAviso";
import { completarDebitoCortado } from "@/cobros/servicios/iniciarSuscripcion";
import { procesarAviso } from "@/cobros/servicios/procesarAviso";
import type { AvisoDePago, Clienta, Cobro, RevisionDeCobro, Suscripcion } from "@/payload-types";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import { crearAdministradorAxs, crearClienta, crearCobro, crearSuscripcion, obtenerPayloadDeTest, peticionDe } from "../../soporte/fabricas";

/**
 * `cobros:conciliar` (diseño de suscripciones y cobros, sección 10; D47, D49, D53, D58, nota a D74, D80): lo que pone de acuerdo lo guardado
 * con lo que dice Mercado Pago. Reprocesa los avisos que quedaron, completa los pedidos que se cortaron con su misma clave, consulta cada
 * débito que no está cancelado y aplica sus cobros por el mismo camino que un aviso, repite las cancelaciones que no entraron, busca lo que
 * Axs tiene que revisar y entrega los sucesos. Todo con el proveedor falso: ningún test llama a Mercado Pago.
 *
 * Las suscripciones de estos casos están pagadas hasta el 10 de marzo de 2027 a las 15:00 de Argentina y el reloj marca ese mismo día a las
 * 21:30 (00:30 del 11 en UTC). Cada test empieza sin suscripciones, cobros ni avisos: la corrida mira todos los de la base.
 */

const PAGADO_HASTA = new Date("2027-03-10T15:00:00.000-03:00").toISOString();
const UN_MES_DESPUES = new Date("2027-04-10T15:00:00.000-03:00").toISOString();
const MONTO = pesos(29900);
const CORREO = "pagadora@ejemplo.invalid";
const VUELTA = "https://axs.ejemplo.invalid/volver";
const SIN_NADA: ResumenDeConciliar = {
  avisosReprocesados: 0,
  pagosNuevos: 0,
  revisionesAbiertas: 0,
  cancelacionesRepetidas: 0,
  pedidosCompletados: 0,
  sucesosEntregados: 0,
  fallidas: 0,
  otraCorridaEnCurso: false,
};
/** Lo que el falso puede recibir de una corrida que no tiene nada cortado ni nada que cancelar: solo lecturas. */
const LECTURAS: ReadonlyArray<keyof ProveedorDePagos> = ["consultarSuscripcion", "cobrosDeLaSuscripcion", "consultarCobroDelDebito", "consultarPago", "pagosPorReferencia"];

let payload: Payload;
let deps: DependenciasDePrueba;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function vaciarLosCobros(): Promise<void> {
  for (const collection of ["sucesos-pendientes", "revisiones-de-cobros", "avisos-de-pago", "cobros", "suscripciones", "avisos-enviados"] as const) {
    await payload.db.deleteMany({ collection, where: { id: { exists: true } } });
  }
}

beforeEach(async () => {
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: "2027-03-10T21:30:00-03:00" });
  await vaciarLosCobros();
});

afterEach(() => {
  olvidarOyentes();
  vi.restoreAllMocks();
});

interface Caso {
  clienta: Clienta;
  suscripcion: Suscripcion;
  debito: { id: string };
}

/** Un débito en el falso con esa referencia y ese intento, autorizado por la clienta. */
async function debitoAutorizado(referencia: string, intento = 1): Promise<{ id: string }> {
  const debito = await deps.proveedor.crearSuscripcion(
    { referencia, monto: MONTO, periodicidad: "mensual", correoDelPagador: CORREO, urlDeRetorno: VUELTA, motivo: "Servicio mensual" },
    `${referencia}-${intento}`,
  );
  deps.proveedor.autorizarDebito(debito.id);
  return debito;
}

/** Una clienta con una suscripción automática activa, pagada hasta el 10 de marzo, con un débito vigente autorizado. */
async function unCaso(datos: Partial<Suscripcion> = {}): Promise<Caso> {
  contador += 1;
  const clienta = await crearClienta({ sinSuscripcion: true, nombre: `Rocío Galeano ${contador}` });
  const referencia = nuevaReferencia();
  const debito = await debitoAutorizado(referencia);
  const suscripcion = await crearSuscripcion(clienta, {
    referencia,
    estado: "activa",
    inicioDelServicio: new Date("2027-02-10T15:00:00.000-03:00").toISOString(),
    pagadoHasta: PAGADO_HASTA,
    correoDelPagador: CORREO,
    urlDeRetorno: VUELTA,
    debitos: [{ idDelDebito: debito.id, intento: 1, estado: "autorizado", vigente: true }],
    ...datos,
  });
  return { clienta, suscripcion, debito };
}

async function leer(suscripcion: Pick<Suscripcion, "id">): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id: suscripcion.id, depth: 0, overrideAccess: true });
}

async function cobrosDe(clienta: Pick<Clienta, "id">): Promise<Cobro[]> {
  const { docs } = await payload.find({ collection: "cobros", where: { clienta: { equals: clienta.id } }, sort: "id", depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

async function revisionesDe(clienta: Pick<Clienta, "id">, tipo?: RevisionDeCobro["tipo"]): Promise<RevisionDeCobro[]> {
  const { docs } = await payload.find({
    collection: "revisiones-de-cobros",
    where: { and: [{ clienta: { equals: clienta.id } }, ...(tipo === undefined ? [] : [{ tipo: { equals: tipo } }])] },
    sort: "id",
    depth: 0,
    overrideAccess: true,
    pagination: false,
  });
  return docs;
}

async function avisoGuardado(id: number): Promise<AvisoDePago> {
  return payload.findByID({ collection: "avisos-de-pago", id, depth: 0, overrideAccess: true });
}

/** Guarda el aviso que mandaría Mercado Pago por ese recurso, como lo hace la ruta (firma verificada y fila `recibido`). */
async function guardarElAvisoDe(recurso: { id: string }, topico: string): Promise<number> {
  const aviso = deps.proveedor.verificarAviso(deps.proveedor.avisoFirmadoDe(recurso, topico));
  if (aviso === null) throw new Error("El aviso del falso tiene que verificar.");
  return (await guardarAviso(payload, aviso, deps.reloj.ahora())).id;
}

/** Los métodos del falso que se llamaron desde `desde`, sin repetir. */
function metodosLlamados(desde = 0): string[] {
  return [...new Set(deps.proveedor.llamadas.slice(desde).map(({ metodo }) => metodo))];
}

/** Las claves de idempotencia con que se pidió un débito. */
function clavesDeDebitos(): string[] {
  return deps.proveedor.llamadas.filter(({ metodo }) => metodo === "crearSuscripcion").map(({ argumentos }) => argumentos[1] as string);
}

/** Todo lo que la conciliación puede escribir, tal como quedó (con `updatedAt`): sirve para ver que una corrida no tocó nada. */
async function loGuardado(): Promise<string> {
  const colecciones = ["suscripciones", "cobros", "revisiones-de-cobros", "sucesos-pendientes", "avisos-de-pago"] as const;
  const filas = [];
  for (const collection of colecciones) {
    filas.push((await payload.find({ collection, sort: "id", depth: 0, overrideAccess: true, pagination: false })).docs);
  }
  return JSON.stringify(filas);
}

/** Cuántas transacciones tiene abiertas el adaptador de Payload. */
function transaccionesAbiertas(): number {
  return Object.keys((payload.db as unknown as PostgresAdapter).sessions).length;
}

/**
 * Cuántos candados de cobros están tomados o esperando en esta base. Sin `conElDeLaCorrida`, no cuenta el de la corrida, que la conciliación
 * tiene tomado de punta a punta en su propia conexión, fuera de toda transacción.
 */
async function candados(conElDeLaCorrida = false): Promise<number> {
  const sinElDeLaCorrida = conElDeLaCorrida
    ? sql``
    : sql`and not (objsubid = 2 and objid = (hashtext(${CLAVE_DEL_CANDADO_DE_LA_CORRIDA})::bigint & 4294967295)::oid)`;
  const { rows } = (await (payload.db as unknown as PostgresAdapter).drizzle.execute(sql`
    select count(*)::int as total from pg_locks
    where locktype = 'advisory' and database = (select oid from pg_database where datname = current_database()) ${sinElDeLaCorrida}
  `)) as unknown as { rows: { total: number }[] };
  return rows[0]!.total;
}

describe("los pagos que nunca avisaron (sección 10, paso 3)", () => {
  it("un pago aprobado que nunca avisó se aplica", async () => {
    const { clienta, debito } = await unCaso();
    const { cobro, pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");

    const resumen = await conciliar(payload, deps);

    const [guardado, ...otros] = await cobrosDe(clienta);
    expect(otros).toEqual([]);
    expect(guardado).toMatchObject({ estado: "aprobado", idDelCobroDelDebito: cobro.id, idDelPago: pago.id, idDelDebito: debito.id, monto: MONTO });
    expect(guardado?.historial?.at(-1)).toMatchObject({ a: "aprobado", fuente: "conciliacion", quien: "sistema" });
    expect(resumen.pagosNuevos).toBe(1);
  });

  it("extiende un período", async () => {
    const { suscripcion, debito } = await unCaso();
    deps.proveedor.cobrarDebito(debito.id, "aprobado");

    await conciliar(payload, deps);

    expect((await leer(suscripcion)).pagadoHasta).toBe(UN_MES_DESPUES);
  });

  it("un cobro único con su link, que nunca avisó, también se aplica (paso 4)", async () => {
    const { clienta } = await unCaso();
    const unico = await crearCobro(clienta, {
      concepto: "diseno",
      monto: 450000,
      idDelLink: "preferencia-de-la-conciliacion",
      urlDePago: "https://pago.falso.invalid/pagar/preferencia-de-la-conciliacion",
      venceEl: new Date("2027-03-13T12:00:00-03:00").toISOString(),
    });
    const pago = deps.proveedor.simularPago(unico.referencia, "aprobado", { monto: pesos(450000) });

    const resumen = await conciliar(payload, deps);

    const guardado = await payload.findByID({ collection: "cobros", id: unico.id, depth: 0, overrideAccess: true });
    expect(guardado).toMatchObject({ estado: "aprobado", idDelPago: pago.id });
    expect(resumen.pagosNuevos).toBe(1);
  });

  it("un cobro único que quedó rechazado y cuyo link sigue vivo: un pago aprobado después, que no avisó, también se aplica", async () => {
    const { clienta } = await unCaso();
    const unico = await crearCobro(clienta, {
      concepto: "diseno",
      monto: 450000,
      idDelLink: "preferencia-rechazada",
      urlDePago: "https://pago.falso.invalid/pagar/preferencia-rechazada",
      venceEl: new Date("2027-03-13T12:00:00-03:00").toISOString(),
    });
    const rechazado = deps.proveedor.simularPago(unico.referencia, "rechazado", { monto: pesos(450000) });
    await conciliar(payload, deps);
    // Un intento rechazado deja el cobro `rechazado` (aplicarPago toma el estado del pago).
    expect(await payload.findByID({ collection: "cobros", id: unico.id, depth: 0, overrideAccess: true })).toMatchObject({
      estado: "rechazado",
      idDelPago: rechazado.id,
    });

    const aprobado = deps.proveedor.simularPago(unico.referencia, "aprobado", { monto: pesos(450000) });
    const resumen = await conciliar(payload, deps);

    expect(await payload.findByID({ collection: "cobros", id: unico.id, depth: 0, overrideAccess: true })).toMatchObject({
      estado: "aprobado",
      idDelPago: aprobado.id,
    });
    expect(resumen.pagosNuevos).toBe(1);
  });

  it("un cobro único rechazado cuyo link venció hace más de una semana ya no se consulta", async () => {
    const { clienta } = await unCaso();
    const viejo = await crearCobro(clienta, {
      concepto: "diseno",
      monto: 450000,
      estado: "rechazado",
      idDelLink: "preferencia-vencida",
      urlDePago: "https://pago.falso.invalid/pagar/preferencia-vencida",
      venceEl: new Date("2027-03-03T21:29:00-03:00").toISOString(),
    });

    await conciliar(payload, deps);

    const consultadas = deps.proveedor.llamadas.filter(({ metodo }) => metodo === "pagosPorReferencia").map(({ argumentos }) => argumentos[0]);
    expect(consultadas).not.toContain(viejo.referencia);
  });

  it("dos cobros aprobados con el mismo periodoDesde abren cobroDuplicado", async () => {
    const { clienta, suscripcion } = await unCaso();
    const periodo = { periodoDesde: PAGADO_HASTA, periodoHasta: UN_MES_DESPUES, aprobadoEn: PAGADO_HASTA, estado: "aprobado" as const };
    const primero = await crearCobro(clienta, { suscripcion: suscripcion.id, medio: "transferencia", ...periodo });
    const segundo = await crearCobro(clienta, { suscripcion: suscripcion.id, idDelCobroDelDebito: "cobro-del-mismo-periodo", ...periodo });

    const resumen = await conciliar(payload, deps);

    const revisiones = await revisionesDe(clienta, "cobroDuplicado");
    expect(revisiones.map((revision) => revision.cobro)).toEqual([segundo.id]);
    expect(revisiones.map((revision) => revision.cobro)).not.toContain(primero.id);
    expect(resumen.revisionesAbiertas).toBe(1);
  });

  it("un débito viejo que la clienta autorizó en otra pestaña cobra dos meses sin que llegue ningún aviso: la conciliación encuentra los dos cobros, ninguno extiende y abre cobroDuplicado", async () => {
    contador += 1;
    const clienta = await crearClienta({ sinSuscripcion: true });
    const referencia = nuevaReferencia();
    // El de antes (intento 1) quedó `cancelando` cuando se pidió otro, pero la clienta lo autorizó en otra pestaña y sigue cobrando.
    const viejo = await debitoAutorizado(referencia, 1);
    const nuevo = await debitoAutorizado(referencia, 2);
    const suscripcion = await crearSuscripcion(clienta, {
      referencia,
      estado: "activa",
      pagadoHasta: PAGADO_HASTA,
      correoDelPagador: CORREO,
      urlDeRetorno: VUELTA,
      debitos: [
        { idDelDebito: viejo.id, intento: 1, estado: "cancelando", vigente: false },
        { idDelDebito: nuevo.id, intento: 2, estado: "autorizado", vigente: true },
      ],
    });
    const marzo = deps.proveedor.cobrarDebito(viejo.id, "aprobado", { fecha: new Date("2027-02-10T15:00:00-03:00") });
    const abril = deps.proveedor.cobrarDebito(viejo.id, "aprobado", { fecha: new Date("2027-03-10T15:00:00-03:00") });

    await conciliar(payload, deps);

    const cobros = await cobrosDe(clienta);
    expect(cobros.map((cobro) => cobro.idDelCobroDelDebito).sort()).toEqual([marzo.cobro.id, abril.cobro.id].sort());
    expect(cobros.every((cobro) => cobro.estado === "aprobado" && cobro.periodoHasta == null)).toBe(true);
    const guardada = await leer(suscripcion);
    expect(guardada.pagadoHasta).toBe(PAGADO_HASTA);
    const revisiones = await revisionesDe(clienta, "cobroDuplicado");
    expect(revisiones.map((revision) => revision.cobro).sort()).toEqual(cobros.map((cobro) => cobro.id).sort());
    // Y su cancelación se repitió: ya no cobra más.
    expect(guardada.debitos?.find((fila) => fila.idDelDebito === viejo.id)?.estado).toBe("cancelado");
  });

  it("consulta cada débito que no está cancelado, no solo el vigente", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const referencia = nuevaReferencia();
    const cancelado = await debitoAutorizado(referencia, 1);
    const cancelando = await debitoAutorizado(referencia, 2);
    const vigente = await debitoAutorizado(referencia, 3);
    await crearSuscripcion(clienta, {
      referencia,
      pagadoHasta: PAGADO_HASTA,
      debitos: [
        { idDelDebito: cancelado.id, intento: 1, estado: "cancelado", vigente: false },
        { idDelDebito: cancelando.id, intento: 2, estado: "cancelando", vigente: false },
        { idDelDebito: vigente.id, intento: 3, estado: "autorizado", vigente: true },
      ],
    });

    await conciliar(payload, deps);

    const consultados = deps.proveedor.llamadas.filter(({ metodo }) => metodo === "cobrosDeLaSuscripcion").map(({ argumentos }) => argumentos[0]);
    expect(consultados.sort()).toEqual([cancelando.id, vigente.id].sort());
  });
});

describe("los avisos que quedaron (sección 10, paso 1)", () => {
  it("un aviso fallido se reprocesa y queda procesado", async () => {
    const { clienta, debito } = await unCaso();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");
    deps.proveedor.fallarLaProximaLlamada("consultarPago");
    expect(await procesarAviso(payload, id, deps)).toBe("fallido");

    const resumen = await conciliar(payload, deps);

    expect((await avisoGuardado(id)).estado).toBe("procesado");
    expect(await cobrosDe(clienta)).toHaveLength(1);
    expect(resumen.avisosReprocesados).toBe(1);
  });

  it("un aviso recibido hace menos de dos minutos lo deja para la ruta; pasados los dos minutos, lo procesa", async () => {
    const { debito } = await unCaso();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");

    deps.reloj.avanzar(119_000);
    await conciliar(payload, deps);
    expect((await avisoGuardado(id)).estado).toBe("recibido");

    deps.reloj.avanzar(1_000);
    await conciliar(payload, deps);
    expect((await avisoGuardado(id)).estado).toBe("procesado");
  });

  it("un aviso que pasó los cinco intentos también se reprocesa, sin abrir otra avisoQueFalla", async () => {
    const { clienta, debito } = await unCaso();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");
    for (let intento = 1; intento <= 5; intento += 1) {
      deps.proveedor.fallarLaProximaLlamada("consultarPago");
      await procesarAviso(payload, id, deps);
    }
    const queFallan = async () =>
      (await payload.find({ collection: "revisiones-de-cobros", where: { tipo: { equals: "avisoQueFalla" } }, depth: 0, overrideAccess: true, pagination: false })).docs;
    const [abierta, ...otras] = await queFallan();
    expect(otras).toEqual([]);

    // Falla otra vez en la conciliación: un intento más y ninguna revisión nueva, tampoco con la de antes resuelta.
    await payload.db.updateOne({ collection: "revisiones-de-cobros", id: abierta!.id, data: { resueltaEn: deps.reloj.ahora().toISOString() } });
    deps.proveedor.fallarLaProximaLlamada("consultarPago");
    await conciliar(payload, deps);
    expect((await avisoGuardado(id)).intentos).toBe(6);
    expect(await queFallan()).toHaveLength(1);

    await conciliar(payload, deps);
    expect((await avisoGuardado(id)).estado).toBe("procesado");
    expect(await cobrosDe(clienta)).toHaveLength(1);
  });
});

describe("los avisos que pasaron los cinco intentos, por turno", () => {
  it("se reprocesan del que se tocó hace más tiempo al más reciente: uno que falla siempre no tapa a los demás", async () => {
    const { debito } = await unCaso();
    const primero = deps.proveedor.cobrarDebito(debito.id, "aprobado").pago;
    const segundo = deps.proveedor.cobrarDebito(debito.id, "aprobado").pago;
    const idPrimero = await guardarElAvisoDe(primero, "payment");
    const idSegundo = await guardarElAvisoDe(segundo, "payment");
    // El primero llegó antes pero falló hace un rato; el segundo llegó después y lleva más tiempo sin probarse.
    await payload.db.updateOne({ collection: "avisos-de-pago", id: idPrimero, data: { estado: "fallido", intentos: 7 } });
    await payload.db.updateOne({ collection: "avisos-de-pago", id: idSegundo, data: { estado: "fallido", intentos: 5 } });
    await (payload.db as unknown as PostgresAdapter).drizzle.execute(sql`
      update avisos_de_pago set updated_at = case id when ${idPrimero} then now() else now() - interval '1 day' end
      where id in (${idPrimero}, ${idSegundo})`);
    const antes = deps.proveedor.llamadas.length;

    await conciliar(payload, deps);

    const pagosConsultados = deps.proveedor.llamadas
      .slice(antes)
      .filter(({ metodo }) => metodo === "consultarPago")
      .map(({ argumentos }) => argumentos[0]);
    expect(pagosConsultados.slice(0, 2)).toEqual([segundo.id, primero.id]);
  });
});

describe("las cancelaciones que no entraron (sección 10, paso 3; D47)", () => {
  /** Una suscripción con su débito vigente y otro viejo `cancelando` que en el falso sigue autorizado. */
  async function conUnoCancelando(): Promise<Caso & { viejo: { id: string } }> {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const referencia = nuevaReferencia();
    const viejo = await debitoAutorizado(referencia, 1);
    const debito = await debitoAutorizado(referencia, 2);
    const suscripcion = await crearSuscripcion(clienta, {
      referencia,
      pagadoHasta: PAGADO_HASTA,
      debitos: [
        { idDelDebito: viejo.id, intento: 1, estado: "cancelando", vigente: false },
        { idDelDebito: debito.id, intento: 2, estado: "autorizado", vigente: true },
      ],
    });
    return { clienta, suscripcion, debito, viejo };
  }

  async function filaDe(suscripcion: Pick<Suscripcion, "id">, idDelDebito: string) {
    return (await leer(suscripcion)).debitos?.find((fila) => fila.idDelDebito === idDelDebito);
  }

  it("un débito en cancelando cuya cancelación falla dos veces se cancela en la tercera corrida", async () => {
    const { clienta, suscripcion, viejo } = await conUnoCancelando();
    deps.proveedor.fallarCancelacion(2);

    expect((await conciliar(payload, deps)).cancelacionesRepetidas).toBe(1);
    expect(await filaDe(suscripcion, viejo.id)).toMatchObject({ estado: "cancelando", intentosDeCancelar: 1 });
    await conciliar(payload, deps);
    expect(await filaDe(suscripcion, viejo.id)).toMatchObject({ estado: "cancelando", intentosDeCancelar: 2 });
    await conciliar(payload, deps);

    const fila = await filaDe(suscripcion, viejo.id);
    expect(fila).toMatchObject({ estado: "cancelado", vigente: false });
    expect(fila?.canceladoEn).toBe(deps.reloj.ahora().toISOString());
    expect(await revisionesDe(clienta, "cancelacionQueNoEntra")).toEqual([]);
    // Cancelado, no se vuelve a pedir.
    const antes = deps.proveedor.llamadas.length;
    await conciliar(payload, deps);
    expect(metodosLlamados(antes)).not.toContain("cancelarSuscripcion");
  });

  it("con cinco fallas abre cancelacionQueNoEntra", async () => {
    const { clienta, suscripcion, viejo } = await conUnoCancelando();
    deps.proveedor.fallarCancelacion(10);

    for (let corrida = 1; corrida <= 4; corrida += 1) await conciliar(payload, deps);
    expect(await revisionesDe(clienta, "cancelacionQueNoEntra")).toEqual([]);

    await conciliar(payload, deps);
    const [revision, ...otras] = await revisionesDe(clienta, "cancelacionQueNoEntra");
    expect(otras).toEqual([]);
    expect(revision).toMatchObject({ suscripcion: suscripcion.id, resueltaEn: null });

    // La sexta la vuelve a pedir y no abre otra.
    await conciliar(payload, deps);
    expect(await revisionesDe(clienta, "cancelacionQueNoEntra")).toHaveLength(1);
    expect(await filaDe(suscripcion, viejo.id)).toMatchObject({ estado: "cancelando", intentosDeCancelar: 6 });
    expect(deps.proveedor.llamadas.filter(({ metodo }) => metodo === "cancelarSuscripcion")).toHaveLength(6);
  });

  it("uno que Mercado Pago ya dice cancelado se anota sin volver a pedirlo", async () => {
    const { suscripcion, viejo } = await conUnoCancelando();
    await deps.proveedor.cancelarSuscripcion(viejo.id);
    const antes = deps.proveedor.llamadas.length;

    const resumen = await conciliar(payload, deps);

    expect((await filaDe(suscripcion, viejo.id))?.estado).toBe("cancelado");
    expect(metodosLlamados(antes)).not.toContain("cancelarSuscripcion");
    expect(resumen.cancelacionesRepetidas).toBe(0);
  });
});

describe("los pedidos que se cortaron (sección 10, paso 2; D58, nota a D74)", () => {
  /** Una suscripción con su débito `pedido` sin id, como lo deja un corte. */
  async function conUnPedidoCortado(estado: Suscripcion["estado"] = "pendiente"): Promise<{ clienta: Clienta; suscripcion: Suscripcion }> {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta, {
      estado,
      pagadoHasta: null,
      inicioDelServicio: estado === "pendiente" ? null : new Date("2027-03-10T12:00:00-03:00").toISOString(),
      correoDelPagador: CORREO,
      urlDeRetorno: VUELTA,
      debitos: [{ intento: 1, estado: "pedido", vigente: true }],
    });
    return { clienta, suscripcion };
  }

  it("un débito pedido sin id (corte) se completa con la misma X-Idempotency-Key", async () => {
    const { suscripcion } = await conUnPedidoCortado();
    // El pedido llegó a Mercado Pago y la respuesta se perdió.
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion", { despuesDeHacerlo: true });
    await expect(completarDebitoCortado(payload, suscripcion.id, deps)).rejects.toThrow(MENSAJE_PROVEEDOR_NO_RESPONDIO);

    const resumen = await conciliar(payload, deps);

    expect(clavesDeDebitos()).toEqual([`${suscripcion.referencia}-1`, `${suscripcion.referencia}-1`]);
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    const [fila, ...otras] = (await leer(suscripcion)).debitos ?? [];
    expect(otras).toEqual([]);
    expect(fila).toMatchObject({ intento: 1, estado: "pendiente", vigente: true });
    expect(fila?.idDelDebito).toBeTruthy();
    expect(resumen.pedidosCompletados).toBe(1);
  });

  it("también el de una suscripción activa que dejó una publicación (D80)", async () => {
    const { suscripcion } = await conUnPedidoCortado("activa");

    await conciliar(payload, deps);

    expect(clavesDeDebitos()).toEqual([`${suscripcion.referencia}-1`]);
    expect((await leer(suscripcion)).debitos?.[0]?.idDelDebito).toBeTruthy();
  });

  it.each([
    ["un 5xx", 503],
    ["un 2xx con un cuerpo que no sirve", 201],
    ["un 408", 408],
    ["un 409", 409],
    ["un 429", 429],
  ])("con %s el débito sigue pedido con su intento, y la corrida siguiente manda la misma clave", async (_caso, estadoHttp) => {
    const { suscripcion } = await conUnPedidoCortado();
    const pedir = vi.spyOn(deps.proveedor, "crearSuscripcion");
    pedir.mockRejectedValueOnce(new ErrorDelProveedor(MENSAJE_PROVEEDOR_NO_RESPONDIO, estadoHttp, "crearSuscripcion"));
    vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);

    const resumen = await conciliar(payload, deps);
    expect((await leer(suscripcion)).debitos).toMatchObject([{ intento: 1, estado: "pedido", vigente: true, idDelDebito: null }]);
    expect(resumen.fallidas).toBe(1);

    await conciliar(payload, deps);
    expect(pedir.mock.calls.map(([, clave]) => clave)).toEqual([`${suscripcion.referencia}-1`, `${suscripcion.referencia}-1`]);
    expect((await leer(suscripcion)).debitos?.[0]).toMatchObject({ intento: 1, estado: "pendiente" });
  });

  it("con un 4xx que dice que no, la fila sin id queda cancelada y no se vuelve a pedir", async () => {
    const { clienta, suscripcion } = await conUnPedidoCortado();
    const pedir = vi.spyOn(deps.proveedor, "crearSuscripcion");
    pedir.mockRejectedValueOnce(new ErrorDelProveedor("Mercado Pago rechazó el pedido.", 400, "crearSuscripcion"));
    vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);

    await conciliar(payload, deps);
    expect((await leer(suscripcion)).debitos).toMatchObject([{ intento: 1, estado: "cancelado", vigente: false, idDelDebito: null }]);

    await conciliar(payload, deps);
    expect(pedir.mock.calls.map(([, clave]) => clave)).toEqual([`${suscripcion.referencia}-1`]);
    // Una pendiente no empezó: quien la pidió está en el alta, y no hay nada que avisarle a Axs.
    expect(await revisionesDe(clienta)).toEqual([]);
  });

  it("con un 4xx sobre el débito que dejó una publicación (activa), abre una revisión para Axs, una sola vez", async () => {
    const { clienta, suscripcion } = await conUnPedidoCortado("activa");
    vi.spyOn(deps.proveedor, "crearSuscripcion").mockRejectedValueOnce(new ErrorDelProveedor("Mercado Pago rechazó el pedido.", 400, "crearSuscripcion"));
    vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);

    await conciliar(payload, deps);
    await conciliar(payload, deps);

    expect((await leer(suscripcion)).debitos).toMatchObject([{ intento: 1, estado: "cancelado", vigente: false, idDelDebito: null }]);
    const [revision, ...otras] = await revisionesDe(clienta);
    expect(otras).toEqual([]);
    expect(revision).toMatchObject({ tipo: "debitoCanceladoPorMercadoPago", suscripcion: suscripcion.id, resueltaEn: null });
  });

  it("un débito pedido de una suscripción terminada no se pide", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, {
      estado: "dadaDeBaja",
      terminadaEn: new Date("2027-03-01T00:00:00-03:00").toISOString(),
      correoDelPagador: CORREO,
      urlDeRetorno: VUELTA,
      debitos: [{ intento: 1, estado: "pedido", vigente: true }],
    });

    await conciliar(payload, deps);

    expect(clavesDeDebitos()).toEqual([]);
  });

  it("un link pedido sin id (corte) se completa con la misma clave", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, { plan: "aMedida", estado: "pendiente", pagadoHasta: null, inicioDelServicio: null, correoDelPagador: CORREO, urlDeRetorno: VUELTA });
    deps.proveedor.fallarLaProximaLlamada("crearCobroUnico", { despuesDeHacerlo: true });
    const deAxs = await peticionDe(await crearAdministradorAxs());
    await expect(crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps)).rejects.toThrow(
      MENSAJE_PROVEEDOR_NO_RESPONDIO,
    );
    const [cortado] = await cobrosDe(clienta);
    expect(cortado?.idDelLink ?? null).toBeNull();

    const resumen = await conciliar(payload, deps);

    const claves = deps.proveedor.llamadas.filter(({ metodo }) => metodo === "crearCobroUnico").map(({ argumentos }) => argumentos[1]);
    expect(claves).toEqual([`${cortado!.referencia}-1`, `${cortado!.referencia}-1`]);
    const completo = await payload.findByID({ collection: "cobros", id: cortado!.id, depth: 0, overrideAccess: true });
    expect(completo).toMatchObject({ estado: "pendiente" });
    expect(completo.idDelLink).toBeTruthy();
    expect(resumen.pedidosCompletados).toBe(1);
  });
});

describe("lo que Axs tiene que revisar (sección 10, paso 5)", () => {
  it("un pago aprobado con una referencia nuestra sin cobro abre pagoSinCobro", async () => {
    const { clienta, suscripcion } = await unCaso();
    const pago = deps.proveedor.simularPago(suscripcion.referencia, "aprobado", { monto: MONTO });

    await conciliar(payload, deps);

    const [revision, ...otras] = await revisionesDe(clienta, "pagoSinCobro");
    expect(otras).toEqual([]);
    expect(revision).toMatchObject({ suscripcion: suscripcion.id, cobro: null });
    expect(revision?.detalle).toContain(pago.id);
    expect(await cobrosDe(clienta)).toEqual([]);

    // Resuelta por Axs, la corrida siguiente no la vuelve a abrir: ese pago ya se revisó.
    await payload.db.updateOne({ collection: "revisiones-de-cobros", id: revision!.id, data: { resueltaEn: deps.reloj.ahora().toISOString() } });
    await conciliar(payload, deps);
    expect(await revisionesDe(clienta, "pagoSinCobro")).toHaveLength(1);
  });

  it("un pago rechazado sin cobro, o uno que es de un cobro del débito, no abre nada", async () => {
    const { clienta, suscripcion, debito } = await unCaso();
    deps.proveedor.simularPago(suscripcion.referencia, "rechazado", { monto: MONTO });
    deps.proveedor.cobrarDebito(debito.id, "aprobado");

    await conciliar(payload, deps);

    expect(await revisionesDe(clienta, "pagoSinCobro")).toEqual([]);
  });

  it("un débito con otro monto abre montoDistinto", async () => {
    const { clienta, suscripcion, debito } = await unCaso();
    await deps.proveedor.cambiarMontoDeSuscripcion(debito.id, pesos(31900));

    await conciliar(payload, deps);
    await conciliar(payload, deps);

    const [revision, ...otras] = await revisionesDe(clienta, "montoDistinto");
    expect(otras).toEqual([]);
    expect(revision).toMatchObject({ suscripcion: suscripcion.id });
  });

  it("un débito con el monto de la suscripción no abre nada", async () => {
    const { clienta } = await unCaso();

    await conciliar(payload, deps);

    expect(await revisionesDe(clienta)).toEqual([]);
  });

  it("un cobro aprobado de un débito no vigente que no extendió y no tiene su revisión, la abre una sola vez", async () => {
    const { clienta, suscripcion } = await unCaso();
    const suelto = await crearCobro(clienta, {
      suscripcion: suscripcion.id,
      estado: "aprobado",
      aprobadoEn: PAGADO_HASTA,
      idDelDebito: "debito-de-antes",
      idDelCobroDelDebito: "cobro-del-debito-de-antes",
    });

    await conciliar(payload, deps);
    const [revision] = await revisionesDe(clienta, "cobroDuplicado");
    expect(revision?.cobro).toBe(suelto.id);

    await payload.db.updateOne({ collection: "revisiones-de-cobros", id: revision!.id, data: { resueltaEn: deps.reloj.ahora().toISOString() } });
    await conciliar(payload, deps);
    expect(await revisionesDe(clienta, "cobroDuplicado")).toHaveLength(1);
  });
});

describe("los sucesos (sección 10, paso 6; D53)", () => {
  it("un suceso anotado y no entregado se entrega", async () => {
    const { clienta, suscripcion } = await unCaso();
    const recibidos: SucesoDeCobro[] = [];
    await conCandado(payload, suscripcion.referencia, (req) =>
      anotarSuceso(req, { tipo: "suscripcionActivada", clientaId: clienta.id, suscripcionId: suscripcion.id, primeraVez: false }, deps.reloj),
    );
    alSuceder(async (suceso) => {
      recibidos.push(suceso);
    });

    const resumen = await conciliar(payload, deps);

    expect(recibidos).toEqual([{ tipo: "suscripcionActivada", clientaId: clienta.id, suscripcionId: suscripcion.id, primeraVez: false }]);
    expect(resumen.sucesosEntregados).toBe(1);
    const { docs } = await payload.find({ collection: "sucesos-pendientes", depth: 0, overrideAccess: true, pagination: false });
    expect(docs.every((fila) => fila.entregadoEn != null)).toBe(true);
  });
});

describe("la corrida", () => {
  it("correr la conciliación dos veces no cambia nada la segunda", async () => {
    const { debito, suscripcion } = await unCaso();
    deps.proveedor.cobrarDebito(debito.id, "aprobado");
    deps.proveedor.simularPago(suscripcion.referencia, "aprobado", { monto: MONTO });
    const otro = await unCaso();
    await deps.proveedor.cambiarMontoDeSuscripcion(otro.debito.id, pesos(31900));
    alSuceder(async () => undefined);

    const primera = await conciliar(payload, deps);
    expect(primera.pagosNuevos).toBe(1);
    expect(primera.revisionesAbiertas).toBe(2);
    const despuesDeLaPrimera = await loGuardado();

    const segunda = await conciliar(payload, deps);

    expect(segunda).toEqual(SIN_NADA);
    expect(await loGuardado()).toBe(despuesDeLaPrimera);
  });

  it("la conciliación nunca crea un cobro en el proveedor ni devuelve dinero", async () => {
    const { clienta, debito, suscripcion } = await unCaso();
    deps.proveedor.cobrarDebito(debito.id, "aprobado");
    deps.proveedor.simularPago(suscripcion.referencia, "aprobado", { monto: MONTO });
    const unico = await crearCobro(clienta, { concepto: "diseno", monto: 450000, idDelLink: "preferencia-de-lectura", urlDePago: "https://pago.falso.invalid/pagar/x" });
    deps.proveedor.simularPago(unico.referencia, "aprobado", { monto: pesos(450000) });
    const antes = deps.proveedor.llamadas.length;

    await conciliar(payload, deps);

    expect(metodosLlamados(antes).every((metodo) => (LECTURAS as readonly string[]).includes(metodo))).toBe(true);
    expect(metodosLlamados(antes)).toEqual(expect.arrayContaining(["consultarSuscripcion", "cobrosDeLaSuscripcion", "consultarPago", "pagosPorReferencia"]));
  });

  it("la consulta a Mercado Pago no corre dentro de una transacción ni con un candado tomado", async () => {
    const { debito, suscripcion } = await unCaso();
    deps.proveedor.cobrarDebito(debito.id, "aprobado");
    deps.proveedor.simularPago(suscripcion.referencia, "aprobado", { monto: MONTO });
    const mientrasTanto: Array<{ metodo: string; transacciones: number; candados: number }> = [];
    const proveedor = deps.proveedor as unknown as Record<string, (...argumentos: unknown[]) => Promise<unknown>>;
    for (const metodo of LECTURAS) {
      const original = proveedor[metodo]!.bind(deps.proveedor);
      vi.spyOn(proveedor, metodo).mockImplementation(async (...argumentos: unknown[]) => {
        mientrasTanto.push({ metodo, transacciones: transaccionesAbiertas(), candados: await candados() });
        return original(...argumentos);
      });
    }

    await conciliar(payload, deps);

    expect(mientrasTanto.length).toBeGreaterThan(0);
    expect(mientrasTanto.filter(({ transacciones, candados: tomados }) => transacciones > 0 || tomados > 0)).toEqual([]);
  });

  it("conciliar mientras se procesa un aviso del mismo pago deja un cobro", async () => {
    const { clienta, suscripcion, debito } = await unCaso();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");
    deps.proveedor.demorar("consultarPago", 100);

    await Promise.all([procesarAviso(payload, id, deps), conciliar(payload, deps)]);

    const [cobro, ...otros] = await cobrosDe(clienta);
    expect(otros).toEqual([]);
    expect(cobro?.historial?.filter((entrada) => entrada.a === "aprobado")).toHaveLength(1);
    expect((await leer(suscripcion)).pagadoHasta).toBe(UN_MES_DESPUES);
  });

  it("dos corridas a la vez: la segunda no hace nada y lo dice (el candado de la corrida)", async () => {
    const { clienta, suscripcion, debito } = await unCaso();
    deps.proveedor.cobrarDebito(debito.id, "aprobado");
    deps.proveedor.simularPago(suscripcion.referencia, "aprobado", { monto: MONTO });
    await deps.proveedor.cambiarMontoDeSuscripcion(debito.id, pesos(31900));
    deps.proveedor.demorar("consultarPago", 100);

    const resumenes = await Promise.all([conciliar(payload, deps), conciliar(payload, deps)]);

    expect(resumenes.filter((resumen) => resumen.otraCorridaEnCurso)).toEqual([{ ...SIN_NADA, otraCorridaEnCurso: true }]);
    expect(resumenes.filter((resumen) => !resumen.otraCorridaEnCurso).map((resumen) => resumen.pagosNuevos)).toEqual([1]);
    expect(await cobrosDe(clienta)).toHaveLength(1);
    expect((await leer(suscripcion)).pagadoHasta).toBe(UN_MES_DESPUES);
    expect((await revisionesDe(clienta)).map((revision) => revision.tipo).sort()).toEqual(["montoDistinto", "pagoSinCobro"]);
  });

  it("con otra corrida en curso no consulta a Mercado Pago ni escribe nada; cuando termina, la siguiente corre", async () => {
    const { clienta, debito } = await unCaso();
    deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const cliente = await (payload.db as unknown as PostgresAdapter).pool.connect();
    try {
      const { rows } = await cliente.query("select pg_try_advisory_lock(hashtext('cobros'), hashtext($1)) as tomado", [CLAVE_DEL_CANDADO_DE_LA_CORRIDA]);
      expect(rows[0]?.tomado).toBe(true);
      const antes = deps.proveedor.llamadas.length;
      const guardado = await loGuardado();

      expect(await conciliar(payload, deps)).toEqual({ ...SIN_NADA, otraCorridaEnCurso: true });
      expect(deps.proveedor.llamadas.length).toBe(antes);
      expect(await loGuardado()).toBe(guardado);
    } finally {
      await cliente.query("select pg_advisory_unlock(hashtext('cobros'), hashtext($1))", [CLAVE_DEL_CANDADO_DE_LA_CORRIDA]);
      cliente.release();
    }

    expect((await conciliar(payload, deps)).otraCorridaEnCurso).toBe(false);
    expect(await cobrosDe(clienta)).toHaveLength(1);
    expect(await candados(true)).toBe(0);
  });

  it("una suscripción que falla no frena a las demás", async () => {
    const rota = await unCaso({ debitos: [{ idDelDebito: "debito-que-el-proveedor-no-conoce", intento: 1, estado: "autorizado", vigente: true }] });
    const sana = await unCaso();
    deps.proveedor.cobrarDebito(sana.debito.id, "aprobado");
    const registrar = vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);

    const resumen = await conciliar(payload, deps);

    expect(resumen.fallidas).toBe(1);
    expect(await cobrosDe(sana.clienta)).toHaveLength(1);
    expect(await cobrosDe(rota.clienta)).toEqual([]);
    // El log dice qué suscripción, nunca de quién es.
    expect(JSON.stringify(registrar.mock.calls)).not.toContain(rota.clienta.nombre);
  });

  it("el resumen no lleva datos de la clienta", async () => {
    const { clienta, debito, suscripcion } = await unCaso();
    deps.proveedor.cobrarDebito(debito.id, "aprobado");
    deps.proveedor.simularPago(suscripcion.referencia, "aprobado", { monto: MONTO });

    const resumen = await conciliar(payload, deps);

    expect(Object.keys(resumen)).toEqual(Object.keys(SIN_NADA));
    const { otraCorridaEnCurso, ...numeros } = resumen;
    expect(otraCorridaEnCurso).toBe(false);
    expect(Object.values(numeros).every((valor) => Number.isInteger(valor))).toBe(true);
    const texto = JSON.stringify(resumen);
    for (const dato of [clienta.nombre, CORREO, suscripcion.referencia, debito.id]) expect(texto).not.toContain(dato);
  });
});
