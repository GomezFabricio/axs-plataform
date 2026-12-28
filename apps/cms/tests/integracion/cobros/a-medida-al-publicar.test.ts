import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sql } from "@payloadcms/db-postgres";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { after } from "next/server";
import { createLocalReq, initTransaction, killTransaction } from "payload";
import type { Payload } from "payload";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import type { PedidoDeDebito } from "@/cobros/puertos";
import { aplicarPagoDelProveedor } from "@/cobros/servicios/aplicarPagoGuardado";
import { conCandado } from "@/cobros/servicios/candado";
import { completarDebitoCortado } from "@/cobros/servicios/iniciarSuscripcion";
import { servicioDisponible } from "@/cobros/servicios/servicioDisponible";
import type { Clienta, Cobro, SucesoPendiente, Suscripcion } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { MENSAJE_FALTA_EL_DISENO } from "@/secciones/reglas/publicacion";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema } from "@axs/cms-client";
import {
  contenidoMinimoDeSitio,
  crearClienta,
  crearCobro,
  crearCortesia,
  crearDuena,
  crearEditora,
  crearSitio,
  crearSuscripcion,
  obtenerPayloadDeTest,
  publicadoDe,
} from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";

/**
 * El plan a medida al publicar (diseño de suscripciones y cobros, sección 8.2; D20, G6, M3 y L4 del preflight): un sitio a medida no se
 * publica por primera vez sin el diseño pagado entero, tampoco por el sistema, y su primera publicación fija el inicio del servicio y
 * pide el débito. «A medida» sale de la suscripción viva del cliente: con `plan: "aMedida"` y un medio que no es cortesía. Adentro de
 * la transacción del guardado solo se escribe; el proveedor se llama después de confirmar, con `after()` de `next/server`.
 *
 * `after` solo existe dentro de una petición de Next: acá se reemplaza por uno que guarda la tarea, y el test la corre cuando quiere
 * (después de que el guardado confirmó). Las dependencias de cobros del proceso se reemplazan por las del test (el falso y el reloj fijo).
 */
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});
vi.mock("@/cobros/proveedor", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/proveedor")>();
  return { ...original, dependenciasDeCobros: vi.fn() };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const CORREO = "pagadora@ejemplo.invalid";
const VUELTA = "https://panel.ejemplo.invalid/cobros";

let payload: Payload;
let deps: DependenciasDePrueba;
let tareas: Array<() => unknown>;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  deps = dependenciasDePrueba({ ahora: AHORA });
  tareas = [];
  vi.mocked(dependenciasDeCobros).mockReturnValue(deps);
  vi.mocked(after).mockImplementation((tarea) => {
    tareas.push(tarea as () => unknown);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(after).mockReset();
});

/** Corre lo que la publicación dejó para después de confirmar, como lo haría Next al terminar la respuesta. */
async function correrLoDeDespues(): Promise<void> {
  for (const tarea of tareas.splice(0)) await tarea();
}

/** Una clienta con una suscripción a medida pendiente por débito automático, con su pagador, que nunca empezó. */
async function clientaAMedida(datos: Partial<Suscripcion> = {}): Promise<{ clienta: Clienta; suscripcion: Suscripcion }> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  const suscripcion = await crearSuscripcion(clienta, {
    plan: "aMedida",
    medio: "automatico",
    estado: "pendiente",
    monto: 49900,
    montoSinCupon: 49900,
    pagadoHasta: null,
    inicioDelServicio: null,
    correoDelPagador: CORREO,
    urlDeRetorno: VUELTA,
    ...datos,
  });
  return { clienta, suscripcion };
}

async function conElDisenoPagado(clienta: Clienta): Promise<Cobro> {
  return crearCobro(clienta, { concepto: "diseno", monto: 300000, estado: "aprobado", aprobadoEn: new Date(AHORA).toISOString() });
}

async function suscripcionGuardada(id: number): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true });
}

async function sucesosDe(suscripcion: Pick<Suscripcion, "id">): Promise<SucesoPendiente[]> {
  const { docs } = await payload.find({ collection: "sucesos-pendientes", where: { suscripcion: { equals: suscripcion.id } }, sort: "id", depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

function pedidosDeDebitos(): Array<{ pedido: PedidoDeDebito; clave: string }> {
  return deps.proveedor.llamadas
    .filter((llamada) => llamada.metodo === "crearSuscripcion")
    .map((llamada) => ({ pedido: llamada.argumentos[0] as PedidoDeDebito, clave: llamada.argumentos[1] as string }));
}

/** Cuántos candados de cobros esperan en esta base (`pg_locks` de Postgres). */
async function candadosEsperando(): Promise<number> {
  const { rows } = (await (payload.db as unknown as PostgresAdapter).drizzle.execute(sql`
    select count(*)::int as esperando from pg_locks
    where locktype = 'advisory' and not granted and database = (select oid from pg_database where datname = current_database())
  `)) as unknown as { rows: { esperando: number }[] };
  return rows[0]!.esperando;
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

function transaccionesAbiertas(): number {
  return Object.keys((payload.db as unknown as PostgresAdapter).sessions).length;
}

let pedidosDeVistaPrevia = 0;

/** La vista previa del borrador del sitio, pedida con el token de esa persona. */
async function vistaPrevia(clienta: Clienta, sitioId: number, persona: { id: number }) {
  const token = firmarTokenDeVistaPrevia({ sitio: sitioId, persona: persona.id }, payload.secret, new Date());
  pedidosDeVistaPrevia += 1;
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, {
    cabeceras: { "x-forwarded-for": `198.51.100.${pedidosDeVistaPrevia + 20}`, [CABECERA_DE_VISTA_PREVIA]: token },
  });
  expect(respuesta.status).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

/** Lo que lanzó la promesa, o falla si no lanzó. */
async function rechazoDe(promesa: Promise<unknown>): Promise<Error> {
  const motivo = await promesa.then(
    () => null,
    (error: unknown) => error,
  );
  if (!(motivo instanceof Error)) throw new Error("no se rechazó");
  return motivo;
}

/** Los mensajes de un `ValidationError` de Payload, o el mensaje del error. */
function mensajesDe(error: Error): string[] {
  const errores = (error as { data?: { errors?: Array<{ message: string }> } }).data?.errors;
  return errores ? errores.map(({ message }) => message) : [error.message];
}

describe("la regla del diseño pagado (D20, G6)", () => {
  it("un sitio a medida sin el diseño pagado no se publica por primera vez, tampoco por el sistema", async () => {
    const { clienta, suscripcion } = await clientaAMedida();

    const porElSistema = await rechazoDe(crearSitio(clienta));
    const borrador = await crearSitio(clienta, { publicado: false });
    const titular = await crearDuena(clienta);
    const porLaTitular = await rechazoDe(
      payload.update({ collection: "sitios", id: borrador.id, data: { _status: "published" }, depth: 0, overrideAccess: false, user: titular }),
    );

    expect(mensajesDe(porElSistema)).toContain(MENSAJE_FALTA_EL_DISENO);
    expect(mensajesDe(porLaTitular)).toContain(MENSAJE_FALTA_EL_DISENO);
    expect(await publicadoDe(borrador)).toBeNull();
    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada).toMatchObject({ estado: "pendiente", inicioDelServicio: null, debitos: [] });
    expect(await sucesosDe(suscripcion)).toEqual([]);
    expect(tareas).toEqual([]);
  });

  it("la vista previa le dice a la Titular que falta el pago del diseño, y a la Editora no: es un dato de cobros", async () => {
    const { clienta } = await clientaAMedida();
    const sitio = await crearSitio(clienta, { publicado: false });

    const deLaTitular = await vistaPrevia(clienta, sitio.id, await crearDuena(clienta));
    const deLaEditora = await vistaPrevia(clienta, sitio.id, await crearEditora(clienta));

    expect(deLaTitular.avisos).toContain(MENSAJE_FALTA_EL_DISENO);
    expect(deLaEditora.avisos ?? []).not.toContain(MENSAJE_FALTA_EL_DISENO);
  });

  it("con el diseño pagado o las dos mitades, sí", async () => {
    const conDiseno = await clientaAMedida();
    await conElDisenoPagado(conDiseno.clienta);
    const conMitades = await clientaAMedida();
    for (const _ of [1, 2]) await crearCobro(conMitades.clienta, { concepto: "mitadDelDiseno", monto: 150000, medio: "transferencia", estado: "aprobado" });

    const uno = await crearSitio(conDiseno.clienta);
    const otro = await crearSitio(conMitades.clienta);

    expect(await publicadoDe(uno)).not.toBeNull();
    expect(await publicadoDe(otro)).not.toBeNull();
  });

  it("una sola mitad aprobada no alcanza", async () => {
    const { clienta } = await clientaAMedida();
    await crearCobro(clienta, { concepto: "mitadDelDiseno", monto: 150000, medio: "transferencia", estado: "aprobado" });
    await crearCobro(clienta, { concepto: "mitadDelDiseno", monto: 150000, medio: "transferencia", estado: "pendiente" });

    expect(mensajesDe(await rechazoDe(crearSitio(clienta)))).toContain(MENSAJE_FALTA_EL_DISENO);
  });

  it("una segunda publicación no mira el diseño", async () => {
    const { clienta, suscripcion } = await clientaAMedida();
    const diseno = await conElDisenoPagado(clienta);
    const sitio = await crearSitio(clienta);
    await correrLoDeDespues();
    // El diseño deja de estar pagado (un reembolso) después de la primera publicación.
    await payload.update({
      collection: "cobros",
      id: diseno.id,
      data: { estado: "reembolsado", historial: [...(diseno.historial ?? []), { en: new Date(AHORA).toISOString(), de: "aprobado", a: "reembolsado", quien: "sistema" }] },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    await payload.update({ collection: "sitios", id: sitio.id, data: { nombre: "Sitio renovado", _status: "published" }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await correrLoDeDespues();

    expect((await publicadoDe(sitio))?.nombre).toBe("Sitio renovado");
    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.debitos).toHaveLength(1);
    expect(await sucesosDe(suscripcion)).toEqual([]);
    expect(pedidosDeDebitos()).toHaveLength(1);
  });

  it("un sitio genérico no pide diseño, y su publicación no empieza el servicio", async () => {
    const { clienta, suscripcion } = await clientaAMedida({ plan: "generico", monto: 29900, montoSinCupon: 29900 });

    const sitio = await crearSitio(clienta);
    await correrLoDeDespues();

    expect(await publicadoDe(sitio)).not.toBeNull();
    expect(await suscripcionGuardada(suscripcion.id)).toMatchObject({ estado: "pendiente", inicioDelServicio: null, debitos: [] });
    expect(pedidosDeDebitos()).toEqual([]);
  });

  it("una cortesía a medida publica sin el diseño y no pide ningún débito", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cortesia = await crearCortesia(clienta, { plan: "aMedida" });

    const sitio = await crearSitio(clienta);
    await correrLoDeDespues();

    expect(await publicadoDe(sitio)).not.toBeNull();
    expect(await suscripcionGuardada(cortesia.id)).toMatchObject({ estado: "activa", inicioDelServicio: null, debitos: [] });
    expect(pedidosDeDebitos()).toEqual([]);
  });
});

describe("la suscripción a medida al publicar (D20, M3)", () => {
  it("la primera publicación de un sitio a medida pide el débito y fija el inicio", async () => {
    const { clienta, suscripcion } = await clientaAMedida();
    await conElDisenoPagado(clienta);

    await crearSitio(clienta);
    const confirmada = await suscripcionGuardada(suscripcion.id);
    await correrLoDeDespues();

    expect(confirmada).toMatchObject({ estado: "activa", inicioDelServicio: new Date(AHORA).toISOString(), pagadoHasta: null });
    expect(confirmada.historial?.map(({ de, a, quien }) => [de, a, quien])).toEqual([["pendiente", "activa", "sistema"]]);
    expect(confirmada.debitos?.map(({ intento, estado, vigente, idDelDebito }) => ({ intento, estado, vigente, idDelDebito }))).toEqual([
      { intento: 1, estado: "pedido", vigente: true, idDelDebito: null },
    ]);
    // Publicar no es pagar: `suscripcionActivada` («saber que pagó», sección 19) lo anota el primer pago (ronda 1).
    expect(await sucesosDe(suscripcion)).toEqual([]);
    expect(pedidosDeDebitos()).toEqual([
      {
        pedido: expect.objectContaining({ referencia: suscripcion.referencia, monto: 49900, periodicidad: "mensual", correoDelPagador: CORREO, urlDeRetorno: VUELTA }),
        clave: `${suscripcion.referencia}-1`,
      },
    ]);
    const completa = await suscripcionGuardada(suscripcion.id);
    expect(completa.debitos?.map(({ estado, vigente, idDelDebito, urlDePago }) => ({ estado, vigente, idDelDebito, urlDePago }))).toEqual([
      { estado: "pendiente", vigente: true, idDelDebito: expect.any(String), urlDePago: expect.any(String) },
    ]);
  });

  it("publicar no llama al proveedor dentro de la transacción", async () => {
    const { clienta } = await clientaAMedida();
    await conElDisenoPagado(clienta);
    const original = deps.proveedor.crearSuscripcion.bind(deps.proveedor);
    const abiertasAlLlamar: number[] = [];
    vi.spyOn(deps.proveedor, "crearSuscripcion").mockImplementation(async (pedido, clave) => {
      abiertasAlLlamar.push(transaccionesAbiertas());
      return original(pedido, clave);
    });

    await crearSitio(clienta);
    const llamadasAlConfirmar = abiertasAlLlamar.length;
    await correrLoDeDespues();

    expect(llamadasAlConfirmar).toBe(0);
    expect(abiertasAlLlamar).toEqual([0]);
  });

  it("toma el candado de la suscripción en la transacción del guardado: espera a quien lo tiene", async () => {
    const { clienta, suscripcion } = await clientaAMedida();
    await conElDisenoPagado(clienta);
    const adentro = puerta();
    const soltar = puerta();
    const ocupado = conCandado(payload, suscripcion.referencia, async () => {
      adentro.abrir();
      await soltar.abierta;
    });
    await adentro.abierta;

    const publicacion = crearSitio(clienta);
    await esperarHasta(async () => (await candadosEsperando()) > 0);
    const mientrasEspera = await suscripcionGuardada(suscripcion.id);
    soltar.abrir();
    await ocupado;
    await publicacion;

    expect(mientrasEspera.inicioDelServicio).toBeNull();
    expect((await suscripcionGuardada(suscripcion.id)).inicioDelServicio).toBe(new Date(AHORA).toISOString());
  });

  it("si el descarte de la suscripción confirma mientras la publicación espera el candado, no fija el inicio ni pide un débito", async () => {
    const { clienta, suscripcion } = await clientaAMedida();
    await conElDisenoPagado(clienta);
    const adentro = puerta();
    const descartar = puerta();
    // Como `descartarSuscripcionPendiente`: con el candado de la suscripción, la deja `dadaDeBaja` con `terminadaEn`.
    const descarte = conCandado(payload, suscripcion.referencia, async (r) => {
      adentro.abrir();
      await descartar.abierta;
      const antes = await r.payload.findByID({ collection: "suscripciones", id: suscripcion.id, depth: 0, overrideAccess: true, req: r });
      await r.payload.update({
        collection: "suscripciones",
        id: suscripcion.id,
        data: {
          estado: "dadaDeBaja",
          terminadaEn: new Date(AHORA).toISOString(),
          motivoDeBaja: "descartada",
          historial: [...(antes.historial ?? []), { en: new Date(AHORA).toISOString(), de: "pendiente", a: "dadaDeBaja", porque: "Se descartó.", quien: "sistema" }],
        },
        depth: 0,
        overrideAccess: true,
        req: r,
      });
    });
    await adentro.abierta;

    const publicacion = crearSitio(clienta);
    await esperarHasta(async () => (await candadosEsperando()) > 0);
    descartar.abrir();
    await descarte;
    const sitio = await publicacion;
    await correrLoDeDespues();

    expect(await publicadoDe(sitio)).not.toBeNull();
    expect(await suscripcionGuardada(suscripcion.id)).toMatchObject({ estado: "dadaDeBaja", inicioDelServicio: null, debitos: [] });
    expect(await sucesosDe(suscripcion)).toEqual([]);
    expect(pedidosDeDebitos()).toEqual([]);
  });

  it("completarDebitoCortado no pide el débito de una suscripción terminada", async () => {
    const { suscripcion } = await clientaAMedida({
      estado: "dadaDeBaja",
      terminadaEn: new Date(AHORA).toISOString(),
      debitos: [{ intento: 1, estado: "pedido", vigente: true }],
    });

    expect(await completarDebitoCortado(payload, suscripcion.id, deps)).toBeNull();
    expect(pedidosDeDebitos()).toEqual([]);
  });

  it("el primer pago del débito anota suscripcionActivada una vez con primeraVez; uno siguiente, sin primeraVez", async () => {
    const { clienta, suscripcion } = await clientaAMedida();
    await conElDisenoPagado(clienta);
    await crearSitio(clienta);
    await correrLoDeDespues();
    const idDelDebito = (await suscripcionGuardada(suscripcion.id)).debitos![0]!.idDelDebito!;
    deps.proveedor.autorizarDebito(idDelDebito);
    const activaciones = async () =>
      (await sucesosDe(suscripcion)).filter(({ tipo }) => tipo === "suscripcionActivada").map(({ datos }) => (datos as { primeraVez?: boolean }).primeraVez);

    const primero = deps.proveedor.cobrarDebito(idDelDebito, "aprobado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: primero.cobro, pago: primero.pago }, "aviso", deps);
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: primero.cobro, pago: primero.pago }, "conciliacion", deps);
    const despuesDelPrimero = await activaciones();
    // Un mes y medio después, con la gracia vencida y el estado guardado por `cobros:avanzar`, entra el pago siguiente.
    await payload.update({ collection: "suscripciones", id: suscripcion.id, data: { estado: "pausada" }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    deps.reloj.fijarEn("2027-04-25T12:00:00-03:00");
    const segundo = deps.proveedor.cobrarDebito(idDelDebito, "aprobado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: segundo.cobro, pago: segundo.pago }, "aviso", deps);

    expect(despuesDelPrimero).toEqual([true]);
    expect(await activaciones()).toEqual([true, false]);
  });

  it("un cobro aprobado de un débito viejo, que no extendió, no le quita primeraVez al primer pago que sí paga", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta, { estado: "pendiente", pagadoHasta: null, inicioDelServicio: null, correoDelPagador: CORREO, urlDeRetorno: VUELTA });
    const pedido = { referencia: suscripcion.referencia, monto: 29900 as never, periodicidad: "mensual" as const, correoDelPagador: CORREO, urlDeRetorno: VUELTA, motivo: "x" };
    const viejo = await deps.proveedor.crearSuscripcion(pedido, `${suscripcion.referencia}-1`);
    const vigente = await deps.proveedor.crearSuscripcion(pedido, `${suscripcion.referencia}-2`);
    for (const { id } of [viejo, vigente]) deps.proveedor.autorizarDebito(id);
    await payload.update({
      collection: "suscripciones",
      id: suscripcion.id,
      data: {
        debitos: [
          { idDelDebito: viejo.id, intento: 1, estado: "cancelando", vigente: false },
          { idDelDebito: vigente.id, intento: 2, estado: "autorizado", vigente: true },
        ],
      },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    const delViejo = deps.proveedor.cobrarDebito(viejo.id, "aprobado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: delViejo.cobro, pago: delViejo.pago }, "aviso", deps);
    const delVigente = deps.proveedor.cobrarDebito(vigente.id, "aprobado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: delVigente.cobro, pago: delVigente.pago }, "aviso", deps);

    const activaciones = (await sucesosDe(suscripcion)).filter(({ tipo }) => tipo === "suscripcionActivada");
    expect(activaciones.map(({ datos }) => (datos as { primeraVez?: boolean }).primeraVez)).toEqual([true]);
  });

  it("una publicación que se deshace no deja débito, ni inicio, ni suceso", async () => {
    const { clienta, suscripcion } = await clientaAMedida();
    await conElDisenoPagado(clienta);
    const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
    await initTransaction(req);

    await payload.create({ collection: "sitios", data: { ...(await contenidoMinimoDeSitio(clienta)), _status: "published" } as never, depth: 0, overrideAccess: true, req });
    await killTransaction(req);
    await correrLoDeDespues();

    expect(await suscripcionGuardada(suscripcion.id)).toMatchObject({ estado: "pendiente", inicioDelServicio: null, debitos: [] });
    expect(await sucesosDe(suscripcion)).toEqual([]);
    expect(pedidosDeDebitos()).toEqual([]);
  });

  it("sin autorizarlo, a los 8 días el sitio está pausado", async () => {
    const { clienta } = await clientaAMedida();
    await conElDisenoPagado(clienta);

    await crearSitio(clienta);
    await correrLoDeDespues();

    expect(await servicioDisponible(payload, clienta.id, new Date("2027-03-10T12:00:00-03:00"))).toBe(true);
    expect(await servicioDisponible(payload, clienta.id, new Date("2027-03-17T23:59:00-03:00"))).toBe(true);
    expect(await servicioDisponible(payload, clienta.id, new Date("2027-03-18T12:00:00-03:00"))).toBe(false);
  });

  it("si after no está (fuera de una petición de Next), la publicación vale y el débito queda pedido para la conciliación", async () => {
    vi.mocked(after).mockImplementation(() => {
      throw new Error("`after` was called outside a request scope.");
    });
    const { clienta, suscripcion } = await clientaAMedida();
    await conElDisenoPagado(clienta);

    const sitio = await crearSitio(clienta);

    expect(await publicadoDe(sitio)).not.toBeNull();
    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.debitos?.map(({ estado, idDelDebito }) => [estado, idDelDebito])).toEqual([["pedido", null]]);
    expect(pedidosDeDebitos()).toEqual([]);
  });

  it("por transferencia, la primera publicación fija el inicio y deja el cobro del primer período", async () => {
    const { clienta, suscripcion } = await clientaAMedida({ medio: "transferencia" });
    await conElDisenoPagado(clienta);

    await crearSitio(clienta);
    await correrLoDeDespues();

    expect(await suscripcionGuardada(suscripcion.id)).toMatchObject({ estado: "activa", inicioDelServicio: new Date(AHORA).toISOString(), debitos: [] });
    const { docs } = await payload.find({ collection: "cobros", where: { suscripcion: { equals: suscripcion.id } }, depth: 0, overrideAccess: true, pagination: false });
    expect(docs.map(({ concepto, monto, medio, estado, venceEl }) => ({ concepto, monto, medio, estado, venceEl }))).toEqual([
      { concepto: "periodo", monto: 49900, medio: "transferencia", estado: "pendiente", venceEl: new Date(Date.parse(new Date(AHORA).toISOString()) + 72 * 3_600_000).toISOString() },
    ]);
    expect(pedidosDeDebitos()).toEqual([]);
  });
});
