import type { Payload } from "payload";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ESTADOS_DE_LA_VUELTA_DEL_ALTA } from "@axs/cms-client/claves";
import { cambiarEstado } from "@/altas/dominio/transiciones";
import { estadoDelAlta, ocultarCorreo } from "@/altas/servicios/estado";
import { versionDeLasCondiciones } from "@/altas/textos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { rechazarTransferencia } from "@/cobros/servicios/transferencias";
import { parametrosDeAltas } from "@/globals/Parametros";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { altaNueva, cabeceraDeLaClave, desdeUnaDireccionNueva, escribirAlta, filaDelAlta } from "../../soporte/altas";
import type { AltaDePrueba } from "../../soporte/altas";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import { crearAdministradorAxs, crearFilaDeAlta, crearSuscripcion, obtenerPayloadDeTest, peticionDe, peticionDeSistema } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * El estado de la vuelta del pago (tarea 10 del proyecto del alta con vista previa; sección 9 del diseño, «La vuelta»; D59):
 * `GET /api/altas/estado/<referencia>`, por la ruta real y sin servidor. La referencia es pública (va en la dirección de vuelta), así que
 * lo primero que se prueba es lo que **no** sale: nada más que `estado` y `correoOculto`, y una referencia que no existe responde como
 * una vencida (Foco 6).
 */

vi.mock("@/cobros/proveedor", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/proveedor")>();
  return { ...original, dependenciasDeCobros: vi.fn() };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const DATOS_DE_AXS = "Alias: axs.cobros\nCBU: 0000003100000000000001\nTitular: Axs";
const MS_DE_UN_MINUTO = 60_000;
const CORREO = "ana.gomez@gmail.com";
const VENCIDO = { estado: "vencido", correoOculto: null };

let payload: Payload;
let deps: DependenciasDePrueba;
let version: string;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(async () => {
  deps = dependenciasDePrueba({ ahora: AHORA });
  vi.mocked(dependenciasDeCobros).mockReturnValue(deps);
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", `${SITIO_DE_AXS}/alta`);
  vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "http://{slug}.localhost:3102");
  await payload.updateGlobal({
    slug: "parametros",
    data: { altas: { altaSolaAbierta: true, rubrosAbiertos: ["marcaPersonal", "perfumes"], diasDeLaVistaPrevia: 7, horasDeUnaVistaPreviaNoReabierta: 24, vistasPreviasAbiertasMaximas: 300 } } as never,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: DATOS_DE_AXS, horasDeUnLinkDePago: 72 } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  version = versionDeLasCondiciones((await parametrosDeAltas(await peticionDeSistema())).condiciones);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: "" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
});

async function pedirEstado(referencia: string, cabeceras: Record<string, string> = desdeUnaDireccionNueva()): Promise<Response> {
  return pedir("GET", `/api/altas/estado/${encodeURIComponent(referencia)}`, { cabeceras });
}

async function estado(alta: Pick<AltaDePrueba, "referencia">): Promise<{ estado: string; correoOculto: string | null }> {
  const respuesta = await pedirEstado(alta.referencia);
  expect(respuesta.status).toBe(200);
  return respuesta.json() as Promise<{ estado: string; correoOculto: string | null }>;
}

async function pagar(alta: AltaDePrueba, cuerpo: Record<string, unknown> = {}): Promise<void> {
  const respuesta = await pedir("POST", "/api/altas/actual/pagar", {
    json: { periodicidad: "mensual", medio: "automatico", correo: CORREO, aceptaLasCondiciones: true, versionDeLasCondiciones: version, ...cuerpo },
    cabeceras: { ...cabeceraDeLaClave(alta.clave), ...desdeUnaDireccionNueva() },
  });
  expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
}

/** El alta pasa a `pagada` en ese instante, con su entrada en el historial, como lo hará el oyente de los accesos (tarea 11). */
async function pasarAPagada(alta: AltaDePrueba, cuando: Date, accesos?: Record<string, unknown>): Promise<void> {
  const fila = await filaDelAlta(alta.altaId);
  const cambio = cambiarEstado({ estado: fila["estado"] as "vistaPrevia" }, "pagada", "Entró el pago.", "sistema", cuando);
  await escribirAlta(alta.altaId, {
    estado: cambio.estado,
    correo: CORREO,
    ...(accesos === undefined ? {} : { accesos }),
    historial: [...((fila["historial"] as unknown[] | undefined) ?? []), cambio.entradaDelHistorial],
  });
}

describe("Foco 6: la vuelta no dice más que su estado y el correo tapado", () => {
  it("la respuesta tiene solo `estado` y `correoOculto`, sin caché, para todos los estados de la vuelta", async () => {
    const alta = await altaNueva(deps, payload);
    const marca = (await filaDelAlta(alta.altaId))["marca"] as string;
    const textos: string[] = [];

    const respuesta = await pedirEstado(alta.referencia);
    textos.push(await respuesta.clone().text());
    expect(respuesta.headers.get("cache-control")).toBe("no-store");
    expect(Object.keys(await respuesta.json()).sort()).toEqual(["correoOculto", "estado"]);

    await pagar(alta);
    await pasarAPagada(alta, deps.reloj.ahora());
    textos.push(await (await pedirEstado(alta.referencia)).text());

    for (const texto of textos) {
      for (const secreto of [alta.clave, marca, String(alta.clientaId), alta.slug, CORREO, "ana.gomez"]) expect(texto).not.toContain(secreto);
    }
  });

  it("una referencia que no existe, de otra forma o de una consulta responde como una vencida", async () => {
    const consulta = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta", rubro: null, correo: CORREO });
    const respuestas = [
      await pedirEstado("a".repeat(24)),
      await pedirEstado("no-es-una-referencia"),
      await pedirEstado("A".repeat(24)),
      await pedirEstado(consulta.referencia),
    ];

    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(200);
      expect(await respuesta.json()).toEqual(VENCIDO);
    }
  });

  it("una vencida, una descartada y una que se está venciendo responden lo mismo que una que no existe", async () => {
    const vencida = await altaNueva(deps, payload);
    await escribirAlta(vencida.altaId, { estado: "vencida", correo: CORREO });
    const descartada = await altaNueva(deps, payload);
    await escribirAlta(descartada.altaId, { estado: "descartada", correo: CORREO });
    const venciendo = await altaNueva(deps, payload);
    await escribirAlta(venciendo.altaId, { venciendoDesde: deps.reloj.ahora().toISOString(), correo: CORREO });

    for (const alta of [vencida, descartada, venciendo]) expect(await estado(alta)).toEqual(VENCIDO);
  });

  it("nunca mira la sesión ni la clave: con una sesión de Axs o una cabecera de clave, igual", async () => {
    const alta = await altaNueva(deps, payload);
    const administrador = await crearAdministradorAxs();

    const conSesion = await pedir("GET", `/api/altas/estado/${alta.referencia}`, { como: administrador, cabeceras: { ...cabeceraDeLaClave(alta.clave), ...desdeUnaDireccionNueva() } });

    expect(conSesion.status).toBe(200);
    expect(await conSesion.json()).toEqual({ estado: "esperandoPago", correoOculto: null });
  });

  it("60 por minuto por dirección: el 61 responde 429", async () => {
    const alta = await altaNueva(deps, payload);
    const direccion = desdeUnaDireccionNueva();

    for (let pedido = 1; pedido <= 60; pedido++) expect((await pedirEstado(alta.referencia, direccion)).status, `pedido ${pedido}`).toBe(200);
    const excedido = await pedirEstado(alta.referencia, direccion);

    expect(excedido.status).toBe(429);
    expect(Number(excedido.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);
    // Otra dirección no se ve afectada.
    expect((await pedirEstado(alta.referencia)).status).toBe(200);
  });
});

describe("antes de pagar: lo que dice su pago", () => {
  it("una vista previa que nadie pagó todavía espera el pago", async () => {
    const alta = await altaNueva(deps, payload);
    expect(await estado(alta)).toEqual({ estado: "esperandoPago", correoOculto: null });
  });

  it("con el débito pedido espera el pago; la dirección de vuelta no lo da por pagado", async () => {
    const alta = await altaNueva(deps, payload);
    await pagar(alta);

    expect(await estado(alta)).toEqual({ estado: "esperandoPago", correoOculto: null });
  });

  it("con una transferencia, informada o no, espera la transferencia; rechazada, dice rechazado", async () => {
    const alta = await altaNueva(deps, payload);
    await pagar(alta, { medio: "transferencia" });
    expect(await estado(alta)).toEqual({ estado: "esperandoTransferencia", correoOculto: null });

    const informada = await pedir("POST", "/api/altas/actual/transferencia", {
      json: { datos: "Banco de Formosa" },
      cabeceras: { ...cabeceraDeLaClave(alta.clave), ...desdeUnaDireccionNueva() },
    });
    expect(informada.status).toBe(200);
    expect(await estado(alta)).toEqual({ estado: "esperandoTransferencia", correoOculto: null });

    const { docs } = await payload.find({ collection: "cobros", where: { clienta: { equals: alta.clientaId } }, depth: 0, overrideAccess: true });
    await rechazarTransferencia(await peticionDe(await crearAdministradorAxs()), docs[0]!.id, "No la encontramos.", deps);
    expect(await estado(alta)).toEqual({ estado: "rechazado", correoOculto: null });
  });

  it("el motivo del rechazo sale solo por el resumen de la clave: la ruta de la vuelta sigue diciendo `estado` y `correoOculto`", async () => {
    const alta = await altaNueva(deps, payload);
    const resumen = async (): Promise<Record<string, unknown>> => {
      const respuesta = await pedir("GET", "/api/altas/actual", { cabeceras: { ...cabeceraDeLaClave(alta.clave), ...desdeUnaDireccionNueva() } });
      expect(respuesta.status).toBe(200);
      return respuesta.json() as Promise<Record<string, unknown>>;
    };
    expect((await resumen())["motivoDelRechazo"]).toBeNull();
    await pagar(alta, { medio: "transferencia" });
    expect((await resumen())["motivoDelRechazo"]).toBeNull();
    const informada = await pedir("POST", "/api/altas/actual/transferencia", { json: { datos: "Banco de Formosa" }, cabeceras: { ...cabeceraDeLaClave(alta.clave), ...desdeUnaDireccionNueva() } });
    expect(informada.status).toBe(200);

    const { docs } = await payload.find({ collection: "cobros", where: { clienta: { equals: alta.clientaId } }, depth: 0, overrideAccess: true });
    await rechazarTransferencia(await peticionDe(await crearAdministradorAxs()), docs[0]!.id, " No encontramos esa transferencia. ", deps);

    expect((await resumen())["motivoDelRechazo"]).toBe("No encontramos esa transferencia.");
    const vuelta = await pedirEstado(alta.referencia);
    const texto = await vuelta.text();
    expect(Object.keys(JSON.parse(texto) as object).sort()).toEqual(["correoOculto", "estado"]);
    expect(texto).not.toContain("No encontramos");

    // «Probar de nuevo» con tarjeta: la suscripción rechazada se descarta y el motivo ya no es de este pago.
    await pagar(alta, { medio: "automatico" });
    expect((await resumen())["motivoDelRechazo"]).toBeNull();
  });

  it("una vista previa que pasó su plazo sin pago en camino ya venció", async () => {
    const alta = await altaNueva(deps, payload);
    deps.reloj.avanzar(25 * 60 * MS_DE_UN_MINUTO);

    expect(await estado(alta)).toEqual(VENCIDO);
  });
});

describe("pagado y los accesos (D59)", () => {
  it("el estado dice pagado cuando servicioDisponible es verdadero, con el correo tapado", async () => {
    const alta = await altaNueva(deps, payload);
    await escribirAlta(alta.altaId, { correo: CORREO, estado: "pagando" });
    expect(await estado(alta)).toEqual({ estado: "esperandoPago", correoOculto: null });

    await crearSuscripcion({ id: alta.clientaId }, { estado: "activa", medio: "automatico", pagadoHasta: new Date(deps.reloj.ahora().getTime() + 30 * 24 * 60 * MS_DE_UN_MINUTO).toISOString() });

    expect(await estado(alta)).toEqual({ estado: "pagado", correoOculto: "a***@gmail.com" });
  });

  it("accesosEnviados con el envío hecho", async () => {
    const alta = await altaNueva(deps, payload);
    await pasarAPagada(alta, deps.reloj.ahora(), { envio: "enviado", entregadosEn: deps.reloj.ahora().toISOString() });

    expect(await estado(alta)).toEqual({ estado: "accesosEnviados", correoOculto: "a***@gmail.com" });
  });

  it("accesosDemorados a los 11 minutos con fallido, correoEnUso o pendiente; antes, pagado", async () => {
    for (const envio of ["fallido", "correoEnUso", "pendiente"]) {
      const alta = await altaNueva(deps, payload);
      await pasarAPagada(alta, deps.reloj.ahora(), { envio });

      deps.reloj.avanzar(9 * MS_DE_UN_MINUTO);
      expect(await estado(alta), `${envio} a los 9 minutos`).toEqual({ estado: "pagado", correoOculto: "a***@gmail.com" });
      deps.reloj.avanzar(2 * MS_DE_UN_MINUTO);
      expect(await estado(alta), `${envio} a los 11 minutos`).toEqual({ estado: "accesosDemorados", correoOculto: "a***@gmail.com" });
      deps.reloj.fijarEn(AHORA);
    }
  });

  it("un envío hecho no se demora aunque pasen las horas; uno sin accesos escritos tampoco antes de los 10 minutos", async () => {
    const hecho = await altaNueva(deps, payload);
    await pasarAPagada(hecho, deps.reloj.ahora(), { envio: "enviado" });
    const sinEnvio = await altaNueva(deps, payload);
    await pasarAPagada(sinEnvio, deps.reloj.ahora());

    deps.reloj.avanzar(5 * MS_DE_UN_MINUTO);
    expect((await estado(sinEnvio)).estado).toBe("pagado");
    deps.reloj.avanzar(300 * MS_DE_UN_MINUTO);
    expect((await estado(hecho)).estado).toBe("accesosEnviados");
    expect((await estado(sinEnvio)).estado).toBe("accesosDemorados");
  });

  it("los siete estados que puede devolver son los del contrato", () => {
    expect([...ESTADOS_DE_LA_VUELTA_DEL_ALTA]).toHaveLength(7);
  });
});

describe("ocultarCorreo", () => {
  it("ocultarCorreo de ana.gomez@gmail.com da a***@gmail.com", () => {
    expect(ocultarCorreo("ana.gomez@gmail.com")).toBe("a***@gmail.com");
  });

  it("deja la primera letra entera aunque sea una con tilde o fuera del plano básico, y el dominio tal cual", () => {
    expect(ocultarCorreo("ñandú@ejemplo.com.ar")).toBe("ñ***@ejemplo.com.ar");
    expect(ocultarCorreo("𝒜na@ejemplo.invalid")).toBe("𝒜***@ejemplo.invalid");
  });

  it("con una sola letra antes del @ o con varios @ no revela más que la primera letra", () => {
    expect(ocultarCorreo("a@x.com")).toBe("a***@x.com");
    expect(ocultarCorreo("a@b@x.com")).toBe("a***@x.com");
  });

  it("lo que no es un correo no deja ver nada", () => {
    expect(ocultarCorreo("sin-arroba")).toBe("***");
    expect(ocultarCorreo("@solo-dominio.com")).toBe("***");
    expect(ocultarCorreo("")).toBe("***");
  });
});

describe("estadoDelAlta como servicio", () => {
  it("lee con la petición que llega y da el mismo estado que la ruta", async () => {
    const alta = await altaNueva(deps, payload);

    expect(await estadoDelAlta(await peticionDeSistema(), alta.referencia, deps.reloj.ahora())).toEqual({ estado: "esperandoPago", correoOculto: null });
    expect(await estadoDelAlta(await peticionDeSistema(), "x", deps.reloj.ahora())).toEqual(VENCIDO);
  });
});
