import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Payload, PayloadRequest } from "payload";
import { after } from "next/server";
import { cobrarElDisenoPorTransferencia, crearCobroUnico, disenoPagado } from "@/cobros/servicios/cobroUnico";
import { iniciarSuscripcion } from "@/cobros/servicios/iniciarSuscripcion";
import { servicioDisponible } from "@/cobros/servicios/servicioDisponible";
import {
  MENSAJE_DE_LO_QUE_SE_INFORMA,
  MENSAJE_DE_LA_TRANSFERENCIA_YA_INFORMADA,
  MENSAJE_DE_UNA_TRANSFERENCIA_CONFIRMADA,
  MENSAJE_DE_UNA_TRANSFERENCIA_RECHAZADA,
  MENSAJE_DEL_COBRO_AJENO,
  MENSAJE_DEL_COBRO_QUE_NO_ESPERA,
  MENSAJE_DEL_MOTIVO_DEL_RECHAZO,
  MENSAJE_DEL_SISTEMA_QUE_NO_CONFIRMA,
  MENSAJE_SIN_INFORMAR,
  confirmarTransferencia,
  crearCobroDeRenovacion,
  informarTransferencia,
  rechazarTransferencia,
} from "@/cobros/servicios/transferencias";
import type { Clienta, Cobro, RevisionDeCobro, SucesoPendiente, Suscripcion } from "@/payload-types";
import type { ClavePermiso } from "@/permisos/catalogo";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "@/permisos/errores";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCobro,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";
import { SUCESOS_SOLO_DE_LOS_CORREOS, dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";

/**
 * Las transferencias (diseño de suscripciones y cobros, secciones 7 y 8.3; D15, D39, D62, D81): la clienta informa que transfirió, Axs
 * confirma o rechaza desde el panel. Informar no mueve dinero; confirmar aplica el pago por el mismo camino que un aviso (`aplicarPago`
 * con el candado), con `informadaEn` como fecha del pago; rechazar recalcula el estado con el reloj.
 *
 * Las fechas son de Argentina con el servidor en UTC. La suscripción de los casos de la gracia está pagada hasta el 10 de marzo a las
 * 15:00 y la gracia es de 7 días: el 16 es el día 6 de la gracia, el 19 ya pasó la gracia y el 22 es el día 12.
 */

// `after` de `next/server` solo existe dentro de una petición de Next, y acá las rutas se llaman directo: se reemplaza por uno que no hace
// nada, y los tests de las rutas miran que se haya pedido entregar los sucesos después de responder.
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});

const PAGADO_HASTA = "2027-03-10T15:00:00.000-03:00";
const AVISO_DE_RENOVACION = "2027-03-06T10:00:00-03:00";
const DIA_6 = "2027-03-16T11:00:00-03:00";
const DIA_9 = "2027-03-19T11:00:00-03:00";
const DIA_12 = "2027-03-22T11:00:00-03:00";
const LO_QUE_INFORMO = "Transferí desde el Banco de Formosa el 16 a las 10:40, a nombre de Lucía Benítez.";
const MOTIVO = "No encontramos esa transferencia en la cuenta de Axs.";
const DATOS_DE_AXS = "Alias: axs.cobros\nCBU: 0000003100000000000001\nTitular: Axs";
const RETORNO = "https://axs.ejemplo.invalid/alta/listo";

let payload: Payload;
let deps: DependenciasDePrueba;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  deps = dependenciasDePrueba({ ahora: AVISO_DE_RENOVACION });
  vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", "https://axs.ejemplo.invalid/alta");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await fijarDatosDeTransferencia("");
});

async function fijarDatosDeTransferencia(datos: string): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: datos } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

function iso(instante: string): string {
  return new Date(instante).toISOString();
}

/** Una clienta que paga por transferencia, con el servicio pagado hasta el 10 de marzo a las 15:00. */
async function clientaQuePagaPorTransferencia(datos: Partial<Suscripcion> = {}): Promise<{ clienta: Clienta; suscripcion: Suscripcion }> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  const suscripcion = await crearSuscripcion(clienta, {
    medio: "transferencia",
    estado: "activa",
    inicioDelServicio: iso("2027-02-10T15:00:00.000-03:00"),
    pagadoHasta: iso(PAGADO_HASTA),
    ...datos,
  });
  return { clienta, suscripcion };
}

/** El cobro de la renovación, creado cinco días antes del vencimiento como lo crearía `cobros:avanzar`. */
async function renovacionDe(suscripcion: Suscripcion): Promise<Cobro> {
  deps.reloj.fijarEn(AVISO_DE_RENOVACION);
  const creado = await crearCobroDeRenovacion(await peticionDeSistema(), suscripcion, deps);
  if (creado === null) throw new Error("La renovación no se creó.");
  return cobroGuardado(creado.cobroId);
}

async function personaDeLaClienta(clienta: Clienta, permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await crearPerfil({ tipo: "clienta", permisos })] });
}

async function personaDeAxs(permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] });
}

async function quienPaga(clienta: Clienta): Promise<PayloadRequest> {
  return peticionDe(await personaDeLaClienta(clienta, ["cobros.pagar"]));
}

async function quienConfirma(): Promise<{ persona: UsuarioDeTest; req: PayloadRequest }> {
  const persona = await personaDeAxs(["cobros.confirmarTransferencias"]);
  return { persona, req: await peticionDe(persona) };
}

/** La clienta informa a la hora que se le pida. */
async function informarEl(instante: string, clienta: Clienta, cobro: Pick<Cobro, "id">, datos = LO_QUE_INFORMO): Promise<void> {
  deps.reloj.fijarEn(instante);
  await informarTransferencia(await quienPaga(clienta), cobro.id, datos, deps);
}

async function confirmarEl(instante: string, cobro: Pick<Cobro, "id">, req?: PayloadRequest): Promise<void> {
  deps.reloj.fijarEn(instante);
  await confirmarTransferencia(req ?? (await quienConfirma()).req, cobro.id, deps);
}

async function rechazarEl(instante: string, cobro: Pick<Cobro, "id">, req?: PayloadRequest): Promise<void> {
  deps.reloj.fijarEn(instante);
  await rechazarTransferencia(req ?? (await quienConfirma()).req, cobro.id, MOTIVO, deps);
}

async function cobroGuardado(id: number): Promise<Cobro> {
  return payload.findByID({ collection: "cobros", id, depth: 0, overrideAccess: true });
}

async function suscripcionGuardada(id: number): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true });
}

async function cobrosDe(suscripcion: Pick<Suscripcion, "id">): Promise<Cobro[]> {
  const { docs } = await payload.find({ collection: "cobros", where: { suscripcion: { equals: suscripcion.id } }, sort: "id", depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

async function sucesosDe(suscripcion: Pick<Suscripcion, "id">): Promise<SucesoPendiente[]> {
  const { docs } = await payload.find({
    collection: "sucesos-pendientes",
    where: { and: [{ suscripcion: { equals: suscripcion.id } }, { tipo: { not_in: SUCESOS_SOLO_DE_LOS_CORREOS } }] },
    sort: "id",
    depth: 0,
    overrideAccess: true,
    pagination: false,
  });
  return docs;
}

async function revisionesDe(clienta: Pick<Clienta, "id">): Promise<RevisionDeCobro[]> {
  const { docs } = await payload.find({ collection: "revisiones-de-cobros", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

/** Lo que lanzó la promesa, o falla si no lanzó. */
async function rechazoDe(promesa: Promise<unknown>): Promise<Error> {
  const motivo = await promesa.then(
    () => null,
    (error: unknown) => error,
  );
  if (!(motivo instanceof Error)) throw new Error("Se esperaba que lanzara.");
  return motivo;
}

/** Una dirección propia para cada pedido HTTP: el límite de la ruta cuenta por dirección. */
let direcciones = 0;
function desdeOtraDireccion(): Record<string, string> {
  direcciones += 1;
  return { "x-forwarded-for": `10.16.${Math.floor(direcciones / 250)}.${direcciones % 250}` };
}

describe("informar una transferencia", () => {
  it("informar no extiende nada", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);

    await informarEl(DIA_6, clienta, cobro);

    const informado = await cobroGuardado(cobro.id);
    expect(informado.estado).toBe("pendiente");
    expect(informado.transferencia?.informadaEn).toBe(iso(DIA_6));
    expect(informado.transferencia?.datosQueInformo).toBe(LO_QUE_INFORMO);
    expect(informado.aprobadoEn ?? null).toBeNull();
    expect(informado.historial).toHaveLength(1);
    const despues = await suscripcionGuardada(suscripcion.id);
    expect(despues.pagadoHasta).toBe(iso(PAGADO_HASTA));
    expect(despues.estado).toBe("activa");
    expect(despues.historial ?? []).toHaveLength(0);
    expect(await sucesosDe(suscripcion)).toHaveLength(0);
  });

  it("una clienta no informa una transferencia de otro cliente: 403 y nada cambia", async () => {
    const { suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    const otra = await crearClienta();

    const error = await rechazoDe(informarTransferencia(await quienPaga(otra), cobro.id, LO_QUE_INFORMO, deps));

    expect(error).toBeInstanceOf(PermisoDenegado);
    expect(error.message).toBe(MENSAJE_DEL_COBRO_AJENO);
    expect((await cobroGuardado(cobro.id)).transferencia?.informadaEn ?? null).toBeNull();
  });

  it("por HTTP, el cobro de otro cliente y uno que no existe responden lo mismo", async () => {
    const { suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    const persona = await personaDeLaClienta(await crearClienta(), ["cobros.pagar"]);

    const ajeno = await pedir("POST", "/api/cobros/panel/transferencias/informar", {
      como: persona,
      json: { cobroId: cobro.id, datos: LO_QUE_INFORMO },
      cabeceras: desdeOtraDireccion(),
    });
    const inexistente = await pedir("POST", "/api/cobros/panel/transferencias/informar", {
      como: persona,
      json: { cobroId: 999_999_999, datos: LO_QUE_INFORMO },
      cabeceras: desdeOtraDireccion(),
    });

    expect([ajeno.status, inexistente.status]).toEqual([403, 403]);
    expect(await ajeno.json()).toEqual(await inexistente.json());
    expect((await cobroGuardado(cobro.id)).transferencia?.informadaEn ?? null).toBeNull();
  });

  it("el actor de sistema informa la transferencia de un cobro pendiente (B1)", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const iniciada = await iniciarSuscripcion(
      await peticionDeSistema(),
      { clientaId: clienta.id, plan: "generico", periodicidad: "mensual", medio: "transferencia", correoDelPagador: "lucia@ejemplo.invalid", urlDeRetorno: RETORNO },
      deps,
    );
    if (iniciada.medio !== "transferencia") throw new Error("Se esperaba una transferencia.");

    await informarTransferencia(await peticionDeSistema(), iniciada.cobroId, LO_QUE_INFORMO, deps);

    const cobro = await cobroGuardado(iniciada.cobroId);
    expect(cobro.estado).toBe("pendiente");
    expect(cobro.transferencia?.informadaEn).toBe(iso(AVISO_DE_RENOVACION));
  });

  it("una persona sin cobros.pagar no informa, aunque vea los cobros de su cliente", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    const soloVe = await peticionDe(await personaDeLaClienta(clienta, ["cobros.ver"]));

    await expect(informarTransferencia(soloVe, cobro.id, LO_QUE_INFORMO, deps)).rejects.toBeInstanceOf(PermisoDenegado);
    expect((await cobroGuardado(cobro.id)).transferencia?.informadaEn ?? null).toBeNull();
  });

  it("lo que se informa va de 1 a 300 caracteres, sin contar los espacios de los bordes", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    const req = await quienPaga(clienta);

    for (const datos of ["", "    ", "x".repeat(301)]) {
      const error = await rechazoDe(informarTransferencia(req, cobro.id, datos, deps));
      expect(error).toBeInstanceOf(ReglaIncumplida);
      expect(error.message).toBe(MENSAJE_DE_LO_QUE_SE_INFORMA);
    }
    await informarTransferencia(req, cobro.id, `  ${"x".repeat(300)}  `, deps);
    expect((await cobroGuardado(cobro.id)).transferencia?.datosQueInformo).toBe("x".repeat(300));
  });

  it("no se informa un cobro que no espera una transferencia: por Mercado Pago, o que ya no está pendiente", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const porMercadoPago = await crearCobro(clienta, { suscripcion: suscripcion.id });
    const anulado = await crearCobro(clienta, { suscripcion: suscripcion.id, medio: "transferencia", estado: "anulado" });
    const req = await quienPaga(clienta);

    for (const cobro of [porMercadoPago, anulado]) {
      const error = await rechazoDe(informarTransferencia(req, cobro.id, LO_QUE_INFORMO, deps));
      expect(error.message).toBe(MENSAJE_DEL_COBRO_QUE_NO_ESPERA);
      expect((await cobroGuardado(cobro.id)).transferencia?.informadaEn ?? null).toBeNull();
    }
  });

  it("informar otra vez lo mismo no cambia nada; informar otra cosa se rechaza y vale la primera", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);

    await informarEl(DIA_9, clienta, cobro);
    const error = await rechazoDe(informarEl(DIA_9, clienta, cobro, "Otra transferencia, del Banco Nación."));

    expect(error.message).toBe(MENSAJE_DE_LA_TRANSFERENCIA_YA_INFORMADA);
    const guardado = await cobroGuardado(cobro.id);
    expect(guardado.transferencia?.informadaEn).toBe(iso(DIA_6));
    expect(guardado.transferencia?.datosQueInformo).toBe(LO_QUE_INFORMO);
  });
});

describe("confirmar una transferencia", () => {
  it("confirmar extiende un período y activa: el primer período de una suscripción por transferencia", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const iniciada = await iniciarSuscripcion(
      await peticionDeSistema(),
      { clientaId: clienta.id, plan: "generico", periodicidad: "mensual", medio: "transferencia", correoDelPagador: "lucia@ejemplo.invalid", urlDeRetorno: RETORNO },
      deps,
    );
    if (iniciada.medio !== "transferencia") throw new Error("Se esperaba una transferencia.");
    const informadaEn = "2027-03-06T18:20:00-03:00";
    deps.reloj.fijarEn(informadaEn);
    await informarTransferencia(await peticionDeSistema(), iniciada.cobroId, LO_QUE_INFORMO, deps);

    await confirmarEl("2027-03-08T09:00:00-03:00", { id: iniciada.cobroId });

    const cobro = await cobroGuardado(iniciada.cobroId);
    expect(cobro.estado).toBe("aprobado");
    expect(cobro.aprobadoEn).toBe(iso(informadaEn));
    expect(cobro.periodoDesde).toBe(iso(informadaEn));
    expect(cobro.periodoHasta).toBe(iso("2027-04-06T18:20:00-03:00"));
    expect(cobro.monto).toBe(iniciada.monto);
    const suscripcion = await suscripcionGuardada(iniciada.suscripcionId);
    expect(suscripcion.estado).toBe("activa");
    expect(suscripcion.inicioDelServicio).toBe(iso(informadaEn));
    expect(suscripcion.pagadoHasta).toBe(iso("2027-04-06T18:20:00-03:00"));
    expect(suscripcion.historial?.at(-1)).toMatchObject({ de: "pendiente", a: "activa" });
    const sucesos = await sucesosDe(suscripcion);
    expect(sucesos.map((suceso) => [suceso.tipo, (suceso.datos as { primeraVez?: boolean }).primeraVez])).toEqual([["suscripcionActivada", true]]);
    expect(await servicioDisponible(payload, clienta.id, new Date("2027-03-08T09:00:00-03:00"))).toBe(true);
  });

  it("confirmar dos veces extiende una", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    const { req } = await quienConfirma();

    await confirmarEl(DIA_12, cobro, req);
    await confirmarEl(DIA_12, cobro, req);
    await confirmarEl(DIA_12, cobro);

    expect((await suscripcionGuardada(suscripcion.id)).pagadoHasta).toBe(iso("2027-04-10T15:00:00.000-03:00"));
    const guardado = await cobroGuardado(cobro.id);
    expect(guardado.historial?.map((entrada) => entrada.a)).toEqual(["pendiente", "aprobado"]);
  });

  it("confirmar un cobro rechazado se rechaza, y rechazar uno confirmado también", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const rechazado = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, rechazado);
    await rechazarEl(DIA_12, rechazado);

    const alConfirmar = await rechazoDe(confirmarEl(DIA_12, rechazado));

    expect(alConfirmar).toBeInstanceOf(ReglaIncumplida);
    expect(alConfirmar.message).toBe(MENSAJE_DE_UNA_TRANSFERENCIA_RECHAZADA);
    expect((await cobroGuardado(rechazado.id)).estado).toBe("rechazado");
    expect((await suscripcionGuardada(suscripcion.id)).pagadoHasta).toBe(iso(PAGADO_HASTA));

    const otra = await clientaQuePagaPorTransferencia();
    const confirmado = await renovacionDe(otra.suscripcion);
    await informarEl(DIA_6, otra.clienta, confirmado);
    await confirmarEl(DIA_12, confirmado);

    const alRechazar = await rechazoDe(rechazarEl(DIA_12, confirmado));

    expect(alRechazar.message).toBe(MENSAJE_DE_UNA_TRANSFERENCIA_CONFIRMADA);
    expect((await cobroGuardado(confirmado.id)).estado).toBe("aprobado");
  });

  it("rechazar dos veces no cambia nada la segunda", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);

    await rechazarEl(DIA_12, cobro);
    await rechazarEl(DIA_12, cobro);

    expect((await cobroGuardado(cobro.id)).historial?.map((entrada) => entrada.a)).toEqual(["pendiente", "rechazado"]);
    expect((await sucesosDe(suscripcion)).map((suceso) => suceso.tipo)).toEqual(["transferenciaRechazada"]);
  });

  it("dos confirmaciones a la vez de la misma transferencia aplican el pago una vez", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia({ estado: "pausada" });
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    deps.reloj.fijarEn(DIA_12);
    const [una, otra] = [await quienConfirma(), await quienConfirma()];

    const resultados = await Promise.allSettled([confirmarTransferencia(una.req, cobro.id, deps), confirmarTransferencia(otra.req, cobro.id, deps)]);

    expect(resultados.map((resultado) => resultado.status)).toEqual(["fulfilled", "fulfilled"]);
    expect((await cobroGuardado(cobro.id)).historial?.map((entrada) => entrada.a)).toEqual(["pendiente", "aprobado"]);
    const despues = await suscripcionGuardada(suscripcion.id);
    expect(despues.pagadoHasta).toBe(iso("2027-04-10T15:00:00.000-03:00"));
    expect(despues.historial?.map((entrada) => entrada.a)).toEqual(["activa"]);
    expect((await sucesosDe(suscripcion)).map((suceso) => suceso.tipo)).toEqual(["suscripcionActivada"]);
  });

  it("una confirmación y un rechazo a la vez: entra uno y el otro se niega", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia({ estado: "pausada" });
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    deps.reloj.fijarEn(DIA_12);
    const [una, otra] = [await quienConfirma(), await quienConfirma()];

    const [confirmar, rechazar] = await Promise.allSettled([
      confirmarTransferencia(una.req, cobro.id, deps),
      rechazarTransferencia(otra.req, cobro.id, MOTIVO, deps),
    ]);

    const guardado = await cobroGuardado(cobro.id);
    expect(guardado.historial).toHaveLength(2);
    if (guardado.estado === "aprobado") {
      expect([confirmar.status, rechazar.status]).toEqual(["fulfilled", "rejected"]);
      expect((rechazar as PromiseRejectedResult).reason.message).toBe(MENSAJE_DE_UNA_TRANSFERENCIA_CONFIRMADA);
      expect((await suscripcionGuardada(suscripcion.id)).pagadoHasta).toBe(iso("2027-04-10T15:00:00.000-03:00"));
    } else {
      expect(guardado.estado).toBe("rechazado");
      expect([confirmar.status, rechazar.status]).toEqual(["rejected", "fulfilled"]);
      expect((confirmar as PromiseRejectedResult).reason.message).toBe(MENSAJE_DE_UNA_TRANSFERENCIA_RECHAZADA);
      expect((await suscripcionGuardada(suscripcion.id)).pagadoHasta).toBe(iso(PAGADO_HASTA));
    }
  });

  it("no se confirma ni se rechaza una transferencia que no se informó", async () => {
    const { suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);

    expect((await rechazoDe(confirmarEl(DIA_12, cobro))).message).toBe(MENSAJE_SIN_INFORMAR);
    expect((await rechazoDe(rechazarEl(DIA_12, cobro))).message).toBe(MENSAJE_SIN_INFORMAR);
    expect((await cobroGuardado(cobro.id)).estado).toBe("pendiente");
  });

  it("una persona de cliente no confirma", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    const titular = await peticionDe(await crearDuena(clienta));

    await expect(confirmarEl(DIA_12, cobro, titular)).rejects.toBeInstanceOf(PermisoDenegado);
    await expect(rechazarEl(DIA_12, cobro, titular)).rejects.toBeInstanceOf(PermisoDenegado);
    expect((await cobroGuardado(cobro.id)).estado).toBe("pendiente");
  });

  it("cobros.administrar sin confirmarTransferencias tampoco", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    const administra = await peticionDe(await personaDeAxs(["cobros.administrar"]));

    await expect(confirmarEl(DIA_12, cobro, administra)).rejects.toBeInstanceOf(PermisoDenegado);
    await expect(rechazarEl(DIA_12, cobro, administra)).rejects.toBeInstanceOf(PermisoDenegado);
    expect((await cobroGuardado(cobro.id)).estado).toBe("pendiente");
  });

  it("el actor de sistema no confirma ni rechaza: solo una persona de Axs mueve dinero", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);

    const alConfirmar = await rechazoDe(confirmarEl(DIA_12, cobro, await peticionDeSistema()));
    const alRechazar = await rechazoDe(rechazarEl(DIA_12, cobro, await peticionDeSistema()));

    expect([alConfirmar.message, alRechazar.message]).toEqual([MENSAJE_DEL_SISTEMA_QUE_NO_CONFIRMA, MENSAJE_DEL_SISTEMA_QUE_NO_CONFIRMA]);
    expect((await cobroGuardado(cobro.id)).estado).toBe("pendiente");
  });

  it("el historial del cobro dice quién confirmó, y su correo queda aunque se borre a la persona", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    const { persona, req } = await quienConfirma();

    await confirmarEl(DIA_12, cobro, req);

    const confirmado = await cobroGuardado(cobro.id);
    expect(confirmado.historial?.at(-1)).toMatchObject({ en: iso(DIA_12), de: "pendiente", a: "aprobado", fuente: "panel", quien: `usuario ${persona.id}` });
    expect(confirmado.transferencia).toMatchObject({ confirmadaPor: persona.id, confirmadaEn: iso(DIA_12), correoDeQuienResolvio: persona.email });

    await payload.db.deleteOne({ collection: "usuarios", where: { id: { equals: persona.id } } });
    const sinLaPersona = await cobroGuardado(cobro.id);
    expect(sinLaPersona.transferencia?.confirmadaPor ?? null).toBeNull();
    expect(sinLaPersona.transferencia?.correoDeQuienResolvio).toBe(persona.email);
  });

  it("el correo de quien confirmó lo lee solo quien administra los cobros, no el cliente", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    const { persona, req } = await quienConfirma();
    await confirmarEl(DIA_12, cobro, req);

    const delCliente = await pedir("GET", `/api/cobros/${cobro.id}`, { como: await personaDeLaClienta(clienta, ["cobros.ver"]) });
    const deAxs = await pedir("GET", `/api/cobros/${cobro.id}`, { como: await personaDeAxs(["cobros.administrar"]) });

    expect(delCliente.status).toBe(200);
    const leido = (await delCliente.json()) as Cobro;
    expect(leido.transferencia?.datosQueInformo).toBe(LO_QUE_INFORMO);
    expect(leido.transferencia?.correoDeQuienResolvio).toBeUndefined();
    expect(((await deAxs.json()) as Cobro).transferencia?.correoDeQuienResolvio).toBe(persona.email);
  });
});

describe("la transferencia que espera (Foco 9, D39)", () => {
  it("una transferencia informada el día 6 de la gracia y sin confirmar mantiene el sitio en el aire el día 12", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    expect(await servicioDisponible(payload, clienta.id, new Date(DIA_12))).toBe(false);

    await informarEl(DIA_6, clienta, cobro);

    expect(await servicioDisponible(payload, clienta.id, new Date(DIA_12))).toBe(true);
  });

  it("confirmada el día 12, el período corre desde el día 6: desde el fin del período anterior, porque el 6 cae en la gracia", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia({ estado: "pausada" });
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);

    await confirmarEl(DIA_12, cobro);

    const confirmado = await cobroGuardado(cobro.id);
    expect(confirmado.periodoDesde).toBe(iso(PAGADO_HASTA));
    expect(confirmado.periodoHasta).toBe(iso("2027-04-10T15:00:00.000-03:00"));
    expect(confirmado.aprobadoEn).toBe(iso(DIA_6));
    const despues = await suscripcionGuardada(suscripcion.id);
    expect(despues.pagadoHasta).toBe(iso("2027-04-10T15:00:00.000-03:00"));
    expect(despues.estado).toBe("activa");
    expect((await sucesosDe(suscripcion)).map((suceso) => [suceso.tipo, (suceso.datos as { primeraVez?: boolean }).primeraVez])).toEqual([
      ["suscripcionActivada", false],
    ]);
  });

  it("informada el día 9 (después de la gracia) y confirmada el 12, el período corre desde el 9", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia({ estado: "pausada" });
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_9, clienta, cobro);
    expect(await servicioDisponible(payload, clienta.id, new Date(DIA_12))).toBe(true);

    await confirmarEl(DIA_12, cobro);

    const confirmado = await cobroGuardado(cobro.id);
    expect(confirmado.periodoDesde).toBe(iso(DIA_9));
    expect(confirmado.periodoHasta).toBe(iso("2027-04-19T11:00:00-03:00"));
    expect((await suscripcionGuardada(suscripcion.id)).pagadoHasta).toBe(iso("2027-04-19T11:00:00-03:00"));
  });

  it("un aumento entre el cobro y la confirmación no abre montoDistinto: se esperaba el monto del cobro, que es lo que se transfirió", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await payload.update({ collection: "suscripciones", id: suscripcion.id, data: { monto: 34900 }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await informarEl(DIA_6, clienta, cobro);

    await confirmarEl(DIA_12, cobro);

    expect((await cobroGuardado(cobro.id))).toMatchObject({ estado: "aprobado", monto: suscripcion.monto });
    expect(await revisionesDe(clienta)).toEqual([]);
  });

  it("rechazada el día 12, el sitio sale del aire en ese momento y el estado guardado no cambia: lo mueve cobros:avanzar", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    const { persona, req } = await quienConfirma();
    expect(await servicioDisponible(payload, clienta.id, new Date(DIA_12))).toBe(true);

    await rechazarEl(DIA_12, cobro, req);

    const rechazado = await cobroGuardado(cobro.id);
    expect(rechazado.estado).toBe("rechazado");
    expect(rechazado.aprobadoEn ?? null).toBeNull();
    expect(rechazado.transferencia).toMatchObject({ motivoDelRechazo: MOTIVO, correoDeQuienResolvio: persona.email });
    expect(rechazado.historial?.at(-1)).toMatchObject({ en: iso(DIA_12), de: "pendiente", a: "rechazado", fuente: "panel", quien: `usuario ${persona.id}` });
    const despues = await suscripcionGuardada(suscripcion.id);
    expect([despues.estado, despues.pagadoHasta, despues.historial ?? []]).toEqual(["activa", iso(PAGADO_HASTA), []]);
    const sucesos = await sucesosDe(suscripcion);
    expect(sucesos.map((suceso) => [suceso.tipo, suceso.datos])).toEqual([
      ["transferenciaRechazada", { tipo: "transferenciaRechazada", clientaId: clienta.id, suscripcionId: suscripcion.id, cobroId: cobro.id }],
    ]);
    expect(await servicioDisponible(payload, clienta.id, new Date(DIA_12))).toBe(false);
  });

  it("el motivo de un rechazo va de 1 a 300 caracteres", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    const { req } = await quienConfirma();

    for (const motivo of ["", "   ", "x".repeat(301)]) {
      const error = await rechazoDe(rechazarTransferencia(req, cobro.id, motivo, deps));
      expect(error.message).toBe(MENSAJE_DEL_MOTIVO_DEL_RECHAZO);
    }
    expect((await cobroGuardado(cobro.id)).estado).toBe("pendiente");
  });

  it("solo un cobro de período sostiene la gracia: otro cobro de la suscripción con su transferencia informada no", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    await crearCobro(clienta, {
      suscripcion: suscripcion.id,
      concepto: "extra",
      extra: "dominio",
      monto: 15000,
      medio: "transferencia",
      transferencia: { informadaEn: iso(DIA_6), datosQueInformo: LO_QUE_INFORMO },
    });

    expect(await servicioDisponible(payload, clienta.id, new Date(DIA_12))).toBe(false);
  });
});

describe("los cobros únicos por transferencia se confirman por el mismo camino", () => {
  it("las dos mitades del diseño se informan y se confirman, y con las dos el diseño queda pagado sin tocar la suscripción", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta, { plan: "aMedida", estado: "pendiente", pagadoHasta: null, inicioDelServicio: null, monto: 49900, montoSinCupon: 49900 });
    const mitades = await cobrarElDisenoPorTransferencia(await peticionDe(await crearAdministradorAxs()), clienta.id, deps);
    const { req } = await quienConfirma();

    await informarEl(DIA_6, clienta, { id: mitades.primeraMitad.cobroId });
    await confirmarEl(DIA_9, { id: mitades.primeraMitad.cobroId }, req);
    expect(await disenoPagado(await peticionDeSistema(), clienta.id)).toBe(false);
    await informarEl(DIA_9, clienta, { id: mitades.segundaMitad.cobroId });
    await confirmarEl(DIA_12, { id: mitades.segundaMitad.cobroId }, req);

    for (const [id, monto, informadaEn] of [
      [mitades.primeraMitad.cobroId, mitades.primeraMitad.monto, DIA_6],
      [mitades.segundaMitad.cobroId, mitades.segundaMitad.monto, DIA_9],
    ] as const) {
      const mitad = await cobroGuardado(id);
      expect(mitad).toMatchObject({ estado: "aprobado", monto, aprobadoEn: iso(informadaEn) });
      expect(mitad.periodoDesde ?? null).toBeNull();
    }
    expect(await disenoPagado(await peticionDeSistema(), clienta.id)).toBe(true);
    const sinTocar = await suscripcionGuardada(suscripcion.id);
    expect([sinTocar.estado, sinTocar.pagadoHasta ?? null, sinTocar.inicioDelServicio ?? null]).toEqual(["pendiente", null, null]);
    expect(await sucesosDe(suscripcion)).toHaveLength(0);
  });

  it("un extra por transferencia confirmado abre extraPagado, una sola vez", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const { clienta } = await clientaQuePagaPorTransferencia();
    const { cobroId } = await crearCobroUnico(
      await peticionDe(await crearAdministradorAxs()),
      { clientaId: clienta.id, concepto: "extra", extra: "dominio", medio: "transferencia" },
      deps,
    );
    await informarEl(DIA_6, clienta, { id: cobroId });

    await confirmarEl(DIA_9, { id: cobroId });
    await confirmarEl(DIA_9, { id: cobroId });

    expect((await cobroGuardado(cobroId)).estado).toBe("aprobado");
    expect((await revisionesDe(clienta)).map((revision) => [revision.tipo, revision.cobro])).toEqual([["extraPagado", cobroId]]);
  });
});

describe("el cobro de la renovación", () => {
  it("la renovación no se crea dos veces para el mismo período", async () => {
    const { suscripcion } = await clientaQuePagaPorTransferencia();
    const sistema = await peticionDeSistema();

    const primera = await crearCobroDeRenovacion(sistema, suscripcion, deps);
    const segunda = await crearCobroDeRenovacion(sistema, suscripcion, deps);

    const cobros = await cobrosDe(suscripcion);
    expect(cobros).toHaveLength(1);
    expect(primera).toEqual({ cobroId: cobros[0]!.id, venceEl: iso(PAGADO_HASTA), creado: true });
    expect(segunda).toEqual({ cobroId: cobros[0]!.id, venceEl: iso(PAGADO_HASTA), creado: false });
    expect(cobros[0]).toMatchObject({ concepto: "periodo", medio: "transferencia", estado: "pendiente", monto: suscripcion.monto, venceEl: iso(PAGADO_HASTA) });
  });

  it("no se crea antes de los diasDeAvisoDeRenovacion días previos al vencimiento, ni para otro medio o una suscripción terminada", async () => {
    const { suscripcion } = await clientaQuePagaPorTransferencia();
    const otraClienta = await crearClienta({ sinSuscripcion: true });
    const automatica = await crearSuscripcion(otraClienta, { pagadoHasta: iso(PAGADO_HASTA) });
    const terminada = await clientaQuePagaPorTransferencia({ estado: "dadaDeBaja", terminadaEn: iso("2027-03-01T10:00:00-03:00") });
    const sistema = await peticionDeSistema();

    deps.reloj.fijarEn("2027-03-05T14:59:00-03:00");
    expect(await crearCobroDeRenovacion(sistema, suscripcion, deps)).toBeNull();
    deps.reloj.fijarEn(AVISO_DE_RENOVACION);
    expect(await crearCobroDeRenovacion(sistema, automatica, deps)).toBeNull();
    expect(await crearCobroDeRenovacion(sistema, terminada.suscripcion, deps)).toBeNull();

    expect(await cobrosDe(suscripcion)).toHaveLength(0);
    expect(await cobrosDe(automatica)).toHaveLength(0);
    expect(await cobrosDe(terminada.suscripcion)).toHaveLength(0);
  });

  it("después de un rechazo, la renovación siguiente crea otro cobro para el mismo período", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const rechazado = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, rechazado);
    await rechazarEl(DIA_12, rechazado);

    const otro = await crearCobroDeRenovacion(await peticionDeSistema(), suscripcion, deps);

    expect(otro).toMatchObject({ venceEl: iso(PAGADO_HASTA), creado: true });
    expect((await cobrosDe(suscripcion)).map((cobro) => cobro.estado)).toEqual(["rechazado", "pendiente"]);
  });

  it("una persona sin cobros.administrar no crea una renovación", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();

    await expect(crearCobroDeRenovacion(await quienPaga(clienta), suscripcion, deps)).rejects.toBeInstanceOf(PermisoDenegado);
    expect(await cobrosDe(suscripcion)).toHaveLength(0);
  });
});

describe("las rutas del panel", () => {
  it("informar por HTTP guarda lo informado y no lee un monto del pedido", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);

    const respuesta = await pedir("POST", "/api/cobros/panel/transferencias/informar", {
      como: await personaDeLaClienta(clienta, ["cobros.pagar"]),
      json: { cobroId: cobro.id, datos: LO_QUE_INFORMO, monto: 1 },
      cabeceras: desdeOtraDireccion(),
    });

    expect(respuesta.status).toBe(200);
    const guardado = await cobroGuardado(cobro.id);
    expect(guardado.transferencia?.datosQueInformo).toBe(LO_QUE_INFORMO);
    expect(guardado.monto).toBe(suscripcion.monto);
  });

  it("confirmar y rechazar por HTTP piden confirmarTransferencias, y un pedido mal formado es un 400", async () => {
    const { clienta, suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);
    await informarEl(DIA_6, clienta, cobro);
    const administra = await personaDeAxs(["cobros.administrar"]);
    const confirma = await personaDeAxs(["cobros.confirmarTransferencias"]);
    vi.mocked(after).mockClear();

    const sinElPermiso = await pedir("POST", "/api/cobros/panel/transferencias/rechazar", {
      como: administra,
      json: { cobroId: cobro.id, motivo: MOTIVO },
      cabeceras: desdeOtraDireccion(),
    });
    const malFormado = await pedir("POST", "/api/cobros/panel/transferencias/confirmar", {
      como: confirma,
      json: { cobroId: String(cobro.id) },
      cabeceras: desdeOtraDireccion(),
    });
    const sinMotivo = await pedir("POST", "/api/cobros/panel/transferencias/rechazar", {
      como: confirma,
      json: { cobroId: cobro.id, motivo: " " },
      cabeceras: desdeOtraDireccion(),
    });
    const confirmada = await pedir("POST", "/api/cobros/panel/transferencias/confirmar", {
      como: confirma,
      json: { cobroId: cobro.id },
      cabeceras: desdeOtraDireccion(),
    });

    expect([sinElPermiso.status, malFormado.status, sinMotivo.status, confirmada.status]).toEqual([403, 400, 400, 200]);
    expect(await sinMotivo.json()).toEqual({ error: MENSAJE_DEL_MOTIVO_DEL_RECHAZO });
    expect((await cobroGuardado(cobro.id)).estado).toBe("aprobado");
    // Solo la que respondió 200 deja para después entregar los sucesos que anotó.
    expect(vi.mocked(after)).toHaveBeenCalledTimes(1);
  });

  it("sin sesión, 401 y nada cambia", async () => {
    const { suscripcion } = await clientaQuePagaPorTransferencia();
    const cobro = await renovacionDe(suscripcion);

    const respuesta = await pedir("POST", "/api/cobros/panel/transferencias/informar", {
      json: { cobroId: cobro.id, datos: LO_QUE_INFORMO },
      cabeceras: desdeOtraDireccion(),
    });

    expect(respuesta.status).toBe(401);
    expect((await cobroGuardado(cobro.id)).transferencia?.informadaEn ?? null).toBeNull();
  });

  it("una misma dirección que pasa el límite recibe 429", async () => {
    const cabeceras = desdeOtraDireccion();
    const estados: number[] = [];
    for (let vez = 0; vez < 31; vez += 1) {
      estados.push((await pedir("POST", "/api/cobros/panel/transferencias/confirmar", { json: { cobroId: 1 }, cabeceras })).status);
    }

    expect(estados.slice(0, 30).every((estado) => estado === 401)).toBe(true);
    expect(estados.at(-1)).toBe(429);
  });
});
