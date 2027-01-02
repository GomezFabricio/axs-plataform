import { afterEach, describe, expect, it, vi } from "vitest";
import * as barril from "../src";
import { baseUrlDe } from "../src/cliente";
import { CABECERA_DE_VISTA_PREVIA, ErrorCms, RespuestaDeContenidoSchema, SitioNoDisponible, TOPE_DEL_CUERPO_EN_VIVO, armarVistaEnVivo, obtenerSitio } from "../src";
import { contenidoDeSabrina } from "../src/fixtures/contenidoDeSabrina";

const BASE = "http://cms.prueba";

function respuesta(cuerpo: unknown, estado = 200): Response {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { "content-type": "application/json" } });
}

function simularFetch(res: Response) {
  const simulado = vi.fn(async (_url: string, _opciones?: RequestInit) => res);
  vi.stubGlobal("fetch", simulado);
  return simulado;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("obtenerSitio", () => {
  it("pide el contenido del sitio por su slug", async () => {
    const simulado = simularFetch(respuesta(contenidoDeSabrina));
    await obtenerSitio("sabrina", { baseUrl: BASE });
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/sitios/sabrina/contenido`);
  });

  it("codifica el slug en la dirección", async () => {
    const simulado = simularFetch(respuesta(contenidoDeSabrina));
    await obtenerSitio("a b/c", { baseUrl: BASE });
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/sitios/a%20b%2Fc/contenido`);
  });

  it("sin token pide con revalidate 60", async () => {
    const simulado = simularFetch(respuesta(contenidoDeSabrina));
    await obtenerSitio("sabrina", { baseUrl: BASE });
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(opciones["next"]).toEqual({ revalidate: 60 });
    expect(opciones["cache"]).toBeUndefined();
    expect(opciones["headers"]).toBeUndefined();
  });

  it("con token manda la cabecera y no usa caché", async () => {
    const simulado = simularFetch(respuesta(contenidoDeSabrina));
    await obtenerSitio("sabrina", { baseUrl: BASE, tokenDeVistaPrevia: "abc.def" });
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(CABECERA_DE_VISTA_PREVIA).toBe("X-Vista-Previa");
    expect(opciones["headers"]).toEqual({ "X-Vista-Previa": "abc.def" });
    expect(opciones["cache"]).toBe("no-store");
    expect(opciones["next"]).toBeUndefined();
  });

  it("una respuesta que no es ok lanza ErrorCms con su estado", async () => {
    simularFetch(respuesta({ error: "Sitio no encontrado" }, 404));
    const error = await obtenerSitio("sabrina", { baseUrl: BASE }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorCms);
    expect((error as ErrorCms).estado).toBe(404);
    expect((error as ErrorCms).message).toBe("No se pudo obtener el sitio");
  });

  it("valida la respuesta contra el contrato", async () => {
    const roto = structuredClone(contenidoDeSabrina) as unknown as { secciones: Array<Record<string, unknown>> };
    roto.secciones[0]!["variante"] = "carrusel";
    simularFetch(respuesta(roto));
    await expect(obtenerSitio("sabrina", { baseUrl: BASE })).rejects.toThrow();
  });

  it("devuelve el contenido validado", async () => {
    simularFetch(respuesta(contenidoDeSabrina));
    await expect(obtenerSitio("sabrina", { baseUrl: BASE })).resolves.toEqual(contenidoDeSabrina);
  });
});

describe("obtenerSitio de un sitio sin servicio (sección 18 del diseño de cobros)", () => {
  const MENSAJE = "Este sitio no está disponible por ahora.";

  it("ante { estado: noDisponible, mensaje } lanza SitioNoDisponible con el mensaje, que es un ErrorCms", async () => {
    simularFetch(respuesta({ estado: "noDisponible", mensaje: MENSAJE }));
    const error = await obtenerSitio("sabrina", { baseUrl: BASE }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(SitioNoDisponible);
    expect(error).toBeInstanceOf(ErrorCms);
    expect((error as SitioNoDisponible).mensaje).toBe(MENSAJE);
    expect((error as SitioNoDisponible).name).toBe("SitioNoDisponible");
  });

  it("su estado es el 200 con que llegó: ninguna rama que mira un 401 o un 404 lo toma por otra cosa", async () => {
    simularFetch(respuesta({ estado: "noDisponible", mensaje: MENSAJE }));
    const error = (await obtenerSitio("sabrina", { baseUrl: BASE }).catch((e: unknown) => e)) as ErrorCms;

    expect(error.estado).toBe(200);
  });

  it("ante un 503 lanza ErrorCms, no SitioNoDisponible", async () => {
    simularFetch(respuesta({ estado: "noDisponible", mensaje: MENSAJE }, 503));
    const error = await obtenerSitio("sabrina", { baseUrl: BASE }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ErrorCms);
    expect(error).not.toBeInstanceOf(SitioNoDisponible);
    expect((error as ErrorCms).estado).toBe(503);
  });

  it("un cuerpo que dice noDisponible no se dibuja como contenido aunque traiga los campos del contenido", async () => {
    simularFetch(respuesta({ ...contenidoDeSabrina, estado: "noDisponible", mensaje: MENSAJE }));

    await expect(obtenerSitio("sabrina", { baseUrl: BASE })).rejects.toBeInstanceOf(SitioNoDisponible);
  });

  it("un noDisponible sin mensaje no cumple el contrato y no es SitioNoDisponible", async () => {
    simularFetch(respuesta({ estado: "noDisponible" }));
    const error = await obtenerSitio("sabrina", { baseUrl: BASE }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(SitioNoDisponible);
  });

  it("el esquema de la respuesta acepta el contenido de siempre y el sitio no disponible", () => {
    expect(RespuestaDeContenidoSchema.parse(contenidoDeSabrina)).toEqual(contenidoDeSabrina);
    expect(RespuestaDeContenidoSchema.parse({ estado: "noDisponible", mensaje: MENSAJE })).toEqual({ estado: "noDisponible", mensaje: MENSAJE });
  });

  it("SitioNoDisponible sale por la entrada principal", () => {
    expect(typeof barril.SitioNoDisponible).toBe("function");
    expect(barril.SitioNoDisponible).toBe(SitioNoDisponible);
  });
});

describe("armarVistaEnVivo", () => {
  const OPCIONES = { baseUrl: BASE, tokenDeVistaPrevia: "abc.def" };
  const DATOS = { nombre: "Lo que se está escribiendo" };

  it("manda los datos sin guardar con la cabecera del token, por POST y sin caché", async () => {
    const simulado = simularFetch(respuesta(contenidoDeSabrina));

    await armarVistaEnVivo("sabrina", DATOS, OPCIONES);

    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/sitios/sabrina/vista-previa`);
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(opciones["method"]).toBe("POST");
    expect(opciones["cache"]).toBe("no-store");
    expect(opciones["next"]).toBeUndefined();
    expect(opciones["headers"]).toEqual({ "X-Vista-Previa": "abc.def", "Content-Type": "application/json" });
    expect(JSON.parse(opciones["body"] as string)).toEqual({ datos: DATOS });
  });

  it("codifica el slug en la dirección", async () => {
    const simulado = simularFetch(respuesta(contenidoDeSabrina));
    await armarVistaEnVivo("a b/c", DATOS, OPCIONES);
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/sitios/a%20b%2Fc/vista-previa`);
  });

  it("devuelve el contenido validado contra el contrato", async () => {
    simularFetch(respuesta(contenidoDeSabrina));
    await expect(armarVistaEnVivo("sabrina", DATOS, OPCIONES)).resolves.toEqual(contenidoDeSabrina);
  });

  it("un 401 da null: el token venció o la persona ya no puede", async () => {
    simularFetch(respuesta({ error: "Vista previa no válida" }, 401));
    await expect(armarVistaEnVivo("sabrina", DATOS, OPCIONES)).resolves.toBeNull();
  });

  it("cualquier otro error lanza ErrorCms con su estado", async () => {
    for (const estado of [400, 413, 429, 500]) {
      simularFetch(respuesta({ error: "algo" }, estado));
      const error = await armarVistaEnVivo("sabrina", DATOS, OPCIONES).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ErrorCms);
      expect((error as ErrorCms).estado).toBe(estado);
      expect((error as ErrorCms).message).toBe("No se pudo armar la vista previa");
    }
  });

  it("un 429 lleva cuántos segundos pide esperar el CMS (Retry-After); sin la cabecera o con una que no sirve, nada", async () => {
    const con = (cabeceras: Record<string, string>) => new Response("{}", { status: 429, headers: cabeceras });

    simularFetch(con({ "Retry-After": "7" }));
    expect(((await armarVistaEnVivo("sabrina", DATOS, OPCIONES).catch((e: unknown) => e)) as ErrorCms).reintentarEnSegundos).toBe(7);
    for (const valor of [null, "mañana", "-3", "0"]) {
      simularFetch(con(valor === null ? {} : { "Retry-After": valor }));
      expect(((await armarVistaEnVivo("sabrina", DATOS, OPCIONES).catch((e: unknown) => e)) as ErrorCms).reintentarEnSegundos, String(valor)).toBeUndefined();
    }
  });

  it("valida la respuesta contra el contrato", async () => {
    const roto = structuredClone(contenidoDeSabrina) as unknown as { secciones: Array<Record<string, unknown>> };
    roto.secciones[0]!["variante"] = "carrusel";
    simularFetch(respuesta(roto));
    await expect(armarVistaEnVivo("sabrina", DATOS, OPCIONES)).rejects.toThrow();
  });

  it("el tope del cuerpo es el mismo para el CMS y para quien lo reenvía: 512 KB", () => {
    expect(TOPE_DEL_CUERPO_EN_VIVO).toBe(512 * 1024);
  });
});

describe("baseUrlDe", () => {
  it("lleva la dirección de las opciones, para las funciones del contrato de cobros que llaman al CMS", () => {
    expect(baseUrlDe({ baseUrl: BASE })).toBe(BASE);
  });

  it("no sale por la entrada principal: es de las funciones del paquete, no de los sitios", () => {
    expect("baseUrlDe" in barril).toBe(false);
  });
});
