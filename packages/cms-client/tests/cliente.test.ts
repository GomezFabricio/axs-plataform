import { afterEach, describe, expect, it, vi } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ErrorCms, obtenerSitio } from "../src";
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
