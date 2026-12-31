import { renderToStaticMarkup } from "react-dom/server";
import { ErrorCms, SitioNoDisponible } from "@axs/cms-client";
import { contenidoDeRocio } from "@axs/cms-client/fixtures";
import { PALETA_NEUTRA, variablesDePaleta } from "@axs/secciones/paletas";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Un sitio genérico de un cliente sin servicio (diseño de suscripciones y cobros, sección 18; G5 de su preflight y el aplazamiento (a)
 * de su registro): el CMS responde `noDisponible` y `obtenerSitio` lanza `SitioNoDisponible`. El layout del slug lo atrapa antes de
 * pintar nada del sitio y dibuja la página neutra con la paleta neutra, sin la cabecera ni el pie, y con `noindex`; `robots.txt` y
 * `sitemap.xml` del slug responden como si el sitio no tuviera dirección. Con el servicio disponible nada cambia (`sitio.test.tsx`).
 */

const MENSAJE = "Este sitio no está disponible por ahora.";

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));
vi.mock("@axs/cms-client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/headers", () => ({ draftMode: async () => ({ isEnabled: false }), cookies: async () => ({ get: () => undefined }) }));
vi.mock("next/font/google", () => ({
  Newsreader: () => ({ variable: "fuente-de-titulos" }),
  Schibsted_Grotesk: () => ({ variable: "fuente-de-texto" }),
  Bodoni_Moda: () => ({ variable: "fuente-de-titulos-de-perfumes" }),
  Jost: () => ({ variable: "fuente-de-texto-de-perfumes" }),
  Archivo: () => ({ variable: "fuente-de-titulos-de-comercios" }),
  Libre_Franklin: () => ({ variable: "fuente-de-texto-de-comercios" }),
}));

/** Cada test con un slug propio: `sitioGenerico` y los slugs sin sitio se recuerdan entre llamadas. */
let contador = 0;
function slugNuevo(): string {
  contador += 1;
  return `rocio-villalba-${contador}`;
}

const parametros = (slug: string) => ({ params: Promise.resolve({ slug }) });

beforeEach(() => {
  cms.obtenerSitio.mockReset();
  cms.obtenerSitio.mockRejectedValue(new SitioNoDisponible(MENSAJE));
});

describe("con el CMS respondiendo noDisponible", () => {
  it("la página muestra el mensaje con la paleta neutra, no la cabecera ni el pie del sitio", async () => {
    const { default: Layout } = await import("@/app/(sitio)/s/[slug]/layout");
    const html = renderToStaticMarkup(await Layout({ ...parametros(slugNuevo()), children: <p>contenido de la página</p> }));

    expect(html).toMatch(/^<html /);
    expect(html).toContain(MENSAJE);
    expect(html).toContain("<main");
    expect(html).not.toContain("<header");
    expect(html).not.toContain("<footer");
    expect(html).not.toContain(contenidoDeRocio.ajustes.nombre);
    expect(html).not.toContain("contenido de la página");
    expect(html).not.toContain("data-movimiento");
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_NEUTRA))) expect(html).toContain(`${variable}:${valor}`);
  });

  it("la página del slug, sola, también dibuja el mensaje y no responde 404", async () => {
    const { default: Pagina } = await import("@/app/(sitio)/s/[slug]/page");
    const html = renderToStaticMarkup(await Pagina(parametros(slugNuevo())));

    expect(html).toContain(MENSAJE);
    expect(html).not.toContain("<header");
  });

  it("los metadatos llevan noindex y el color de la barra es el fondo neutro", async () => {
    const { generateMetadata, generateViewport } = await import("@/app/(sitio)/s/[slug]/layout");
    const slug = slugNuevo();
    const metadatos = await generateMetadata(parametros(slug));

    expect(metadatos.robots).toEqual({ index: false });
    expect(JSON.stringify(metadatos)).not.toContain(contenidoDeRocio.ajustes.nombre);
    expect((await generateViewport(parametros(slug))).themeColor).toBe(PALETA_NEUTRA.fondo);
  });

  it("robots.txt del slug responde como sin dirección: no indexar y ningún mapa", async () => {
    const { GET } = await import("@/app/(sitio)/s/[slug]/robots.txt/route");
    const respuesta = await GET(new Request("http://x/robots.txt"), parametros(slugNuevo()));

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("content-type")).toMatch(/^text\/plain/);
    expect(await respuesta.text()).toBe("User-Agent: *\nDisallow: /\n");
  });

  it("sitemap.xml del slug sale vacío", async () => {
    const { GET } = await import("@/app/(sitio)/s/[slug]/sitemap.xml/route");
    const respuesta = await GET(new Request("http://x/sitemap.xml"), parametros(slugNuevo()));

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("content-type")).toMatch(/^application\/xml/);
    expect(await respuesta.text()).toBe('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n');
  });

  it("cualquier otro error del CMS no se disfraza de página neutra", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(500, "No se pudo obtener el sitio"));
    const { default: Layout } = await import("@/app/(sitio)/s/[slug]/layout");
    const { GET } = await import("@/app/(sitio)/s/[slug]/robots.txt/route");

    await expect(Layout({ ...parametros(slugNuevo()), children: null })).rejects.toBeInstanceOf(ErrorCms);
    await expect(GET(new Request("http://x/robots.txt"), parametros(slugNuevo()))).rejects.toBeInstanceOf(ErrorCms);
  });
});
