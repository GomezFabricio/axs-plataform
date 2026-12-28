import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sql } from "@payloadcms/db-postgres";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { after } from "next/server";
import type { Payload } from "payload";
import { ProveedorFalso } from "@/cobros/adaptadores/falso";
import { nuevaReferencia, pesos } from "@/cobros/dominio/dinero";
import type { SucesoDeCobro } from "@/cobros/eventos";
import { alSuceder, olvidarOyentes } from "@/cobros/eventos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import type { AvisoCrudo, PagoDelProveedor } from "@/cobros/puertos";
import { conCandado } from "@/cobros/servicios/candado";
import { agregarDebito } from "@/cobros/servicios/debitos";
import { abrirRevision } from "@/cobros/servicios/aplicarPagoGuardado";
import { guardarAviso } from "@/cobros/servicios/guardarAviso";
import { procesarAviso, procesarAvisosPendientes } from "@/cobros/servicios/procesarAviso";
import type { AvisoDePago, Clienta, Cobro, RevisionDeCobro, SucesoPendiente, Suscripcion } from "@/payload-types";
import { crearClienta, crearCobro, crearSuscripcion, obtenerPayloadDeTest, peticionDeSistema } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";
import { SUCESOS_SOLO_DE_LOS_CORREOS, dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";

/**
 * Procesar un aviso de Mercado Pago (diseño de suscripciones y cobros, sección 9; D29, D47, D48, D49, D53): consultar el recurso sin
 * transacción, identificar la referencia, tomar el candado, releer, aplicar, marcar y entregar los sucesos. Todo con el proveedor
 * falso; ningún test llama a Mercado Pago.
 *
 * `after` de `next/server` solo existe dentro de una petición de Next: acá la ruta se llama directo, así que se reemplaza por uno que
 * guarda la tarea, y el test de la ruta la corre cuando quiere (después de que la respuesta salió).
 */
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});

const RUTA = "/api/cobros/avisos/mercado-pago";
const MONTO = pesos(29900);

let payload: Payload;
let deps: DependenciasDePrueba;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  deps = dependenciasDePrueba({ ahora: "2027-03-10T21:30:00-03:00" });
});

afterEach(() => {
  olvidarOyentes();
  vi.restoreAllMocks();
  vi.mocked(after).mockReset();
});

interface ConDebito {
  clienta: Clienta;
  suscripcion: Suscripcion;
  debito: { id: string };
}

/** Un débito en el falso con la referencia de la suscripción, ya autorizado por la clienta. */
async function debitoAutorizado(referencia: string, intento = 1, proveedor: ProveedorFalso = deps.proveedor): Promise<{ id: string }> {
  const debito = await proveedor.crearSuscripcion(
    {
      referencia,
      monto: MONTO,
      periodicidad: "mensual",
      correoDelPagador: "pagadora@ejemplo.invalid",
      urlDeRetorno: "https://axs.ejemplo.invalid/volver",
      motivo: "Servicio mensual",
    },
    `${referencia}-${intento}`,
  );
  proveedor.autorizarDebito(debito.id);
  return debito;
}

/** Una suscripción automática pendiente (nunca pagó) con un débito vigente autorizado. `datos` pisa cualquier campo. */
async function suscripcionConDebito(datos: Partial<Suscripcion> = {}, proveedor: ProveedorFalso = deps.proveedor): Promise<ConDebito> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  const referencia = nuevaReferencia();
  const debito = await debitoAutorizado(referencia, 1, proveedor);
  const suscripcion = await crearSuscripcion(clienta, {
    referencia,
    estado: "pendiente",
    pagadoHasta: null,
    inicioDelServicio: null,
    debitos: [{ idDelDebito: debito.id, intento: 1, estado: "autorizado", vigente: true }],
    ...datos,
  });
  return { clienta, suscripcion, debito };
}

/** Guarda el aviso que mandaría Mercado Pago por ese recurso, como lo hace la ruta (firma verificada y fila `recibido`). */
async function guardarElAvisoDe(recurso: { id: string }, topico: string, cambiar?: (aviso: AvisoCrudo) => AvisoCrudo): Promise<number> {
  const crudo = deps.proveedor.avisoFirmadoDe(recurso, topico);
  const aviso = deps.proveedor.verificarAviso(cambiar ? cambiar(crudo) : crudo);
  if (aviso === null) throw new Error("El aviso del falso tiene que verificar.");
  return (await guardarAviso(payload, aviso, deps.reloj.ahora())).id;
}

async function suscripcionGuardada(id: number): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true });
}

async function cobrosDe(suscripcion: Pick<Suscripcion, "id">): Promise<Cobro[]> {
  const { docs } = await payload.find({
    collection: "cobros",
    where: { suscripcion: { equals: suscripcion.id } },
    depth: 0,
    overrideAccess: true,
    pagination: false,
  });
  return docs;
}

async function revisionesDe(clienta: Pick<Clienta, "id">): Promise<RevisionDeCobro[]> {
  const { docs } = await payload.find({
    collection: "revisiones-de-cobros",
    where: { clienta: { equals: clienta.id } },
    depth: 0,
    overrideAccess: true,
    pagination: false,
    sort: "id",
  });
  return docs;
}

async function avisoGuardado(id: number): Promise<AvisoDePago> {
  return payload.findByID({ collection: "avisos-de-pago", id, depth: 0, overrideAccess: true });
}

async function sucesosDe(suscripcion: Pick<Suscripcion, "id">): Promise<SucesoPendiente[]> {
  const { docs } = await payload.find({
    collection: "sucesos-pendientes",
    where: { and: [{ suscripcion: { equals: suscripcion.id } }, { tipo: { not_in: SUCESOS_SOLO_DE_LOS_CORREOS } }] },
    depth: 0,
    overrideAccess: true,
    pagination: false,
  });
  return docs;
}

function instante(valor: string | null | undefined): string | null {
  return typeof valor === "string" ? new Date(valor).toISOString() : null;
}

/** Los candados de cobros de esta base, por referencia (o todos): los tomados y los que esperan. Se mira `pg_locks` de Postgres. */
async function candados(referencia?: string): Promise<{ tomados: number; esperando: number }> {
  const filtro = referencia === undefined ? sql`` : sql`and objsubid = 1 and objid = (hashtext(${referencia})::bigint & 4294967295)::oid`;
  const { rows } = (await (payload.db as unknown as PostgresAdapter).drizzle.execute(sql`
    select count(*) filter (where granted)::int as tomados, count(*) filter (where not granted)::int as esperando
    from pg_locks
    where locktype = 'advisory' and database = (select oid from pg_database where datname = current_database()) ${filtro}
  `)) as unknown as { rows: { tomados: number; esperando: number }[] };
  return rows[0]!;
}

/** Cuántas esperas de otra transacción (un bloqueo de fila) hay en esta base. */
async function esperasDeFilas(): Promise<number> {
  const { rows } = (await (payload.db as unknown as PostgresAdapter).drizzle.execute(sql`
    select count(*)::int as esperando from pg_locks
    where not granted and locktype = 'transactionid'
  `)) as unknown as { rows: { esperando: number }[] };
  return rows[0]!.esperando;
}

/** Cuántas transacciones tiene abiertas el adaptador de Payload. */
function transaccionesAbiertas(): number {
  return Object.keys((payload.db as unknown as PostgresAdapter).sessions).length;
}

async function esperarHasta(condicion: () => Promise<boolean>): Promise<void> {
  const limite = Date.now() + 5_000;
  while (!(await condicion())) {
    if (Date.now() > limite) throw new Error("La condición no se cumplió a tiempo.");
    await new Promise((resolver) => setTimeout(resolver, 20));
  }
}

/** Una promesa que el test resuelve cuando quiere. */
function puerta(): { abierta: Promise<void>; abrir: () => void } {
  let abrir!: () => void;
  const abierta = new Promise<void>((resolver) => {
    abrir = resolver;
  });
  return { abierta, abrir };
}

describe("el candado (DP6, G7 del preflight)", () => {
  it("el candado se toma en la transacción de la petición", async () => {
    const referencia = nuevaReferencia();
    const orden: string[] = [];
    const adentro = puerta();
    const soltar = puerta();

    const primero = conCandado(payload, referencia, async () => {
      orden.push("primero entra");
      adentro.abrir();
      await soltar.abierta;
      orden.push("primero sale");
    });
    await adentro.abierta;
    expect(await candados(referencia)).toEqual({ tomados: 1, esperando: 0 });

    const segundo = conCandado(payload, referencia, async () => {
      orden.push("segundo entra");
    });
    await esperarHasta(async () => (await candados(referencia)).esperando === 1);
    expect(await candados(referencia)).toEqual({ tomados: 1, esperando: 1 });
    expect(orden).toEqual(["primero entra"]);

    soltar.abrir();
    await Promise.all([primero, segundo]);
    expect(orden).toEqual(["primero entra", "primero sale", "segundo entra"]);
    expect(await candados(referencia)).toEqual({ tomados: 0, esperando: 0 });
  });

  it("si lo de adentro falla, se deshace lo que escribió y el candado se suelta", async () => {
    const referencia = nuevaReferencia();
    const clienta = await crearClienta({ sinSuscripcion: true });
    await expect(
      conCandado(payload, referencia, async (req) => {
        await req.payload.create({
          collection: "cobros",
          data: { clienta: clienta.id, concepto: "extra", extra: "dominio", monto: 15000, medio: "mercadoPago", estado: "pendiente", referencia },
          overrideAccess: true,
          req,
        });
        throw new Error("falla adentro");
      }),
    ).rejects.toThrow("falla adentro");
    const { totalDocs } = await payload.count({ collection: "cobros", where: { referencia: { equals: referencia } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
    expect(await candados(referencia)).toEqual({ tomados: 0, esperando: 0 });
  });
});

describe("un pago aprobado", () => {
  // Con el servidor en UTC: las 21:30 y las 23:59 de Argentina ya son el día siguiente en UTC; las 00:00, dos días después.
  it.each([
    ["2027-03-10T21:30:00-03:00", "2027-04-10T21:30:00-03:00"],
    ["2027-03-10T23:59:00-03:00", "2027-04-10T23:59:00-03:00"],
    ["2027-03-11T00:00:00-03:00", "2027-04-11T00:00:00-03:00"],
  ])("un aviso de pago aprobado crea el cobro, extiende un período y activa la suscripción (pago a las %s)", async (ahora, hasta) => {
    deps.reloj.fijarEn(ahora);
    const { suscripcion, debito } = await suscripcionConDebito();
    const { cobro, pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");

    expect(await procesarAviso(payload, id, deps)).toBe("procesado");

    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.estado).toBe("activa");
    expect(instante(guardada.pagadoHasta)).toBe(new Date(hasta).toISOString());
    expect(instante(guardada.inicioDelServicio)).toBe(new Date(ahora).toISOString());
    expect(guardada.historial?.at(-1)).toMatchObject({ de: "pendiente", a: "activa", quien: "sistema" });

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({
      concepto: "periodo",
      medio: "mercadoPago",
      estado: "aprobado",
      monto: 29900,
      idDelCobroDelDebito: cobro.id,
      idDelDebito: debito.id,
      idDelPago: pago.id,
    });
    expect(instante(cobros[0]!.aprobadoEn)).toBe(new Date(ahora).toISOString());
    expect(instante(cobros[0]!.periodoDesde)).toBe(new Date(ahora).toISOString());
    expect(instante(cobros[0]!.periodoHasta)).toBe(new Date(hasta).toISOString());
    expect(cobros[0]!.historial).toEqual([expect.objectContaining({ de: null, a: "aprobado", fuente: "aviso", quien: "sistema" })]);

    const aviso = await avisoGuardado(id);
    expect(aviso.estado).toBe("procesado");
    expect(instante(aviso.procesadoEn)).toBe(new Date(ahora).toISOString());
  });

  it("avisa suscripcionActivada con primeraVez", async () => {
    const recibidos: SucesoDeCobro[] = [];
    alSuceder(async (suceso) => {
      recibidos.push(suceso);
    });
    const { clienta, suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");

    await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps);

    // Los sucesos que otros tests dejaron sin entregar (no tenían oyente) también se entregan: se miran solo los de esta suscripción, y
    // sin los que existen solo para los correos (tarea 17).
    expect(recibidos.filter((suceso) => suceso.suscripcionId === suscripcion.id && !SUCESOS_SOLO_DE_LOS_CORREOS.includes(suceso.tipo))).toEqual([
      { tipo: "suscripcionActivada", clientaId: clienta.id, suscripcionId: suscripcion.id, primeraVez: true },
    ]);
    const sucesos = await sucesosDe(suscripcion);
    expect(sucesos).toHaveLength(1);
    expect(sucesos[0]).toMatchObject({ tipo: "suscripcionActivada", clienta: clienta.id });
    expect(sucesos[0]!.entregadoEn).toBeTruthy();
  });

  it("una suscripción pausada que vuelve a pagar avisa suscripcionActivada sin primeraVez", async () => {
    const recibidos: SucesoDeCobro[] = [];
    alSuceder(async (suceso) => {
      recibidos.push(suceso);
    });
    const { suscripcion, debito } = await suscripcionConDebito({
      estado: "pausada",
      pagadoHasta: "2027-02-20T12:00:00-03:00",
      inicioDelServicio: "2027-01-20T12:00:00-03:00",
    });
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");

    await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps);

    expect((await suscripcionGuardada(suscripcion.id)).estado).toBe("activa");
    expect(recibidos.filter((suceso) => suceso.suscripcionId === suscripcion.id && !SUCESOS_SOLO_DE_LOS_CORREOS.includes(suceso.tipo))).toEqual([
      expect.objectContaining({ tipo: "suscripcionActivada", primeraVez: false }),
    ]);
  });

  it("activar una suscripción anota suscripcionActivada en sucesos-pendientes dentro de la transacción", async () => {
    const { clienta, suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");

    // Lo último que se hace en la transacción es marcar el aviso: si eso falla, el suceso anotado antes tiene que irse con todo.
    const actualizar = payload.update.bind(payload);
    vi.spyOn(payload, "update").mockImplementation(((argumentos: Parameters<Payload["update"]>[0]) => {
      const { collection, data } = argumentos as { collection: string; data?: Record<string, unknown> };
      if (collection === "avisos-de-pago" && data?.["estado"] === "procesado") return Promise.reject(new Error("la base se cayó"));
      return actualizar(argumentos as never);
    }) as never);

    expect(await procesarAviso(payload, id, deps)).toBe("fallido");
    expect(await sucesosDe(suscripcion)).toEqual([]);
    expect(await cobrosDe(suscripcion)).toEqual([]);
    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.estado).toBe("pendiente");
    expect(guardada.pagadoHasta ?? null).toBeNull();
    expect((await avisoGuardado(id)).estado).toBe("fallido");

    // Sin la falla, el suceso queda anotado con su clienta.
    vi.restoreAllMocks();
    expect(await procesarAviso(payload, id, deps)).toBe("procesado");
    expect(await sucesosDe(suscripcion)).toEqual([expect.objectContaining({ tipo: "suscripcionActivada", clienta: clienta.id })]);
  });
});

describe("el mismo pago por dos avisos (Foco 2, D29, D48)", () => {
  it("el mismo pago por payment y por subscription_authorized_payment a la vez deja un cobro y extiende una vez", async () => {
    const { suscripcion, debito } = await suscripcionConDebito();
    const { cobro, pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const delPago = await guardarElAvisoDe(pago, "payment");
    const delCobro = await guardarElAvisoDe(cobro, "subscription_authorized_payment");

    expect(await Promise.all([procesarAviso(payload, delPago, deps), procesarAviso(payload, delCobro, deps)])).toEqual(["procesado", "procesado"]);

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toHaveLength(1);
    expect(instante(cobros[0]!.aprobadoEn)).toBe(new Date("2027-03-10T21:30:00-03:00").toISOString());
    expect(cobros[0]!.historial).toHaveLength(1);
    expect(instante((await suscripcionGuardada(suscripcion.id)).pagadoHasta)).toBe(new Date("2027-04-10T21:30:00-03:00").toISOString());
  });

  it("el aviso de payment que llega después del de subscription_authorized_payment encuentra el mismo cobro y no extiende otra vez", async () => {
    const { suscripcion, debito } = await suscripcionConDebito();
    const { cobro, pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");

    await procesarAviso(payload, await guardarElAvisoDe(cobro, "subscription_authorized_payment"), deps);
    deps.reloj.avanzar(3_600_000);
    await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps);

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]!.idDelCobroDelDebito).toBe(cobro.id);
    // `aprobadoEn` se escribió una vez, con el primer aviso: el segundo, una hora después, no lo mueve.
    expect(instante(cobros[0]!.aprobadoEn)).toBe(new Date("2027-03-10T21:30:00-03:00").toISOString());
    expect(cobros[0]!.historial).toHaveLength(1);
    expect(instante((await suscripcionGuardada(suscripcion.id)).pagadoHasta)).toBe(new Date("2027-04-10T21:30:00-03:00").toISOString());
  });

  it("un pago que no dice de qué débito viene se busca en los débitos de su suscripción", async () => {
    const { suscripcion, debito } = await suscripcionConDebito();
    const { cobro, pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const consultar = deps.proveedor.consultarPago.bind(deps.proveedor);
    vi.spyOn(deps.proveedor, "consultarPago").mockImplementation(async (id) => ({ ...(await consultar(id)), idDelDebito: null }));

    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ idDelCobroDelDebito: cobro.id, estado: "aprobado" });
  });

  it("un cobro del débito rechazado y después aprobado en un reintento es una sola fila aprobada con el último idDelPago", async () => {
    const { suscripcion, debito } = await suscripcionConDebito();
    const primero = deps.proveedor.cobrarDebito(debito.id, "rechazado");
    expect(await procesarAviso(payload, await guardarElAvisoDe(primero.cobro, "subscription_authorized_payment"), deps)).toBe("procesado");
    expect((await cobrosDe(suscripcion))[0]).toMatchObject({ estado: "rechazado", idDelPago: primero.pago.id });

    deps.reloj.avanzar(2 * 86_400_000);
    const segundo = deps.proveedor.reintentarCobro(primero.cobro.id, "aprobado");
    // El pago nuevo no está guardado en ningún cobro por su id: se encuentra por su cobro del débito, no entra como un cobro nuevo.
    expect(await procesarAviso(payload, await guardarElAvisoDe(segundo.pago, "payment"), deps)).toBe("procesado");
    expect(await procesarAviso(payload, await guardarElAvisoDe(segundo.cobro, "subscription_authorized_payment"), deps)).toBe("procesado");
    // El aviso viejo del primer intento, que llega tarde, no cambia nada.
    expect(await procesarAviso(payload, await guardarElAvisoDe(primero.pago, "payment"), deps)).toBe("ignorado");

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ estado: "aprobado", idDelPago: segundo.pago.id, idDelCobroDelDebito: primero.cobro.id });
    expect(cobros[0]!.historial?.map(({ de, a }) => [de ?? null, a])).toEqual([
      [null, "rechazado"],
      ["rechazado", "aprobado"],
    ]);
    expect(instante((await suscripcionGuardada(suscripcion.id)).pagadoHasta)).toBe(new Date("2027-04-12T21:30:00-03:00").toISOString());
  });
});

describe("lo que dice el proveedor manda", () => {
  it("un refunded procesado antes que su approved deja el estado del proveedor y no extiende de más", async () => {
    const { suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const delAprobado = await guardarElAvisoDe(pago, "payment");
    deps.proveedor.cambiarEstadoDelPago(pago.id, "reembolsado");
    const delReembolso = await guardarElAvisoDe(pago, "payment");

    expect(await procesarAviso(payload, delReembolso, deps)).toBe("procesado");
    expect(await procesarAviso(payload, delAprobado, deps)).toBe("procesado");

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ estado: "reembolsado", aprobadoEn: null });
    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.pagadoHasta ?? null).toBeNull();
    expect(guardada.estado).toBe("pendiente");
  });

  it("una lectura vieja del proveedor no entra como primera aprobación sobre un cobro que otro aviso ya dejó reembolsado", async () => {
    const { suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const delAprobado = await guardarElAvisoDe(pago, "payment");
    const delReembolso = await guardarElAvisoDe(pago, "payment");

    // El primero lee `approved` y se queda esperando, fuera del candado.
    const leyo = puerta();
    const soltar = puerta();
    const consultar = deps.proveedor.consultarPago.bind(deps.proveedor);
    vi.spyOn(deps.proveedor, "consultarPago").mockImplementationOnce(async (id) => {
      const leido = await consultar(id);
      leyo.abrir();
      await soltar.abierta;
      return leido;
    });
    const primero = procesarAviso(payload, delAprobado, deps);
    await leyo.abierta;

    // Mientras tanto el pago se reembolsa y el segundo aviso lo lee así, toma el candado y lo aplica.
    deps.proveedor.cambiarEstadoDelPago(pago.id, "reembolsado");
    expect(await procesarAviso(payload, delReembolso, deps)).toBe("procesado");
    soltar.abrir();
    expect(await primero).toBe("procesado");

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ estado: "reembolsado", aprobadoEn: null });
    expect((await suscripcionGuardada(suscripcion.id)).pagadoHasta ?? null).toBeNull();
  });

  it("una disputa que se resuelve vuelve a aprobado sin mover aprobadoEn ni extender otra vez", async () => {
    const { clienta, suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps);

    deps.reloj.avanzar(86_400_000);
    deps.proveedor.cambiarEstadoDelPago(pago.id, "enDisputa");
    await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps);
    expect((await cobrosDe(suscripcion))[0]!.estado).toBe("enDisputa");

    deps.reloj.avanzar(86_400_000);
    deps.proveedor.cambiarEstadoDelPago(pago.id, "aprobado");
    await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps);

    const [cobro] = await cobrosDe(suscripcion);
    expect(cobro!.estado).toBe("aprobado");
    expect(instante(cobro!.aprobadoEn)).toBe(new Date("2027-03-10T21:30:00-03:00").toISOString());
    expect(cobro!.historial?.map(({ a }) => a)).toEqual(["aprobado", "enDisputa", "aprobado"]);
    expect(instante((await suscripcionGuardada(suscripcion.id)).pagadoHasta)).toBe(new Date("2027-04-10T21:30:00-03:00").toISOString());
    // La disputa abrió una revisión para Axs, una sola.
    expect((await revisionesDe(clienta)).map(({ tipo }) => tipo)).toEqual(["contracargo"]);
  });

  it("otro intento aprobado sobre un cobro ya aprobado no reemplaza el id de su pago aprobado, no extiende otra vez y abre cobroDuplicado", async () => {
    const { clienta, suscripcion, debito } = await suscripcionConDebito();
    const { cobro, pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    await procesarAviso(payload, await guardarElAvisoDe(cobro, "subscription_authorized_payment"), deps);

    deps.reloj.avanzar(86_400_000);
    const otro = deps.proveedor.reintentarCobro(cobro.id, "aprobado");
    expect(await procesarAviso(payload, await guardarElAvisoDe(otro.cobro, "subscription_authorized_payment"), deps)).toBe("procesado");

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toEqual([expect.objectContaining({ estado: "aprobado", idDelPago: pago.id })]);
    expect(cobros[0]!.historial).toHaveLength(1);
    expect(instante((await suscripcionGuardada(suscripcion.id)).pagadoHasta)).toBe(new Date("2027-04-10T21:30:00-03:00").toISOString());
    // El doble cobro abre una revisión para Axs, una sola aunque el aviso se repita.
    expect(await revisionesDe(clienta)).toEqual([expect.objectContaining({ tipo: "cobroDuplicado", cobro: cobros[0]!.id, resueltaEn: null })]);
    expect(await procesarAviso(payload, await guardarElAvisoDe(otro.pago, "payment"), deps)).toBe("procesado");
    expect(await revisionesDe(clienta)).toHaveLength(1);
    expect((await cobrosDe(suscripcion))[0]!.idDelPago).toBe(pago.id);
  });

  it.each(["contracargo", "enDisputa"] as const)(
    "un %s sobre el segundo pago de un doble cobro abre contracargo sin tocar el cobro aprobado",
    async (estado) => {
      const { clienta, suscripcion, debito } = await suscripcionConDebito();
      const { cobro, pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
      await procesarAviso(payload, await guardarElAvisoDe(cobro, "subscription_authorized_payment"), deps);
      const otro = deps.proveedor.reintentarCobro(cobro.id, "aprobado");
      await procesarAviso(payload, await guardarElAvisoDe(otro.pago, "payment"), deps);

      // La clienta desconoce el segundo cargo con su banco.
      deps.proveedor.cambiarEstadoDelPago(otro.pago.id, estado);
      expect(await procesarAviso(payload, await guardarElAvisoDe(otro.pago, "payment"), deps)).toBe("procesado");
      expect(await procesarAviso(payload, await guardarElAvisoDe(otro.pago, "payment"), deps)).toBe("procesado");

      const cobros = await cobrosDe(suscripcion);
      expect(cobros).toEqual([expect.objectContaining({ estado: "aprobado", idDelPago: pago.id })]);
      expect(cobros[0]!.historial).toHaveLength(1);
      expect((await revisionesDe(clienta)).map(({ tipo, cobro: deCobro }) => [tipo, deCobro])).toEqual([
        ["cobroDuplicado", cobros[0]!.id],
        ["contracargo", cobros[0]!.id],
      ]);
      expect(instante((await suscripcionGuardada(suscripcion.id)).pagadoHasta)).toBe(new Date("2027-04-10T21:30:00-03:00").toISOString());
    },
  );

  it("otro intento rechazado sobre un cobro ya aprobado no abre ninguna revisión", async () => {
    const { clienta, suscripcion, debito } = await suscripcionConDebito();
    const { cobro, pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    await procesarAviso(payload, await guardarElAvisoDe(cobro, "subscription_authorized_payment"), deps);
    const otro = deps.proveedor.reintentarCobro(cobro.id, "rechazado");

    expect(await procesarAviso(payload, await guardarElAvisoDe(otro.cobro, "subscription_authorized_payment"), deps)).toBe("procesado");

    expect((await cobrosDe(suscripcion))[0]).toMatchObject({ estado: "aprobado", idDelPago: pago.id });
    expect(await revisionesDe(clienta)).toEqual([]);
  });

  it.each(["contracargo", "enDisputa"] as const)("un %s que se ve antes que su aprobación abre su revisión y no extiende", async (estado) => {
    const { clienta, suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    deps.proveedor.cambiarEstadoDelPago(pago.id, estado);

    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toEqual([expect.objectContaining({ estado, aprobadoEn: null })]);
    expect((await suscripcionGuardada(suscripcion.id)).pagadoHasta ?? null).toBeNull();
    expect(await revisionesDe(clienta)).toEqual([expect.objectContaining({ tipo: "contracargo", cobro: cobros[0]!.id })]);
  });

  it.each(["reembolsado", "contracargo"] as const)(
    "un payment %s que todavía no aparece entre los cobros de su débito queda fallido para reintentarse",
    async (estado) => {
      const { suscripcion, debito } = await suscripcionConDebito();
      const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
      deps.proveedor.cambiarEstadoDelPago(pago.id, estado);
      vi.spyOn(deps.proveedor, "cobrosDeLaSuscripcion").mockResolvedValueOnce([]);
      const id = await guardarElAvisoDe(pago, "payment");

      expect(await procesarAviso(payload, id, deps)).toBe("fallido");
      expect(await avisoGuardado(id)).toMatchObject({ estado: "fallido", intentos: 1 });
      expect(await cobrosDe(suscripcion)).toEqual([]);

      // Cuando aparece, se aplica.
      expect(await procesarAviso(payload, id, deps)).toBe("procesado");
      expect(await cobrosDe(suscripcion)).toEqual([expect.objectContaining({ estado })]);
    },
  );

  it("el procesamiento usa el estado que da el proveedor, no el cuerpo del aviso", async () => {
    const { suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "rechazado");
    const id = await guardarElAvisoDe(pago, "payment", (aviso) => ({
      ...aviso,
      cuerpo: JSON.stringify({ type: "payment", action: "payment.updated", data: { id: pago.id, status: "approved" } }),
    }));

    expect(await procesarAviso(payload, id, deps)).toBe("procesado");

    expect((await cobrosDe(suscripcion))[0]).toMatchObject({ estado: "rechazado", aprobadoEn: null });
    expect((await suscripcionGuardada(suscripcion.id)).pagadoHasta ?? null).toBeNull();
  });

  it("un pago con otro monto se aplica y abre montoDistinto", async () => {
    const { clienta, suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado", { monto: pesos(25000) });

    await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps);

    const cobros = await cobrosDe(suscripcion);
    expect(cobros[0]).toMatchObject({ estado: "aprobado", monto: 25000 });
    expect((await suscripcionGuardada(suscripcion.id)).estado).toBe("activa");
    expect(await revisionesDe(clienta)).toEqual([expect.objectContaining({ tipo: "montoDistinto", cobro: cobros[0]!.id, suscripcion: suscripcion.id })]);
  });
});

describe("si algo falla (Foco 3)", () => {
  it("si consultar el pago falla, el aviso queda fallido con un intento y nada cambió", async () => {
    const { clienta, suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");
    deps.proveedor.fallarLaProximaLlamada("consultarPago");

    expect(await procesarAviso(payload, id, deps)).toBe("fallido");

    const aviso = await avisoGuardado(id);
    expect(aviso).toMatchObject({ estado: "fallido", intentos: 1 });
    expect(aviso.ultimoError).toBeTruthy();
    expect(aviso.ultimoError).not.toContain(pago.id);
    expect(await cobrosDe(suscripcion)).toEqual([]);
    expect((await suscripcionGuardada(suscripcion.id)).estado).toBe("pendiente");
    expect(await revisionesDe(clienta)).toEqual([]);

    // La corrida siguiente lo procesa.
    expect(await procesarAviso(payload, id, deps)).toBe("procesado");
    expect(await cobrosDe(suscripcion)).toHaveLength(1);
  });

  it("al quinto intento abre avisoQueFalla", async () => {
    const { debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");

    for (let intento = 1; intento <= 5; intento += 1) {
      deps.proveedor.fallarLaProximaLlamada("consultarPago");
      expect(await procesarAviso(payload, id, deps)).toBe("fallido");
    }

    expect((await avisoGuardado(id)).intentos).toBe(5);
    const { docs } = await payload.find({
      collection: "revisiones-de-cobros",
      where: { and: [{ tipo: { equals: "avisoQueFalla" } }, { detalle: { contains: `${id}` } }] },
      depth: 0,
      overrideAccess: true,
    });
    expect(docs).toHaveLength(1);
    // Con cinco intentos ya no lo toma el procesamiento de los pendientes: queda para Axs.
    deps.proveedor.fallarLaProximaLlamada("consultarPago");
    await procesarAvisosPendientes(payload, deps);
    expect((await avisoGuardado(id)).intentos).toBe(5);
  });

  it("un procesamiento que falla no pisa el procesado que otro confirma mientras tanto", async () => {
    const { suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");

    // El primero marca el aviso `procesado` y se queda adentro de su transacción, sin confirmar.
    const marcado = puerta();
    const soltar = puerta();
    const actualizar = payload.update.bind(payload);
    vi.spyOn(payload, "update").mockImplementation((async (argumentos: Parameters<Payload["update"]>[0]) => {
      const resultado = await actualizar(argumentos as never);
      const { collection, data } = argumentos as { collection: string; data?: Record<string, unknown> };
      if (collection === "avisos-de-pago" && data?.["estado"] === "procesado") {
        marcado.abrir();
        await soltar.abierta;
      }
      return resultado;
    }) as never);
    const primero = procesarAviso(payload, id, deps);
    await marcado.abierta;

    // El segundo lee el aviso todavía `recibido`, su consulta falla y quiere marcarlo `fallido`.
    deps.proveedor.fallarLaProximaLlamada("consultarPago");
    const segundo = procesarAviso(payload, id, deps);
    await esperarHasta(async () => (await candados()).esperando >= 1 || (await esperasDeFilas()) >= 1);
    soltar.abrir();

    expect(await primero).toBe("procesado");
    await segundo;
    expect(await avisoGuardado(id)).toMatchObject({ estado: "procesado", intentos: 0 });
    expect(await cobrosDe(suscripcion)).toHaveLength(1);
  });

  it("un aviso de una referencia que no es nuestra queda ignorado", async () => {
    const ajeno = deps.proveedor.simularPago(nuevaReferencia(), "aprobado", { monto: pesos(1000) });
    const id = await guardarElAvisoDe(ajeno, "payment");
    expect(await procesarAviso(payload, id, deps)).toBe("ignorado");
    expect((await avisoGuardado(id)).estado).toBe("ignorado");
    const { totalDocs } = await payload.count({ collection: "cobros", where: { idDelPago: { equals: ajeno.id } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
  });

  it("un aviso de otro tópico queda ignorado sin consultar al proveedor", async () => {
    const id = await guardarElAvisoDe({ id: "123456" }, "merchant_order");
    const antes = deps.proveedor.llamadas.length;
    expect(await procesarAviso(payload, id, deps)).toBe("ignorado");
    expect(deps.proveedor.llamadas.slice(antes).filter(({ metodo }) => metodo !== "verificarAviso")).toEqual([]);
  });

  it("la consulta a Mercado Pago no corre dentro de una transacción", async () => {
    const { debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const id = await guardarElAvisoDe(pago, "payment");
    deps.proveedor.demorar("consultarPago", 200);

    const mientrasTanto: { transacciones: number; candados: { tomados: number; esperando: number } }[] = [];
    const consultar = deps.proveedor.consultarPago.bind(deps.proveedor);
    vi.spyOn(deps.proveedor, "consultarPago").mockImplementation(async (idDelPago: string): Promise<PagoDelProveedor> => {
      const respuesta = consultar(idDelPago);
      mientrasTanto.push({ transacciones: transaccionesAbiertas(), candados: await candados() });
      return respuesta;
    });

    expect(await procesarAviso(payload, id, deps)).toBe("procesado");
    expect(mientrasTanto).toEqual([{ transacciones: 0, candados: { tomados: 0, esperando: 0 } }]);
  });
});

describe("los débitos (D47)", () => {
  it.each(["cancelando", "cancelado"] as const)("un cobro de un débito no vigente (%s) no extiende y abre cobroDuplicado", async (estadoDelViejo) => {
    const pagadoHasta = "2027-04-01T12:00:00-03:00";
    const { clienta, suscripcion, debito: vigente } = await suscripcionConDebito({
      estado: "activa",
      pagadoHasta,
      inicioDelServicio: "2027-03-01T12:00:00-03:00",
    });
    const viejo = await debitoAutorizado(suscripcion.referencia, 2);
    await payload.update({
      collection: "suscripciones",
      id: suscripcion.id,
      data: {
        debitos: [
          { idDelDebito: viejo.id, intento: 1, estado: estadoDelViejo, vigente: false },
          { idDelDebito: vigente.id, intento: 2, estado: "autorizado", vigente: true },
        ],
      },
      overrideAccess: true,
      req: await peticionDeSistema(),
    });
    const { pago } = deps.proveedor.cobrarDebito(viejo.id, "aprobado");

    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");

    expect(instante((await suscripcionGuardada(suscripcion.id)).pagadoHasta)).toBe(new Date(pagadoHasta).toISOString());
    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toEqual([expect.objectContaining({ estado: "aprobado", idDelDebito: viejo.id, periodoDesde: null })]);
    expect(await revisionesDe(clienta)).toEqual([expect.objectContaining({ tipo: "cobroDuplicado", cobro: cobros[0]!.id })]);
    // El débito viejo no vuelve a ser vigente.
    const { debitos } = await suscripcionGuardada(suscripcion.id);
    expect(debitos?.find((fila) => fila.idDelDebito === vigente.id)?.vigente).toBe(true);
    expect(debitos?.find((fila) => fila.idDelDebito === viejo.id)).toMatchObject({ estado: estadoDelViejo, vigente: false });
  });

  it("el cobro de un débito nuevo que Mercado Pago ya pausó lo pasa a vigente pausado y abre debitoCanceladoPorMercadoPago", async () => {
    const { clienta, suscripcion, debito: viejo } = await suscripcionConDebito({
      estado: "enGracia",
      pagadoHasta: "2027-03-08T12:00:00-03:00",
      inicioDelServicio: "2027-02-08T12:00:00-03:00",
    });
    const nuevo = await debitoAutorizado(suscripcion.referencia, 2);
    // El aviso del débito nuevo ya se procesó y dijo `paused`: la fila quedó pausada y no vigente.
    await payload.update({
      collection: "suscripciones",
      id: suscripcion.id,
      data: {
        debitos: [
          { idDelDebito: viejo.id, intento: 1, estado: "autorizado", vigente: true },
          { idDelDebito: nuevo.id, intento: 2, estado: "pausado", vigente: false },
        ],
      },
      overrideAccess: true,
      req: await peticionDeSistema(),
    });
    const { pago } = deps.proveedor.cobrarDebito(nuevo.id, "aprobado");

    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");

    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.debitos?.find((fila) => fila.idDelDebito === nuevo.id)).toMatchObject({ estado: "pausado", vigente: true });
    expect(guardada.debitos?.find((fila) => fila.idDelDebito === viejo.id)).toMatchObject({ vigente: false });
    expect(instante(guardada.pagadoHasta)).toBe(new Date("2027-04-08T12:00:00-03:00").toISOString());
    expect(await revisionesDe(clienta)).toEqual([
      expect.objectContaining({ tipo: "debitoCanceladoPorMercadoPago", suscripcion: suscripcion.id, resueltaEn: null }),
    ]);
  });

  it("el cobro de un débito nuevo que llega antes que el aviso de su autorización lo pasa a vigente, extiende una vez y no abre revisión", async () => {
    const { clienta, suscripcion, debito: viejo } = await suscripcionConDebito({
      estado: "enGracia",
      pagadoHasta: "2027-03-08T12:00:00-03:00",
      inicioDelServicio: "2027-02-08T12:00:00-03:00",
    });
    // Cambio de medio de pago en gracia (sección 8.5): el nuevo cobra apenas la clienta lo autoriza.
    const nuevo = await debitoAutorizado(suscripcion.referencia, 2);
    await payload.update({
      collection: "suscripciones",
      id: suscripcion.id,
      data: {
        debitos: [
          { idDelDebito: viejo.id, intento: 1, estado: "autorizado", vigente: true },
          { idDelDebito: nuevo.id, intento: 2, estado: "pendiente", vigente: false },
        ],
      },
      overrideAccess: true,
      req: await peticionDeSistema(),
    });
    const { pago } = deps.proveedor.cobrarDebito(nuevo.id, "aprobado");

    // El aviso del pago se procesa antes que el de la autorización del débito.
    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");

    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.estado).toBe("activa");
    expect(instante(guardada.pagadoHasta)).toBe(new Date("2027-04-08T12:00:00-03:00").toISOString());
    expect(guardada.debitos?.find((fila) => fila.idDelDebito === nuevo.id)).toMatchObject({ estado: "autorizado", vigente: true });
    expect(guardada.debitos?.find((fila) => fila.idDelDebito === viejo.id)).toMatchObject({ estado: "cancelado", vigente: false });
    expect(deps.proveedor.llamadas.filter(({ metodo }) => metodo === "cancelarSuscripcion").map(({ argumentos }) => argumentos[0])).toEqual([
      viejo.id,
    ]);
    expect(await cobrosDe(suscripcion)).toEqual([expect.objectContaining({ estado: "aprobado", idDelDebito: nuevo.id })]);
    expect(await revisionesDe(clienta)).toEqual([]);

    // Después llega el aviso de la autorización: no cambia nada.
    expect(await procesarAviso(payload, await guardarElAvisoDe(nuevo, "subscription_preapproval"), deps)).toBe("procesado");
    const despues = await suscripcionGuardada(suscripcion.id);
    expect(despues.pagadoHasta).toBe(guardada.pagadoHasta);
    expect(despues.debitos).toEqual(guardada.debitos);
    expect(await cobrosDe(suscripcion)).toHaveLength(1);
    expect(await revisionesDe(clienta)).toEqual([]);
  });

  it("un débito que Mercado Pago canceló abre una revisión y le avisa a la clienta", async () => {
    const { clienta, suscripcion, debito } = await suscripcionConDebito({ estado: "activa", pagadoHasta: "2027-04-01T12:00:00-03:00" });
    // Lo cancela Mercado Pago (por ejemplo, la tarjeta venció): el aviso de su débito dice `cancelled`.
    await deps.proveedor.cancelarSuscripcion(debito.id);
    const id = await guardarElAvisoDe(debito, "subscription_preapproval");

    expect(await procesarAviso(payload, id, deps)).toBe("procesado");

    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.debitos).toEqual([expect.objectContaining({ idDelDebito: debito.id, estado: "cancelado", vigente: true })]);
    expect(guardada.estado).toBe("activa");
    expect(await revisionesDe(clienta)).toEqual([
      expect.objectContaining({ tipo: "debitoCanceladoPorMercadoPago", suscripcion: suscripcion.id, resueltaEn: null }),
    ]);

    // El mismo aviso otra vez (u otro que diga lo mismo) no abre otra revisión mientras esté abierta.
    await procesarAviso(payload, await guardarElAvisoDe(debito, "subscription_preapproval"), deps);
    expect(await revisionesDe(clienta)).toHaveLength(1);
  });

  it.each([
    ["con su cancelación pedida y confirmada", 0, "cancelado"],
    ["y queda cancelando si la cancelación no entra", 1, "cancelando"],
  ] as const)(
    "autorizado el débito nuevo de un cambio de medio de pago, pasa a vigente y el viejo a cancelando %s",
    async (_nombre, fallas, estadoDelViejo) => {
      const { suscripcion, debito: viejo } = await suscripcionConDebito({ estado: "activa", pagadoHasta: "2027-04-01T12:00:00-03:00" });
      const nuevo = await deps.proveedor.crearSuscripcion(
        {
          referencia: suscripcion.referencia,
          monto: MONTO,
          periodicidad: "mensual",
          correoDelPagador: "pagadora@ejemplo.invalid",
          urlDeRetorno: "https://axs.ejemplo.invalid/volver",
          motivo: "Servicio mensual",
          inicio: new Date("2027-04-01T12:00:00-03:00"),
        },
        `${suscripcion.referencia}-2`,
      );
      const req = await peticionDeSistema();
      await payload.update({
        collection: "suscripciones",
        id: suscripcion.id,
        data: {
          debitos: [
            { idDelDebito: viejo.id, intento: 1, estado: "autorizado", vigente: true },
            { idDelDebito: nuevo.id, intento: 2, estado: "pendiente", vigente: false },
          ],
        },
        overrideAccess: true,
        req,
      });
      deps.proveedor.autorizarDebito(nuevo.id);
      deps.proveedor.fallarCancelacion(fallas);

      expect(await procesarAviso(payload, await guardarElAvisoDe(nuevo, "subscription_preapproval"), deps)).toBe("procesado");

      const cancelaciones = deps.proveedor.llamadas.filter(({ metodo }) => metodo === "cancelarSuscripcion");
      expect(cancelaciones.map(({ argumentos }) => argumentos[0])).toEqual([viejo.id]);
      const { debitos } = await suscripcionGuardada(suscripcion.id);
      expect(debitos?.find((fila) => fila.idDelDebito === nuevo.id)).toMatchObject({ estado: "autorizado", vigente: true });
      const elViejo = debitos?.find((fila) => fila.idDelDebito === viejo.id);
      expect(elViejo).toMatchObject({ estado: estadoDelViejo, vigente: false });
      expect(Boolean(elViejo?.canceladoEn)).toBe(estadoDelViejo === "cancelado");
    },
  );

  it("agregar un débito vigente pasa el anterior a cancelando y devuelve cuál era", async () => {
    const { suscripcion, debito } = await suscripcionConDebito({ estado: "activa", pagadoHasta: "2027-04-01T12:00:00-03:00" });
    const anterior = await conCandado(payload, suscripcion.referencia, (req) => agregarDebito(req, suscripcion.id, { intento: 2, vigente: true }));

    expect(anterior).toMatchObject({ idDelDebito: debito.id });
    const { debitos } = await suscripcionGuardada(suscripcion.id);
    expect(debitos?.map(({ idDelDebito, intento, estado, vigente }) => ({ idDelDebito: idDelDebito ?? null, intento, estado, vigente }))).toEqual([
      { idDelDebito: debito.id, intento: 1, estado: "cancelando", vigente: false },
      { idDelDebito: null, intento: 2, estado: "pedido", vigente: true },
    ]);
  });
});

describe("las revisiones (sección 6)", () => {
  it("una revisión del mismo tipo para el mismo objeto no se repite mientras esté abierta; resuelta, se abre otra", async () => {
    const { clienta, suscripcion } = await suscripcionConDebito();
    const abrir = () =>
      conCandado(payload, suscripcion.referencia, (req) =>
        abrirRevision(req, "debitoCanceladoPorMercadoPago", { clienta: clienta.id, suscripcion: suscripcion.id }),
      );

    expect(await abrir()).toBe(true);
    expect(await abrir()).toBe(false);
    // Otro tipo para el mismo objeto sí se abre.
    expect(
      await conCandado(payload, suscripcion.referencia, (req) => abrirRevision(req, "montoDistinto", { clienta: clienta.id, suscripcion: suscripcion.id })),
    ).toBe(true);

    const [primera] = await revisionesDe(clienta);
    await payload.update({
      collection: "revisiones-de-cobros",
      id: primera!.id,
      data: { resueltaEn: deps.reloj.ahora().toISOString() },
      overrideAccess: true,
      req: await peticionDeSistema(),
    });
    expect(await abrir()).toBe(true);
    expect((await revisionesDe(clienta)).map(({ tipo }) => tipo)).toEqual(["debitoCanceladoPorMercadoPago", "montoDistinto", "debitoCanceladoPorMercadoPago"]);
  });
});

describe("una suscripción terminada (Foco 8, D40, D43)", () => {
  it.each([
    ["el arrepentimiento", { estado: "dadaDeBaja", terminadaEn: "2027-03-05T12:00:00-03:00", pagadoHasta: "2027-04-01T12:00:00-03:00" }],
    ["la baja", { estado: "dadaDeBaja", bajaPedidaEn: "2027-02-10T12:00:00-03:00", pagadoHasta: "2027-03-01T12:00:00-03:00" }],
  ] as const)("un cobro aprobado después de %s no extiende, no reactiva y abre reembolsoPedido", async (_nombre, datos) => {
    const recibidos: SucesoDeCobro[] = [];
    alSuceder(async (suceso) => {
      recibidos.push(suceso);
    });
    const { clienta, suscripcion, debito } = await suscripcionConDebito({ ...datos, inicioDelServicio: "2027-02-01T12:00:00-03:00" });
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");

    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");

    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.estado).toBe("dadaDeBaja");
    expect(instante(guardada.pagadoHasta)).toBe(new Date(datos.pagadoHasta).toISOString());
    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toEqual([expect.objectContaining({ estado: "aprobado" })]);
    expect(await revisionesDe(clienta)).toEqual([expect.objectContaining({ tipo: "reembolsoPedido", cobro: cobros[0]!.id })]);
    expect(recibidos.filter(({ suscripcionId }) => suscripcionId === suscripcion.id)).toEqual([]);
    expect(await sucesosDe(suscripcion)).toEqual([]);
  });

  it("devolver el pago de una suscripción terminada no abre otro reembolsoPedido para ese cobro, ni con la revisión resuelta", async () => {
    const { clienta, debito } = await suscripcionConDebito({
      estado: "dadaDeBaja",
      terminadaEn: "2027-03-05T12:00:00-03:00",
      pagadoHasta: "2027-04-01T12:00:00-03:00",
    });
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps);
    const [revision] = await revisionesDe(clienta);
    await payload.update({
      collection: "revisiones-de-cobros",
      id: revision!.id,
      data: { resueltaEn: deps.reloj.ahora().toISOString(), nota: "Se devolvió." },
      overrideAccess: true,
      req: await peticionDeSistema(),
    });

    // Axs devuelve el dinero en Mercado Pago y llega el aviso del reembolso.
    deps.proveedor.cambiarEstadoDelPago(pago.id, "reembolsado");
    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");

    const revisiones = await revisionesDe(clienta);
    expect(revisiones).toHaveLength(1);
    expect(revisiones[0]!.tipo).toBe("reembolsoPedido");
  });
});

describe("los cobros únicos", () => {
  it("un pago de un cobro único lo aprueba una vez y no extiende ninguna suscripción", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    // Con una suscripción viva: sin ella, el pago de un extra no se aplica y se devuelve (ola final, D91).
    const viva = await crearSuscripcion(clienta);
    const referencia = nuevaReferencia();
    const cobro = await crearCobro(clienta, { concepto: "extra", extra: "dominio", monto: 15000, referencia });
    const pago = deps.proveedor.simularPago(referencia, "aprobado", { monto: pesos(15000) });

    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");
    deps.reloj.avanzar(60_000);
    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");

    const guardado = await payload.findByID({ collection: "cobros", id: cobro.id, depth: 0, overrideAccess: true });
    expect(guardado).toMatchObject({ estado: "aprobado", idDelPago: pago.id });
    expect(instante(guardado.aprobadoEn)).toBe(new Date("2027-03-10T21:30:00-03:00").toISOString());
    expect(guardado.historial).toHaveLength(1);
    // Un extra que no es la sección adicional deja una sola revisión para que Axs lo haga (sección 8.4, tarea 15), aunque el aviso se repita.
    expect((await revisionesDe(clienta)).map(({ tipo, cobro: deLaRevision }) => [tipo, deLaRevision])).toEqual([["extraPagado", cobro.id]]);
    expect((await payload.findByID({ collection: "suscripciones", id: viva.id, depth: 0, overrideAccess: true })).pagadoHasta).toBe(viva.pagadoHasta);
  });

  it("un cobro único de un período extiende su suscripción como un pago", async () => {
    const { suscripcion, clienta } = await suscripcionConDebito({
      medio: "automatico",
      estado: "enGracia",
      pagadoHasta: "2027-03-08T12:00:00-03:00",
      inicioDelServicio: "2027-02-08T12:00:00-03:00",
    });
    const referencia = nuevaReferencia();
    await crearCobro(clienta, { concepto: "periodo", monto: 29900, referencia, suscripcion: suscripcion.id });
    const pago = deps.proveedor.simularPago(referencia, "aprobado", { monto: MONTO });

    expect(await procesarAviso(payload, await guardarElAvisoDe(pago, "payment"), deps)).toBe("procesado");

    const guardada = await suscripcionGuardada(suscripcion.id);
    // Dentro de la gracia: corre desde el pagadoHasta anterior.
    expect(instante(guardada.pagadoHasta)).toBe(new Date("2027-04-08T12:00:00-03:00").toISOString());
    expect(guardada.estado).toBe("activa");
  });
});

describe("los pendientes", () => {
  it("procesarAvisosPendientes toma los recibidos con la antigüedad pedida y los fallidos con menos de cinco intentos", async () => {
    const { suscripcion, debito } = await suscripcionConDebito();
    const { pago } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    const viejo = await guardarElAvisoDe(pago, "payment");
    deps.reloj.avanzar(5 * 60_000);
    const nuevo = await guardarElAvisoDe(pago, "payment");

    expect(await procesarAvisosPendientes(payload, deps, { antiguedadMinimaMs: 2 * 60_000 })).toBeGreaterThanOrEqual(1);
    expect((await avisoGuardado(viejo)).estado).toBe("procesado");
    expect((await avisoGuardado(nuevo)).estado).toBe("recibido");

    expect(await procesarAvisosPendientes(payload, deps)).toBeGreaterThanOrEqual(1);
    expect((await avisoGuardado(nuevo)).estado).toBe("procesado");
    expect(await cobrosDe(suscripcion)).toHaveLength(1);
  });
});

describe("la ruta (tarea 11) procesa después de contestar", () => {
  it("un aviso que entra por la ruta se procesa en el after, después del 200", async () => {
    const { proveedor } = dependenciasDeCobros(payload);
    if (!(proveedor instanceof ProveedorFalso)) throw new Error("La suite tiene que usar el proveedor falso.");
    const tareas: (() => unknown)[] = [];
    vi.mocked(after).mockImplementation((tarea) => {
      tareas.push(tarea as () => unknown);
    });
    const { suscripcion, debito } = await suscripcionConDebito({}, proveedor);
    const { pago } = proveedor.cobrarDebito(debito.id, "aprobado");
    const aviso = proveedor.avisoFirmadoDe(pago, "payment");
    const cabeceras: Record<string, string> = { "x-forwarded-for": "10.30.0.1" };
    aviso.cabeceras.forEach((valor, clave) => {
      cabeceras[clave] = valor;
    });

    const respuesta = await pedir("POST", `${RUTA}?${aviso.consulta.toString()}`, { cabeceras, texto: aviso.cuerpo });
    expect(respuesta.status).toBe(200);
    expect(tareas).toHaveLength(1);
    // Contestó antes de procesar: el aviso sigue recibido y no hay cobro.
    expect(await cobrosDe(suscripcion)).toEqual([]);

    await tareas[0]!();
    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toEqual([expect.objectContaining({ estado: "aprobado", idDelPago: pago.id })]);
    expect((await suscripcionGuardada(suscripcion.id)).estado).toBe("activa");
  });
});
