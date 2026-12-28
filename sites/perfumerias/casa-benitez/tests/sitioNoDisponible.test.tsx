import { ErrorCms, SitioNoDisponible } from "@axs/cms-client";
import { contenidoDeCasaBenitez } from "@axs/cms-client/fixtures";
import { PALETA_NEUTRA, variablesDePaleta } from "@axs/secciones/paletas";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * El sitio de un cliente sin servicio (diseño de suscripciones y cobros, sección 18; G5 de su preflight): el CMS responde
 * `noDisponible` y `obtenerSitio` lanza `SitioNoDisponible`. El layout lo atrapa antes de pintar nada del sitio: dibuja la página
 * neutra con la paleta neutra, sin la cabecera ni el pie, y con `noindex`; `robots.txt` y el mapa del sitio responden como si el sitio
 * no tuviera dirección. Con el servicio disponible nada de esto cambia: lo miran los demás tests del sitio.
 */

const MENSAJE = "Este sitio no está disponible por ahora.";

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));
vi.mock("@axs/cms-client", async (importarOriginal) => ({ ...(await importarOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));
vi.mock("next/headers", () => ({ draftMode: async () => ({ isEnabled: false }), cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  Libre_Caslon_Display: () => ({ variable: "fuente-de-titulos" }),
  Hanken_Grotesk: () => ({ variable: "fuente-de-texto" }),
}));

beforeEach(() => {
  cms.obtenerSitio.mockReset();
  cms.obtenerSitio.mockRejectedValue(new SitioNoDisponible(MENSAJE));
});

async function htmlDelLayout(): Promise<string> {
  const { default: Layout } = await import("@/app/(sitio)/layout");
  return renderToStaticMarkup(await Layout({ children: <p>contenido de la página</p> }));
}

describe("con el CMS respondiendo noDisponible", () => {
  it("la página muestra el mensaje con la paleta neutra, no la cabecera ni el pie del sitio", async () => {
    const html = await htmlDelLayout();

    expect(html).toMatch(/^<html /);
    expect(html).toContain(MENSAJE);
    expect(html).toContain("<main");
    expect(html).not.toContain("<header");
    expect(html).not.toContain("<footer");
    expect(html).not.toContain(contenidoDeCasaBenitez.ajustes.nombre);
    expect(html).not.toContain("contenido de la página");
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_NEUTRA))) expect(html).toContain(`${variable}:${valor}`);
  });

  it("la página del sitio, sola, también dibuja el mensaje", async () => {
    const { default: Pagina } = await import("@/app/(sitio)/page");
    const html = renderToStaticMarkup(await Pagina());

    expect(html).toContain(MENSAJE);
    expect(html).not.toContain("<header");
  });

  it("los metadatos llevan noindex y el color de la barra es el fondo neutro", async () => {
    const { generateMetadata, generateViewport } = await import("@/app/(sitio)/layout");
    const metadatos = await generateMetadata();

    expect(metadatos.robots).toEqual({ index: false });
    expect(JSON.stringify(metadatos)).not.toContain(contenidoDeCasaBenitez.ajustes.nombre);
    expect((await generateViewport()).themeColor).toBe(PALETA_NEUTRA.fondo);
  });

  it("robots.txt responde como sin dirección: no indexar y ningún mapa", async () => {
    const { default: robots } = await import("@/app/robots");
    const reglas = await robots();

    expect(reglas.rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(reglas.sitemap).toBeUndefined();
  });

  it("el mapa del sitio sale vacío", async () => {
    const { default: sitemap } = await import("@/app/sitemap");

    expect(await sitemap()).toEqual([]);
  });

  it("cualquier otro error del CMS no se disfraza de página neutra", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(500, "No se pudo obtener el sitio"));
    const { default: Layout } = await import("@/app/(sitio)/layout");
    const { default: robots } = await import("@/app/robots");

    await expect(Layout({ children: null })).rejects.toBeInstanceOf(ErrorCms);
    await expect(robots()).rejects.toBeInstanceOf(ErrorCms);
  });
});
