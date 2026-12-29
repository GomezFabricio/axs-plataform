import { sql } from "@payloadcms/db-postgres";
import { NextRequest } from "next/server";
import type { Payload } from "payload";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CABECERA_DE_LA_CLAVE_DEL_ALTA } from "@axs/cms-client/claves";
import * as rutaPagar from "@/app/api/altas/actual/pagar/route";
import * as rutaTransferencia from "@/app/api/altas/actual/transferencia/route";
import {
  MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR,
  MENSAJE_DEL_ENLACE_QUE_NO_VALE,
  MENSAJE_DEL_PEDIDO_NO_VALIDO,
  MENSAJE_DE_LAS_CONDICIONES_QUE_CAMBIARON,
  MENSAJE_DE_LA_TRANSFERENCIA_YA_AVISADA,
  MENSAJE_DE_LOS_INTENTOS_DE_PAGO,
  MENSAJE_DE_UNA_VISTA_PREVIA_PAGADA,
  MENSAJE_DE_UN_PAGO_EN_CURSO,
  MENSAJE_SIN_TRANSFERENCIA_PARA_AVISAR,
  versionDeLasCondiciones,
} from "@/altas/textos";
import { MENSAJE_DE_CUPON_QUE_NO_VALE } from "@/cobros/dominio/cotizacion";
import { alSuceder, olvidarOyentes } from "@/cobros/eventos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { MENSAJE_PROVEEDOR_NO_RESPONDIO } from "@/cobros/puertos";
import type { PedidoDeDebito } from "@/cobros/puertos";
import { oyenteDeCorreos } from "@/cobros/servicios/avisar";
import { CLAVE_DE_CUPONES_FALLIDOS, LIMITE_DE_CUPONES_FALLIDOS } from "@/cobros/servicios/cuponesFallidos";
import {
  MENSAJE_DE_LA_URL_DE_RETORNO,
  MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA,
  descartarSuscripcionPendiente,
  iniciarSuscripcion,
} from "@/cobros/servicios/iniciarSuscripcion";
import { rechazarTransferencia } from "@/cobros/servicios/transferencias";
import { conElAlta } from "@/altas/servicios/vistaPrevia";
import { parametrosDeAltas } from "@/globals/Parametros";
import { consultarRateLimit, restarAlRateLimit, sumarAlRateLimit } from "@/lib/rateLimit";
import type { Cobro, Suscripcion } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { ReglaIncumplida } from "@/permisos/errores";
import { altaNueva, cabeceraDeLaClave, desdeUnaDireccionNueva, escribirAlta, filaDelAlta } from "../../soporte/altas";
import type { AltaDePrueba } from "../../soporte/altas";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import { crearAdministradorAxs, crearCortesia, crearCupon, obtenerPayloadDeTest, peticionDe, peticionDeSistema } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * Pagar desde la vista previa y avisar de la transferencia (tarea 10 del proyecto del alta con vista previa; secciones 9 y 15 del diseño;
 * D49, D52, D59, D64, D68, D75, D77): `POST /api/altas/actual/pagar` y `POST /api/altas/actual/transferencia`, por las rutas reales, sin
 * servidor y con el proveedor falso. Es dinero: lo primero que se prueba es lo que **no** pasa (un monto del navegador, dos débitos, un
 * pago que se cruza con otro) y que ningún servicio del 5 corre con el candado del alta tomado.
 *
 * Los datos salen de `crearAlta` (D76), con el reloj de los cobros. Cada pedido sale de una dirección propia (`desdeUnaDireccionNueva`),
 * así el límite por dirección no se mezcla con el de la clave.
 */

vi.mock("@/cobros/proveedor", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/proveedor")>();
  return { ...original, dependenciasDeCobros: vi.fn() };
});
// Los dos servicios del 5 que el alta llama pasan tal cual; los tests los espían (que no corran con el candado del alta tomado, D64).
vi.mock("@/cobros/servicios/iniciarSuscripcion", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/servicios/iniciarSuscripcion")>();
  return {
    ...original,
    iniciarSuscripcion: vi.fn(original.iniciarSuscripcion),
    descartarSuscripcionPendiente: vi.fn(original.descartarSuscripcionPendiente),
  };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const DATOS_DE_AXS = "Alias: axs.cobros\nCBU: 0000003100000000000001\nTitular: Axs";
const CORREO_DE_AXS = "avisos@axs.ejemplo.invalid";
const MS_DE_UNA_HORA = 3_600_000;
const MS_DE_UN_MINUTO = 60_000;
const MS_DE_UN_DIA = 24 * MS_DE_UNA_HORA;
const NO_VALE = { error: MENSAJE_DEL_ENLACE_QUE_NO_VALE };

const PARAMETROS_DEL_ALTA = {
  altaSolaAbierta: true,
  rubrosAbiertos: ["marcaPersonal", "perfumes"],
  diasDeLaVistaPrevia: 7,
  horasDeUnaVistaPreviaNoReabierta: 24,
  vistasPreviasAbiertasMaximas: 300,
};

let payload: Payload;
let deps: DependenciasDePrueba;
let version: string;
let reales: typeof import("@/cobros/servicios/iniciarSuscripcion");

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  reales = await vi.importActual<typeof import("@/cobros/servicios/iniciarSuscripcion")>("@/cobros/servicios/iniciarSuscripcion");
});

beforeEach(async () => {
  // Los dos espías vuelven a ser los servicios del 5, sin llamadas ni respuestas puestas por un test anterior.
  vi.mocked(iniciarSuscripcion).mockReset().mockImplementation(reales.iniciarSuscripcion);
  vi.mocked(descartarSuscripcionPendiente).mockReset().mockImplementation(reales.descartarSuscripcionPendiente);
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: AHORA });
  vi.mocked(dependenciasDeCobros).mockReturnValue(deps);
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", `${SITIO_DE_AXS}/alta`);
  vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "http://{slug}.localhost:3102");
  await payload.updateGlobal({ slug: "parametros", data: { altas: PARAMETROS_DEL_ALTA } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  await payload.updateGlobal({
    slug: "parametros",
    data: { cobros: { datosDeTransferencia: DATOS_DE_AXS, horasDeUnLinkDePago: 72, correoDeAvisosDeAxs: CORREO_DE_AXS } },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  // Cada test entrega solo sus sucesos: la entrega lee toda la bandeja de la base del archivo.
  await payload.db.deleteMany({ collection: "sucesos-pendientes", where: { id: { exists: true } } });
  version = versionDeLasCondiciones((await parametrosDeAltas(await peticionDeSistema())).condiciones);
});

afterEach(async () => {
  olvidarOyentes();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await payload.updateGlobal({
    slug: "parametros",
    data: { cobros: { datosDeTransferencia: "", correoDeAvisosDeAxs: "", horasDeUnLinkDePago: 72 } },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
});

/** El cuerpo de «Pagar» de una pantalla que leyó las condiciones de hoy; `cambios` lo pisa. */
function pedidoDePago(cambios: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    periodicidad: "mensual",
    medio: "automatico",
    correo: "ana.gomez@ejemplo.invalid",
    aceptaLasCondiciones: true,
    versionDeLasCondiciones: version,
    ...cambios,
  };
}

async function pagar(clave: string | null, cuerpo: Record<string, unknown> = pedidoDePago(), cabeceras: Record<string, string> = {}): Promise<Response> {
  return pedir("POST", "/api/altas/actual/pagar", { json: cuerpo, cabeceras: { ...cabeceraDeLaClave(clave), ...desdeUnaDireccionNueva(), ...cabeceras } });
}

async function informar(clave: string | null, cuerpo: unknown = { datos: "Desde el Banco de Formosa a las 10" }): Promise<Response> {
  return pedir("POST", "/api/altas/actual/transferencia", { json: cuerpo, cabeceras: { ...cabeceraDeLaClave(clave), ...desdeUnaDireccionNueva() } });
}

async function pagoOk(alta: AltaDePrueba, cuerpo?: Record<string, unknown>): Promise<Record<string, unknown>> {
  const respuesta = await pagar(alta.clave, cuerpo);
  expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  return respuesta.json() as Promise<Record<string, unknown>>;
}

async function suscripcionesDe(clientaId: number): Promise<Suscripcion[]> {
  const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clientaId } }, depth: 0, overrideAccess: true, sort: "id" });
  return docs;
}

async function cobrosDe(suscripcionId: number): Promise<Cobro[]> {
  const { docs } = await payload.find({ collection: "cobros", where: { suscripcion: { equals: suscripcionId } }, depth: 0, overrideAccess: true, sort: "id" });
  return docs;
}

/** Los débitos que se le pidieron al falso, en orden. */
function pedidosAlFalso(): PedidoDeDebito[] {
  return deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "crearSuscripcion").map((llamada) => llamada.argumentos[0] as PedidoDeDebito);
}

function llamadasAlFalso(metodo: string): number {
  return deps.proveedor.llamadas.filter((llamada) => llamada.metodo === metodo).length;
}

/** La transferencia de ese cliente, la que está esperando: su cobro. */
async function cobroDeLaTransferencia(alta: AltaDePrueba): Promise<Cobro> {
  const vivas = (await suscripcionesDe(alta.clientaId)).filter((s) => s.estado === "pendiente");
  const cobro = (await cobrosDe(vivas.at(-1)!.id)).find((c) => c.medio === "transferencia" && c.estado === "pendiente");
  if (cobro === undefined) throw new Error("No hay una transferencia pendiente.");
  return cobro;
}

async function altaDe(altaId: number): Promise<Record<string, unknown> & { id: number }> {
  return filaDelAlta(altaId);
}

describe("pagar: lo que se inicia y con qué", () => {
  it("pagar inicia una suscripción genérica con el correo y la vuelta a /alta/listo/<referencia>", async () => {
    const alta = await altaNueva(deps, payload);

    const cuerpo = await pagoOk(alta, pedidoDePago({ correo: "  Ana.Gomez@Ejemplo.invalid " }));

    expect(cuerpo).toEqual({ medio: "automatico", urlDePago: expect.stringMatching(/^https:\/\/pago\.falso\.invalid\//) });
    const [pedido, ...otros] = pedidosAlFalso();
    expect(otros).toEqual([]);
    expect(pedido).toMatchObject({
      correoDelPagador: "ana.gomez@ejemplo.invalid",
      urlDeRetorno: `${SITIO_DE_AXS}/alta/listo/${alta.referencia}`,
      monto: 29900,
      periodicidad: "mensual",
    });
    const [suscripcion] = await suscripcionesDe(alta.clientaId);
    expect(suscripcion).toMatchObject({ plan: "generico", medio: "automatico", estado: "pendiente", correoDelPagador: "ana.gomez@ejemplo.invalid" });
    const fila = await altaDe(alta.altaId);
    expect(fila).toMatchObject({
      estado: "pagando",
      correo: "ana.gomez@ejemplo.invalid",
      suscripcion: suscripcion!.id,
      intentosDePago: 1,
      condiciones: { aceptadasEn: new Date(AHORA).toISOString(), version },
    });
    expect((fila["historial"] as Array<Record<string, unknown>>).at(-1)).toMatchObject({ de: "vistaPrevia", a: "pagando" });
  });

  it("dos pagar iguales dan el mismo link y no suman intentos", async () => {
    const alta = await altaNueva(deps, payload);

    const primero = await pagoOk(alta);
    const segundo = await pagoOk(alta);

    expect(segundo).toEqual(primero);
    expect(pedidosAlFalso()).toHaveLength(1);
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    expect(await suscripcionesDe(alta.clientaId)).toHaveLength(1);
    expect((await altaDe(alta.altaId))["intentosDePago"]).toBe(1);
  });

  it("dos pagar a la vez son un solo débito y un solo link", async () => {
    const alta = await altaNueva(deps, payload);

    const [uno, otro] = await Promise.all([pagar(alta.clave), pagar(alta.clave)]);

    expect(uno.status).toBe(200);
    expect(otro.status).toBe(200);
    expect(await otro.json()).toEqual(await uno.json());
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    expect(await suscripcionesDe(alta.clientaId)).toHaveLength(1);
    // Un intento es una suscripción o un débito nuevos, no un pedido (D52): un doble clic gasta uno.
    expect((await altaDe(alta.altaId))["intentosDePago"]).toBe(1);
  });

  it("con un cupón del 15 % el débito es 25415", async () => {
    const alta = await altaNueva(deps, payload);
    const cupon = await crearCupon({ valor: 15, duracion: "siempre" });

    await pagoOk(alta, pedidoDePago({ codigoDeCupon: ` ${cupon.codigo.toLowerCase()} ` }));

    expect(pedidosAlFalso().map((pedido) => pedido.monto)).toEqual([25415]);
    expect((await suscripcionesDe(alta.clientaId))[0]).toMatchObject({ monto: 25415, montoSinCupon: 29900, cupon: cupon.id });
  });

  it("un monto, un cliente, un sitio o un molde en el cuerpo se rechazan y no cambia nada", async () => {
    const alta = await altaNueva(deps, payload);
    const antes = await altaDe(alta.altaId);

    for (const intruso of [{ monto: 1 }, { clienta: 1 }, { sitio: 1 }, { molde: "perfumes" }, { plan: "aMedida" }, { suscripcion: 1 }]) {
      const respuesta = await pagar(alta.clave, pedidoDePago(intruso));
      expect(respuesta.status, JSON.stringify(intruso)).toBe(400);
      expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO });
    }

    expect(await suscripcionesDe(alta.clientaId)).toEqual([]);
    expect(deps.proveedor.llamadas).toEqual([]);
    expect(await altaDe(alta.altaId)).toEqual(antes);
  });

  it("sin aceptar las condiciones, o con otra versión, su mensaje y nada cambia", async () => {
    const alta = await altaNueva(deps, payload);
    const antes = await altaDe(alta.altaId);

    const sinAceptar = await pagar(alta.clave, pedidoDePago({ aceptaLasCondiciones: false }));
    const sinCampo = await pagar(alta.clave, pedidoDePago({ aceptaLasCondiciones: undefined }));
    const otraVersion = await pagar(alta.clave, pedidoDePago({ versionDeLasCondiciones: "000000000000" }));

    expect([sinAceptar.status, sinCampo.status]).toEqual([400, 400]);
    expect(await sinAceptar.json()).toEqual({ error: "Para pagar tenés que aceptar las condiciones." });
    expect(await sinCampo.json()).toEqual({ error: "Para pagar tenés que aceptar las condiciones." });
    expect(otraVersion.status).toBe(409);
    expect(await otraVersion.json()).toEqual({ error: MENSAJE_DE_LAS_CONDICIONES_QUE_CAMBIARON });
    expect(await suscripcionesDe(alta.clientaId)).toEqual([]);
    expect(deps.proveedor.llamadas).toEqual([]);
    expect(await altaDe(alta.altaId)).toEqual(antes);
  });

  it("un correo que no es un correo da su mensaje y nada cambia", async () => {
    const alta = await altaNueva(deps, payload);

    const respuesta = await pagar(alta.clave, pedidoDePago({ correo: "ana@" }));

    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: "Ese correo no parece válido. Revisalo." });
    expect((await altaDe(alta.altaId))["estado"]).toBe("vistaPrevia");
  });
});

describe("pagar: el alta y su plazo", () => {
  it("pagar pasa a pagando y extiende venceEl a 72 horas desde ahora", async () => {
    const alta = await altaNueva(deps, payload);
    // Una vista previa sin reabrir vence a las 24 horas: pagar la lleva hasta el fin del link de pago.
    expect(new Date((await altaDe(alta.altaId))["venceEl"] as string).getTime()).toBe(new Date(AHORA).getTime() + 24 * MS_DE_UNA_HORA);

    await pagoOk(alta);

    const fila = await altaDe(alta.altaId);
    expect(fila["estado"]).toBe("pagando");
    expect(new Date(fila["venceEl"] as string).toISOString()).toBe(new Date(new Date(AHORA).getTime() + 72 * MS_DE_UNA_HORA).toISOString());
  });

  it("repetir el mismo «Pagar» no vuelve a extender venceEl: solo un link nuevo lo extiende", async () => {
    const alta = await altaNueva(deps, payload);
    // Pasados 10 minutos, el primer «Pagar» cuenta como reabrir (7 días desde la creación, D60): eso pasa una sola vez.
    deps.reloj.avanzar(11 * MS_DE_UN_MINUTO);
    await pagoOk(alta);
    const primero = (await altaDe(alta.altaId))["venceEl"];

    // Cerca del final del plazo, 72 horas desde ahora pasarían de lo que tiene: repetir el pedido no lo mueve.
    deps.reloj.avanzar(100 * MS_DE_UNA_HORA);
    expect(deps.reloj.ahora().getTime() + 72 * MS_DE_UNA_HORA).toBeGreaterThan(new Date(primero as string).getTime());
    await pagoOk(alta);

    expect((await altaDe(alta.altaId))["venceEl"]).toEqual(primero);
    expect(pedidosAlFalso()).toHaveLength(1);

    // Un débito nuevo (otro período) sí es un link nuevo: lo extiende desde ahora.
    deps.reloj.avanzar(10 * MS_DE_UNA_HORA);
    await pagoOk(alta, pedidoDePago({ periodicidad: "anual" }));
    expect(new Date((await altaDe(alta.altaId))["venceEl"] as string).toISOString()).toBe(new Date(deps.reloj.ahora().getTime() + 72 * MS_DE_UNA_HORA).toISOString());
  });

  it("no acorta un plazo más largo que ya tenía", async () => {
    const alta = await altaNueva(deps, payload);
    const largo = new Date(new Date(AHORA).getTime() + 10 * MS_DE_UN_DIA).toISOString();
    await escribirAlta(alta.altaId, { venceEl: largo });

    await pagoOk(alta);

    expect(new Date((await altaDe(alta.altaId))["venceEl"] as string).toISOString()).toBe(largo);
  });

  it("en el origen axs no le pone venceEl", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs", correo: "ana.gomez@ejemplo.invalid" });
    expect((await altaDe(alta.altaId))["venceEl"] ?? null).toBeNull();

    await pagoOk(alta);

    const fila = await altaDe(alta.altaId);
    expect(fila["estado"]).toBe("pagando");
    expect(fila["venceEl"] ?? null).toBeNull();
  });

  it("pagar un alta pagada responde su mensaje y no cambia nada", async () => {
    const alta = await altaNueva(deps, payload);
    await escribirAlta(alta.altaId, { estado: "pagada" });
    const antes = await altaDe(alta.altaId);

    const respuesta = await pagar(alta.clave);

    expect(respuesta.status).toBe(409);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DE_UNA_VISTA_PREVIA_PAGADA });
    expect(await suscripcionesDe(alta.clientaId)).toEqual([]);
    expect(deps.proveedor.llamadas).toEqual([]);
    expect(await altaDe(alta.altaId)).toEqual(antes);
  });

  it("un alta que pagó (su suscripción cobró) y todavía no pasó a pagada responde su mensaje y no pide otro débito", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta);
    const [suscripcion] = await suscripcionesDe(alta.clientaId);
    await payload.update({
      collection: "suscripciones",
      id: suscripcion!.id,
      data: { estado: "activa", pagadoHasta: new Date(new Date(AHORA).getTime() + 30 * MS_DE_UN_DIA).toISOString() },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    const respuesta = await pagar(alta.clave);

    expect(respuesta.status).toBe(409);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DE_UNA_VISTA_PREVIA_PAGADA });
    expect(pedidosAlFalso()).toHaveLength(1);
    expect((await altaDe(alta.altaId))["intentosDePago"]).toBe(1);
  });

  it("pagar a los 11 minutos de creada cuenta como reabierta (D60): 7 días desde la creación", async () => {
    const alta = await altaNueva(deps, payload);
    const creada = new Date((await altaDe(alta.altaId))["createdAt"] as string).getTime();
    deps.reloj.avanzar(11 * MS_DE_UN_MINUTO);

    await pagoOk(alta);

    const fila = await altaDe(alta.altaId);
    expect(new Date(fila["reabiertaEn"] as string).toISOString()).toBe(deps.reloj.ahora().toISOString());
    // 7 días desde la creación son más que 72 horas desde ahora: el plazo largo gana.
    expect(new Date(fila["venceEl"] as string).getTime()).toBe(creada + 7 * MS_DE_UN_DIA);
  });

  it("pagar antes de los 10 minutos no cuenta como reabrir", async () => {
    const alta = await altaNueva(deps, payload);
    deps.reloj.avanzar(5 * MS_DE_UN_MINUTO);

    await pagoOk(alta);

    expect((await altaDe(alta.altaId))["reabiertaEn"] ?? null).toBeNull();
  });
});

describe("pagar: una clave que no vale responde siempre lo mismo", () => {
  it("una clave que no existe, de otra forma o sin cabecera, de un alta vencida, descartada o a medio vencer", async () => {
    const vencida = await altaNueva(deps, payload);
    await escribirAlta(vencida.altaId, { estado: "vencida" });
    const descartada = await altaNueva(deps, payload);
    await escribirAlta(descartada.altaId, { estado: "descartada" });
    const venciendo = await altaNueva(deps, payload);
    await escribirAlta(venciendo.altaId, { venciendoDesde: deps.reloj.ahora().toISOString() });
    const viva = await altaNueva(deps, payload);

    const respuestas = [
      await pagar("D".repeat(43)),
      await pagar(null),
      await pagar(viva.clave.slice(0, 42)),
      await pagar(vencida.clave),
      await pagar(descartada.clave),
      await pagar(venciendo.clave),
    ];

    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(404);
      expect(await respuesta.json()).toEqual(NO_VALE);
    }
    const aparte = await pedir("POST", `/api/altas/actual/pagar?clave=${viva.clave}`, { json: pedidoDePago(), cabeceras: desdeUnaDireccionNueva() });
    expect(aparte.status).toBe(404);
    expect(deps.proveedor.llamadas).toEqual([]);
    expect(await suscripcionesDe(viva.clientaId)).toEqual([]);
  });

  it("una sesión de Axs en el pedido no cambia nada: nunca mira req.user", async () => {
    const alta = await altaNueva(deps, payload);
    const administrador = await crearAdministradorAxs();

    const respuesta = await pedir("POST", "/api/altas/actual/pagar", {
      como: administrador,
      json: pedidoDePago(),
      cabeceras: { ...cabeceraDeLaClave(alta.clave), ...desdeUnaDireccionNueva() },
    });

    expect(respuesta.status).toBe(200);
    const [suscripcion] = await suscripcionesDe(alta.clientaId);
    expect(suscripcion!.historial?.[0]?.quien).toBe("sistema");
  });

  it("un cuerpo que no es JSON es 400 y uno muy grande, 413", async () => {
    const alta = await altaNueva(deps, payload);

    const roto = await pedir("POST", "/api/altas/actual/pagar", { texto: "{no es json", cabeceras: { ...cabeceraDeLaClave(alta.clave), ...desdeUnaDireccionNueva() } });
    const grande = await pagar(alta.clave, pedidoDePago({ relleno: "x".repeat(5000) }));

    expect(roto.status).toBe(400);
    expect(grande.status).toBe(413);
    expect(await suscripcionesDe(alta.clientaId)).toEqual([]);
  });

  it("las respuestas no llevan caché y las rutas contestan el preflight con el CORS del sitio de Axs, sin credenciales", async () => {
    const alta = await altaNueva(deps, payload);

    const respuesta = await pedir("POST", "/api/altas/actual/pagar", {
      json: pedidoDePago(),
      cabeceras: { ...cabeceraDeLaClave(alta.clave), ...desdeUnaDireccionNueva(), origin: SITIO_DE_AXS },
    });
    expect(respuesta.headers.get("cache-control")).toBe("no-store");
    expect(respuesta.headers.get("access-control-allow-origin")).toBe(SITIO_DE_AXS);
    expect(respuesta.headers.get("access-control-allow-credentials")).toBeNull();

    for (const ruta of [rutaPagar, rutaTransferencia]) {
      const preflight = ruta.OPTIONS(
        new NextRequest("http://localhost:3001/api/altas/actual/x", {
          method: "OPTIONS",
          headers: { origin: SITIO_DE_AXS, "access-control-request-method": "POST", "access-control-request-headers": CABECERA_DE_LA_CLAVE_DEL_ALTA },
        }),
      );
      expect(preflight.status).toBe(204);
      expect(preflight.headers.get("access-control-allow-origin")).toBe(SITIO_DE_AXS);
      expect(preflight.headers.get("access-control-allow-headers")?.toLowerCase()).toContain(CABECERA_DE_LA_CLAVE_DEL_ALTA.toLowerCase());
      expect(preflight.headers.get("access-control-allow-credentials")).toBeNull();
    }
  });
});

describe("el candado del alta no está tomado mientras corre el 5 (D64)", () => {
  /** Intenta el candado del alta desde otra conexión del pool: lo consigue solo si nadie lo tiene. */
  async function sondear(referencia: string): Promise<boolean> {
    const { rows } = await payload.db.drizzle.execute(sql`select pg_try_advisory_xact_lock(hashtext(${referencia})) as tomado`);
    return rows[0]?.["tomado"] === true;
  }

  it("iniciarSuscripcion y descartarSuscripcionPendiente corren con el candado del alta libre, y el proveedor también", async () => {
    const alta = await altaNueva(deps, payload);
    const sondeos: Array<{ donde: string; libre: boolean }> = [];
    const deIniciar = vi.mocked(iniciarSuscripcion).getMockImplementation()!;
    const deDescartar = vi.mocked(descartarSuscripcionPendiente).getMockImplementation()!;
    vi.mocked(iniciarSuscripcion).mockImplementation(async (...args) => {
      sondeos.push({ donde: "iniciarSuscripcion", libre: await sondear(alta.referencia) });
      return deIniciar(...args);
    });
    vi.mocked(descartarSuscripcionPendiente).mockImplementation(async (...args) => {
      sondeos.push({ donde: "descartarSuscripcionPendiente", libre: await sondear(alta.referencia) });
      return deDescartar(...args);
    });
    const crear = deps.proveedor.crearSuscripcion.bind(deps.proveedor);
    vi.spyOn(deps.proveedor, "crearSuscripcion").mockImplementation(async (...args) => {
      sondeos.push({ donde: "crearSuscripcion del proveedor", libre: await sondear(alta.referencia) });
      return crear(...args);
    });

    await pagoOk(alta);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));

    expect(sondeos.map((sondeo) => sondeo.donde)).toEqual([
      "iniciarSuscripcion",
      "crearSuscripcion del proveedor",
      "descartarSuscripcionPendiente",
      "iniciarSuscripcion",
    ]);
    expect(sondeos.filter((sondeo) => !sondeo.libre)).toEqual([]);
  });

  it("el sondeo sí ve el candado cuando alguien lo tiene (el espía no pasa por la razón equivocada)", async () => {
    const alta = await altaNueva(deps, payload);

    const adentro = await conElAlta(payload, alta.clave, deps.reloj.ahora(), async () => sondear(alta.referencia));

    expect(adentro).toEqual({ estado: "vigente", valor: false });
  });
});

describe("cambiar de idea en el pago (D52)", () => {
  it("tarjeta y después transferencia dan una suscripción viva y la anterior dadaDeBaja con su débito cancelando", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta);
    deps.proveedor.fallarCancelacion(1);

    const cuerpo = await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));

    expect(cuerpo).toEqual({ medio: "transferencia", datosDeTransferencia: DATOS_DE_AXS, monto: 29900, venceEl: new Date(new Date(AHORA).getTime() + 72 * MS_DE_UNA_HORA).toISOString() });
    const [anterior, vigente, ...otras] = await suscripcionesDe(alta.clientaId);
    expect(otras).toEqual([]);
    expect(anterior).toMatchObject({ estado: "dadaDeBaja", motivoDeBaja: "descartada", medio: "automatico" });
    expect(anterior!.debitos).toEqual([expect.objectContaining({ estado: "cancelando", vigente: false })]);
    expect(vigente).toMatchObject({ estado: "pendiente", medio: "transferencia" });
    const fila = await altaDe(alta.altaId);
    expect(fila).toMatchObject({ suscripcion: vigente!.id, intentosDePago: 2, estado: "pagando" });
    // El segundo intento, con el alta ya en `pagando`, queda anotado sin cambiar de estado.
    expect((fila["historial"] as Array<Record<string, unknown>>).at(-1)).toMatchObject({ de: "pagando", a: "pagando", quien: "persona del enlace" });
  });

  it("transferencia rechazada y después tarjeta", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
    expect((await informar(alta.clave)).status).toBe(200);
    const cobro = await cobroDeLaTransferencia(alta);
    await rechazarTransferencia(await peticionDe(await crearAdministradorAxs()), cobro.id, "No encontramos esa transferencia.", deps);

    const cuerpo = await pagoOk(alta);

    expect(cuerpo).toEqual({ medio: "automatico", urlDePago: expect.any(String) });
    const [anterior, vigente] = await suscripcionesDe(alta.clientaId);
    expect(anterior).toMatchObject({ estado: "dadaDeBaja", motivoDeBaja: "descartada" });
    expect(vigente).toMatchObject({ estado: "pendiente", medio: "automatico" });
    expect((await cobrosDe(anterior!.id))[0]).toMatchObject({ estado: "rechazado" });
    expect((await altaDe(alta.altaId))["intentosDePago"]).toBe(2);
  });

  it("transferencia rechazada y después otra transferencia empieza una suscripción nueva", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
    await informar(alta.clave);
    await rechazarTransferencia(await peticionDe(await crearAdministradorAxs()), (await cobroDeLaTransferencia(alta)).id, "No encontramos esa transferencia.", deps);

    const cuerpo = await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));

    expect(cuerpo["medio"]).toBe("transferencia");
    const [anterior, vigente, ...otras] = await suscripcionesDe(alta.clientaId);
    expect(otras).toEqual([]);
    expect(anterior!.estado).toBe("dadaDeBaja");
    expect(vigente).toMatchObject({ estado: "pendiente", medio: "transferencia" });
    expect(await cobrosDe(vigente!.id)).toEqual([expect.objectContaining({ estado: "pendiente", medio: "transferencia" })]);
  });

  it("con una transferencia informada sin rechazar, cambiar de medio responde Ya hay un pago en curso", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
    expect((await informar(alta.clave)).status).toBe(200);
    const antes = await altaDe(alta.altaId);

    const respuesta = await pagar(alta.clave, pedidoDePago({ medio: "automatico" }));

    expect(respuesta.status).toBe(409);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DE_UN_PAGO_EN_CURSO });
    expect(await suscripcionesDe(alta.clientaId)).toHaveLength(1);
    expect((await suscripcionesDe(alta.clientaId))[0]!.estado).toBe("pendiente");
    expect(llamadasAlFalso("crearSuscripcion")).toBe(0);
    expect(llamadasAlFalso("cancelarSuscripcion")).toBe(0);
    expect(await altaDe(alta.altaId)).toEqual(antes);
  });

  it("con una transferencia informada, pedir lo mismo otra vez devuelve lo mismo y no descarta nada", async () => {
    const alta = await altaNueva(deps, payload);
    const primero = await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
    await informar(alta.clave);

    const otraVez = await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));

    expect(otraVez).toEqual(primero);
    expect(await suscripcionesDe(alta.clientaId)).toHaveLength(1);
    expect(vi.mocked(descartarSuscripcionPendiente)).not.toHaveBeenCalled();
  });

  it("con la transferencia informada en el medio de los dos pasos, B3 se niega y la persona recibe Ya hay un pago en curso", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta);
    vi.mocked(descartarSuscripcionPendiente).mockRejectedValueOnce(new ReglaIncumplida(MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA));

    const respuesta = await pagar(alta.clave, pedidoDePago({ medio: "transferencia" }));

    expect(respuesta.status).toBe(409);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DE_UN_PAGO_EN_CURSO });
    expect(vi.mocked(iniciarSuscripcion)).toHaveBeenCalledTimes(1);
  });

  it("el cuarto intento responde su mensaje y no pide nada", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
    await pagoOk(alta);
    expect((await altaDe(alta.altaId))["intentosDePago"]).toBe(3);
    const antes = await altaDe(alta.altaId);
    const pedidosAntes = pedidosAlFalso().length;

    const respuesta = await pagar(alta.clave, pedidoDePago({ medio: "transferencia" }));

    expect(respuesta.status).toBe(409);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DE_LOS_INTENTOS_DE_PAGO });
    expect(await suscripcionesDe(alta.clientaId)).toHaveLength(3);
    expect(pedidosAlFalso()).toHaveLength(pedidosAntes);
    expect(await altaDe(alta.altaId)).toEqual(antes);
    // Pedir lo mismo que ya está en marcha sigue funcionando: el 5 devuelve el mismo link y no suma.
    expect((await pagar(alta.clave)).status).toBe(200);
    expect((await altaDe(alta.altaId))["intentosDePago"]).toBe(3);
  });

  describe("un solo inicio de pago en vuelo por alta", () => {
    /** Detiene el próximo `iniciarSuscripcion` antes de llegar al 5, hasta que el test lo suelta: así el pedido queda en el paso 2. */
    function conElProximoEnElPaso2(): { llego: Promise<void>; soltar: () => void } {
      let soltar!: () => void;
      let avisar!: () => void;
      const suelto = new Promise<void>((resolver) => (soltar = resolver));
      const llego = new Promise<void>((resolver) => (avisar = resolver));
      vi.mocked(iniciarSuscripcion).mockImplementationOnce(async (...args) => {
        avisar();
        await suelto;
        return reales.iniciarSuscripcion(...args);
      });
      return { llego, soltar };
    }

    async function conDosIntentosHechos(): Promise<AltaDePrueba> {
      const alta = await altaNueva(deps, payload);
      await pagoOk(alta);
      await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
      expect((await altaDe(alta.altaId))["intentosDePago"]).toBe(2);
      return alta;
    }

    it("dos «Pagar» de forma distinta con dos intentos hechos terminan en exactamente tres inicios y uno responde Ya hay un pago en curso", async () => {
      const alta = await conDosIntentosHechos();
      const primero = conElProximoEnElPaso2();

      const enVuelo = pagar(alta.clave, pedidoDePago({ medio: "automatico", periodicidad: "anual" }));
      await primero.llego;
      // El primero todavía no creó nada: lo guardado sigue diciendo dos intentos. El segundo es de otra forma.
      const otro = await pagar(alta.clave, pedidoDePago({ medio: "transferencia", periodicidad: "anual" }));

      expect(otro.status).toBe(409);
      expect(await otro.json()).toEqual({ error: MENSAJE_DE_UN_PAGO_EN_CURSO });
      primero.soltar();
      expect((await enVuelo).status).toBe(200);

      expect(await suscripcionesDe(alta.clientaId)).toHaveLength(3);
      expect((await altaDe(alta.altaId))["intentosDePago"]).toBe(3);
      // Y el rechazado no dejó nada: ni débito, ni cobro de más.
      expect(pedidosAlFalso()).toHaveLength(2);
    });

    it("un pedido idéntico mientras el primero sigue en vuelo es el mismo: un solo inicio, un solo link y un intento", async () => {
      const alta = await altaNueva(deps, payload);
      const primero = conElProximoEnElPaso2();

      const enVuelo = pagar(alta.clave);
      await primero.llego;
      const repetido = await pagar(alta.clave);
      primero.soltar();
      const original = await enVuelo;

      expect(repetido.status).toBe(200);
      expect(original.status).toBe(200);
      expect(await repetido.json()).toEqual(await original.json());
      expect(await suscripcionesDe(alta.clientaId)).toHaveLength(1);
      expect(deps.proveedor.cantidadDeDebitos).toBe(1);
      const fila = await altaDe(alta.altaId);
      expect(fila["intentosDePago"]).toBe(1);
      // El repetido no es otro intento: no queda anotado como uno.
      const pedidos = (fila["historial"] as Array<{ porque?: string }>).filter((entrada) => entrada.porque?.startsWith("Pidió pagar"));
      expect(pedidos).toHaveLength(1);
    });

    it("se suelta cuando termina, y también después de un error: el «Pagar» siguiente funciona", async () => {
      const alta = await altaNueva(deps, payload);
      vi.mocked(iniciarSuscripcion).mockRejectedValueOnce(new Error("algo se rompió"));
      vi.spyOn(console, "error").mockImplementation(() => undefined);

      const roto = await pagar(alta.clave, pedidoDePago({ periodicidad: "anual" }));
      expect(roto.status).toBe(500);

      // Otra forma distinta: si la reserva siguiera tomada respondería Ya hay un pago en curso.
      const despues = await pagar(alta.clave, pedidoDePago({ periodicidad: "mensual" }));
      expect(despues.status).toBe(200);
      const terminado = await pagar(alta.clave, pedidoDePago({ medio: "transferencia" }));
      expect(terminado.status).toBe(200);
    });

    it("se suelta también cuando el 5 rechaza (Mercado Pago que no responde)", async () => {
      const alta = await altaNueva(deps, payload);
      deps.proveedor.fallarLaProximaLlamada("crearSuscripcion");
      expect((await pagar(alta.clave)).status).toBe(503);

      expect((await pagar(alta.clave, pedidoDePago({ periodicidad: "anual" }))).status).toBe(200);
    });

    it("un rechazo del paso 1 (el cuarto intento) no deja la reserva tomada", async () => {
      const alta = await altaNueva(deps, payload);
      await pagoOk(alta);
      await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
      await pagoOk(alta);
      expect((await pagar(alta.clave, pedidoDePago({ medio: "transferencia" }))).status).toBe(409);

      // Lo que ya está en marcha se sigue pudiendo pedir: la reserva del rechazado no lo frena.
      expect((await pagar(alta.clave)).status).toBe(200);
    });
  });

  it("el sexto pagar de la hora responde 429", async () => {
    const alta = await altaNueva(deps, payload);

    for (let pedido = 1; pedido <= 5; pedido++) expect((await pagar(alta.clave)).status, `pedido ${pedido}`).toBe(200);
    const sexto = await pagar(alta.clave);

    expect(sexto.status).toBe(429);
    expect(Number(sexto.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);
    // Pasada la hora, el límite se reinicia.
    deps.reloj.avanzar(61 * MS_DE_UN_MINUTO);
    expect((await pagar(alta.clave)).status).toBe(200);
  });

  it("el límite de la hora cuenta solo claves que existen: una inventada no crea ningún contador", async () => {
    for (let pedido = 1; pedido <= 8; pedido++) expect((await pagar("E".repeat(43))).status).toBe(404);
  });

  it("un cupón inventado responde el mensaje de cotizar y cuenta como fallido", async () => {
    const alta = await altaNueva(deps, payload);
    const restantes = () => consultarRateLimit(CLAVE_DE_CUPONES_FALLIDOS, deps.reloj.ahora().getTime(), { ...LIMITE_DE_CUPONES_FALLIDOS, contar: false }).restantes;
    const antes = restantes();
    const estadoAntes = await altaDe(alta.altaId);

    const respuesta = await pagar(alta.clave, pedidoDePago({ codigoDeCupon: "NOEXISTE99" }));

    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DE_CUPON_QUE_NO_VALE });
    expect(restantes()).toBe(antes - 1);
    expect(await suscripcionesDe(alta.clientaId)).toEqual([]);
    expect(await altaDe(alta.altaId)).toEqual(estadoAntes);

    // Uno que vale no gasta ningún lugar.
    const cupon = await crearCupon();
    const despues = restantes();
    await pagoOk(alta, pedidoDePago({ codigoDeCupon: cupon.codigo }));
    expect(restantes()).toBe(despues);
  });

  it("con el tope de cupones fallidos agotado, «Pagar» con un código responde 429 y sin código sigue andando", async () => {
    const alta = await altaNueva(deps, payload);
    const instante = deps.reloj.ahora().getTime();
    for (let n = 0; n < LIMITE_DE_CUPONES_FALLIDOS.tope; n++) sumarAlRateLimit(CLAVE_DE_CUPONES_FALLIDOS, instante, LIMITE_DE_CUPONES_FALLIDOS);
    try {
      const conCodigo = await pagar(alta.clave, pedidoDePago({ codigoDeCupon: "NOEXISTE99" }));
      expect(conCodigo.status).toBe(429);
      expect(await suscripcionesDe(alta.clientaId)).toEqual([]);

      expect((await pagar(alta.clave)).status).toBe(200);
    } finally {
      for (let n = 0; n < LIMITE_DE_CUPONES_FALLIDOS.tope; n++) restarAlRateLimit(CLAVE_DE_CUPONES_FALLIDOS, instante);
    }
  });
});

describe("cuando el 5 o Mercado Pago no pueden (D59, D64, D75)", () => {
  it("sin la dirección del sitio de Axs en URLS_DE_RETORNO_PERMITIDAS responde No pudimos iniciar el pago, sin nombrar nada del 5", async () => {
    vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", "https://otro.ejemplo.invalid/alta");
    const alta = await altaNueva(deps, payload);
    const registro = vi.spyOn(payload.logger, "error");

    const respuesta = await pagar(alta.clave);

    expect(respuesta.status).toBe(503);
    const texto = await respuesta.text();
    expect(JSON.parse(texto)).toEqual({ error: MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR });
    expect(texto).not.toContain(MENSAJE_DE_LA_URL_DE_RETORNO);
    expect(JSON.stringify(registro.mock.calls)).toContain("URLS_DE_RETORNO_PERMITIDAS");
    expect(JSON.stringify(registro.mock.calls)).not.toContain("ana.gomez");
    expect(deps.proveedor.llamadas).toEqual([]);
  });

  it("una dirección de vuelta http de un servidor local tampoco sirve: el 5 acepta solo https y no se le abre una excepción (D75)", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "http://localhost:3106");
    vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", "http://localhost:3106/alta");
    const alta = await altaNueva(deps, payload);

    const respuesta = await pagar(alta.clave);

    expect(respuesta.status).toBe(503);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR });
    expect(deps.proveedor.llamadas).toEqual([]);
  });

  it("sin URL_DEL_SITIO_DE_AXS responde lo mismo y no gasta un intento ni cambia el alta", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const alta = await altaNueva(deps, payload);
    const antes = await altaDe(alta.altaId);

    const respuesta = await pagar(alta.clave);

    expect(respuesta.status).toBe(503);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR });
    expect(await altaDe(alta.altaId)).toEqual(antes);
  });

  it("si la dirección de vuelta no se permite no se gasta ningún intento, y arreglar la variable deja pagar", async () => {
    vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", "https://otro.ejemplo.invalid/alta");
    const alta = await altaNueva(deps, payload);
    await pagar(alta.clave);
    // El 5 se negó antes de crear nada: no hay suscripción ni débito, así que no se gastó ningún intento.
    expect(await altaDe(alta.altaId)).toMatchObject({ estado: "pagando", intentosDePago: 0 });

    vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", `${SITIO_DE_AXS}/alta`);
    expect((await pagar(alta.clave)).status).toBe(200);
    expect((await altaDe(alta.altaId))["intentosDePago"]).toBe(1);
  });

  it("si Mercado Pago no responde, la persona recibe su mensaje y volver a pagar completa el mismo débito sin gastar otro intento", async () => {
    const alta = await altaNueva(deps, payload);
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion");

    const caido = await pagar(alta.clave);

    expect(caido.status).toBe(503);
    expect(await caido.json()).toEqual({ error: MENSAJE_PROVEEDOR_NO_RESPONDIO });
    expect(await altaDe(alta.altaId)).toMatchObject({ estado: "pagando", intentosDePago: 1 });

    expect((await pagar(alta.clave)).status).toBe(200);
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    expect(await altaDe(alta.altaId)).toMatchObject({ intentosDePago: 1 });
    expect(await suscripcionesDe(alta.clientaId)).toHaveLength(1);
  });

  it("un cliente con una cortesía que le dio Axs no paga desde el alta: No pudimos iniciar el pago", async () => {
    const alta = await altaNueva(deps, payload);
    await crearCortesia({ id: alta.clientaId });

    const respuesta = await pagar(alta.clave);

    expect(respuesta.status).toBe(503);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR });
    expect((await altaDe(alta.altaId))["estado"]).toBe("vistaPrevia");
  });
});

describe("la transferencia se informa una vez (D64, D77)", () => {
  /** Los correos de cobros, con el oyente del proceso reemplazado por uno con el correo en memoria. */
  function conLosCorreos(): void {
    olvidarOyentes();
    alSuceder(oyenteDeCorreos(() => deps));
  }

  async function informadaDe(alta: AltaDePrueba): Promise<Cobro> {
    return payload.findByID({ collection: "cobros", id: (await cobroDeLaTransferencia(alta)).id, depth: 0, overrideAccess: true });
  }

  it("informa el cobro de la transferencia con lo que escribió, no cambia el estado del alta ni da los accesos", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));

    const respuesta = await informar(alta.clave, { datos: "  Desde el Banco de Formosa a las 10  " });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ ok: true });
    const cobro = await informadaDe(alta);
    expect(cobro.transferencia).toMatchObject({ datosQueInformo: "Desde el Banco de Formosa a las 10", informadaEn: deps.reloj.ahora().toISOString() });
    expect(cobro.estado).toBe("pendiente");
    // Los accesos llegan cuando Axs confirma: el alta sigue pagando y nadie recibió nada.
    expect(await altaDe(alta.altaId)).toMatchObject({ estado: "pagando" });
    expect(((await altaDe(alta.altaId))["accesos"] as { envio?: string | null } | null)?.envio ?? null).toBeNull();
  });

  it("informar manda transferenciaInformada a correoDeAvisosDeAxs, por entregarSucesos", async () => {
    conLosCorreos();
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));

    expect((await informar(alta.clave)).status).toBe(200);

    expect(deps.correo.enviados).toHaveLength(1);
    expect(deps.correo.enviados[0]).toMatchObject({ para: CORREO_DE_AXS });
    expect(deps.correo.enviados[0]?.texto).toContain("$29.900");
  });

  it("la segunda con el mismo texto responde lo mismo y no cambia nada", async () => {
    conLosCorreos();
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
    const primera = await informar(alta.clave);
    const cobroAntes = await informadaDe(alta);
    deps.reloj.avanzar(5 * MS_DE_UN_MINUTO);

    const segunda = await informar(alta.clave);

    expect(segunda.status).toBe(200);
    expect(await segunda.json()).toEqual(await primera.json());
    expect(await informadaDe(alta)).toEqual(cobroAntes);
    expect(deps.correo.enviados).toHaveLength(1);
  });

  it("con otro texto responde su mensaje y vale el primero", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
    await informar(alta.clave, { datos: "Primero" });
    const cobroAntes = await informadaDe(alta);

    const otra = await informar(alta.clave, { datos: "Otro texto" });

    expect(otra.status).toBe(409);
    expect(await otra.json()).toEqual({ error: MENSAJE_DE_LA_TRANSFERENCIA_YA_AVISADA });
    expect(await informadaDe(alta)).toEqual(cobroAntes);
  });

  it("dos «Ya transferí» a la vez dejan un solo aviso", async () => {
    conLosCorreos();
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));

    const [uno, otro] = await Promise.all([informar(alta.clave), informar(alta.clave)]);

    expect([uno.status, otro.status]).toEqual([200, 200]);
    expect(deps.correo.enviados).toHaveLength(1);
  });

  it("sin una transferencia que avisar (nunca pidió pagar, o pidió la tarjeta) responde su mensaje y no cambia nada", async () => {
    const sinPagar = await altaNueva(deps, payload);
    const conTarjeta = await altaNueva(deps, payload);
    await pagoOk(conTarjeta);

    for (const alta of [sinPagar, conTarjeta]) {
      const respuesta = await informar(alta.clave);
      expect(respuesta.status).toBe(409);
      expect(await respuesta.json()).toEqual({ error: MENSAJE_SIN_TRANSFERENCIA_PARA_AVISAR });
    }
    for (const alta of [sinPagar, conTarjeta]) {
      const informadas = await payload.count({ collection: "cobros", where: { and: [{ clienta: { equals: alta.clientaId } }, { "transferencia.informadaEn": { exists: true } }] }, overrideAccess: true });
      expect(informadas.totalDocs).toBe(0);
    }
  });

  it("lo que se informa va de 1 a 300 caracteres y el cuerpo no trae nada más", async () => {
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));

    for (const datos of ["", "   ", "x".repeat(301)]) {
      const respuesta = await informar(alta.clave, { datos });
      expect(respuesta.status).toBe(400);
      expect(await respuesta.json()).toEqual({ error: "Escribí de dónde y cuándo transferiste, en hasta 300 caracteres." });
    }
    const conCobro = await informar(alta.clave, { datos: "Banco", cobroId: 1 });
    expect(conCobro.status).toBe(400);
    expect(await conCobro.json()).toEqual({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO });
    expect((await informadaDe(alta)).transferencia?.informadaEn ?? null).toBeNull();
    expect((await informar(alta.clave, { datos: "x".repeat(300) })).status).toBe(200);
  });

  it("una clave que no vale responde el mismo 404, y una pagada también (no hay transferencia que avisar a quien ya pagó)", async () => {
    const vencida = await altaNueva(deps, payload);
    await escribirAlta(vencida.altaId, { estado: "vencida" });

    for (const clave of ["F".repeat(43), null, vencida.clave]) {
      const respuesta = await informar(clave);
      expect(respuesta.status).toBe(404);
      expect(await respuesta.json()).toEqual(NO_VALE);
    }
  });

  it("el correo de transferenciaInformada no se manda dentro de una transacción: sale después de informar y de entregar (D64)", async () => {
    conLosCorreos();
    const alta = await altaNueva(deps, payload);
    await pagoOk(alta, pedidoDePago({ medio: "transferencia" }));
    const sondeos: boolean[] = [];
    const enviar = deps.correo.enviar.bind(deps.correo);
    vi.spyOn(deps.correo, "enviar").mockImplementation(async (mensaje) => {
      const { rows } = await payload.db.drizzle.execute(sql`select pg_try_advisory_xact_lock(hashtext(${alta.referencia})) as tomado`);
      sondeos.push(rows[0]?.["tomado"] === true);
      return enviar(mensaje);
    });

    await informar(alta.clave);

    expect(sondeos).toEqual([true]);
  });
});
