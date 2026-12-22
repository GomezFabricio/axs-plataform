import { ErrorCms } from "@axs/cms-client";
import { contenidoDeRocio } from "@axs/cms-client/fixtures";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Un subdominio sin sitio publicado (S2 de la revisión final): Next solo guarda las respuestas 200, así que cada pedido a un slug
 * que el CMS no tiene, también `robots.txt`, era un pedido al CMS, y los bots gastaban el cupo de 60 por minuto que comparte toda la
 * aplicación (D45). La aplicación recuerda unos 60 segundos que el slug no tiene sitio, con un tope de slugs recordados.
 */

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));
vi.mock("@axs/cms-client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));
const borrador = vi.hoisted(() => ({ encendido: false }));
vi.mock("next/headers", () => ({ draftMode: async () => ({ isEnabled: borrador.encendido }), cookies: async () => ({ get: () => ({ value: "token" }) }) }));

const NO_ESTA = new ErrorCms(404, "No se pudo obtener el sitio");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-21T12:00:00Z"));
  borrador.encendido = false;
  cms.obtenerSitio.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

async function contenido() {
  return import("@/lib/contenido");
}

describe("un slug sin sitio publicado", () => {
  it("se recuerda 60 segundos: el segundo pedido, también el de robots.txt, no llega al CMS; pasado ese tiempo, vuelve a preguntar", async () => {
    const { sitioGenerico, sitioGenericoPublicado } = await contenido();
    cms.obtenerSitio.mockRejectedValue(NO_ESTA);

    expect(await sitioGenerico("nadie-uno")).toBeNull();
    expect(await sitioGenerico("nadie-uno")).toBeNull();
    expect(await sitioGenericoPublicado("nadie-uno")).toBeNull();
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(59_000);
    expect(await sitioGenerico("nadie-uno")).toBeNull();
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(2_000);
    cms.obtenerSitio.mockResolvedValue(contenidoDeRocio);
    expect(await sitioGenerico("nadie-uno")).toEqual(contenidoDeRocio);
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(2);
  });

  it("solo se recuerda el 404: otro error del CMS no, y un sitio que existe tampoco", async () => {
    const { sitioGenerico } = await contenido();
    cms.obtenerSitio.mockRejectedValueOnce(new ErrorCms(429, "Demasiados pedidos"));
    await expect(sitioGenerico("nadie-dos")).rejects.toMatchObject({ estado: 429 });
    cms.obtenerSitio.mockResolvedValue(contenidoDeRocio);
    expect(await sitioGenerico("nadie-dos")).toEqual(contenidoDeRocio);
    expect(await sitioGenerico("nadie-dos")).toEqual(contenidoDeRocio);
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(3);
  });

  it("la vista previa no mira lo recordado: un borrador todavía sin publicar se ve con su token", async () => {
    const { sitioGenerico } = await contenido();
    cms.obtenerSitio.mockRejectedValueOnce(NO_ESTA);
    expect(await sitioGenerico("nadie-tres")).toBeNull();

    borrador.encendido = true;
    cms.obtenerSitio.mockResolvedValue(contenidoDeRocio);
    expect(await sitioGenerico("nadie-tres")).toEqual(contenidoDeRocio);
    expect(cms.obtenerSitio).toHaveBeenLastCalledWith("nadie-tres", { tokenDeVistaPrevia: "token" });
  });

  it("los slugs recordados tienen tope: con más de 1000, el más viejo se olvida y se vuelve a preguntar", async () => {
    const { sitioGenerico, TOPE_DE_SLUGS_SIN_SITIO } = await contenido();
    expect(TOPE_DE_SLUGS_SIN_SITIO).toBe(1000);
    cms.obtenerSitio.mockRejectedValue(NO_ESTA);

    for (let n = 0; n <= TOPE_DE_SLUGS_SIN_SITIO; n++) await sitioGenerico(`bot-${n}`);
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(TOPE_DE_SLUGS_SIN_SITIO + 1);

    await sitioGenerico(`bot-${TOPE_DE_SLUGS_SIN_SITIO}`);
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(TOPE_DE_SLUGS_SIN_SITIO + 1);
    await sitioGenerico("bot-0");
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(TOPE_DE_SLUGS_SIN_SITIO + 2);
  });
});

describe("una lectura por pedido", () => {
  it("sitioGenerico y contenidoParaMostrar van con cache de React: el layout, los metadatos y la página leen el contrato una vez (S6)", async () => {
    // `cache` solo guarda dentro de un pedido de React en el servidor; fuera de él (estos tests) llama siempre. Por eso se mira el código.
    const { readFileSync } = await import("node:fs");
    const codigo = readFileSync(new URL("../lib/contenido.ts", import.meta.url), "utf8");

    expect(codigo).toMatch(/import \{ cache \} from "react";/);
    expect(codigo).toMatch(/export const contenidoParaMostrar = cache\(/);
    expect(codigo).toMatch(/export const sitioGenerico = cache\(/);
  });
});
