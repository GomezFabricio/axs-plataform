import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ErrorCms } from "@axs/cms-client";
import { anclaDe } from "@axs/cms-client/claves";
import { contenidoDeCostanera, contenidoDeRocio, contenidoDeSabrina, PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS } from "@axs/cms-client/fixtures";
import { PALETA_AZAHAR, PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";
import { PALETA_SIN_VALORES, conLaPaletaSinValores } from "./soporte/paletaSinValores";
import { PALABRAS_DE_PERFUME, palabrasDePerfumeEn, textosDe } from "./soporte/palabrasDePerfume";

/**
 * Lo que la aplicación genérica sirve por cada slug (diseño, sección 10): el layout raíz del sitio pide lo publicado y solo
 * dibuja un sitio de un molde genérico; un sitio que el CMS no tiene, o uno a medida (Sabrina pedida como
 * `sabrina.<dominio>`), da el 404. `robots.txt` y `sitemap.xml` son del mismo slug. Se prueban los archivos de `app/` con
 * el cliente del CMS reemplazado.
 */

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));

vi.mock("@axs/cms-client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));
vi.mock("@/app/globals.css", () => ({}));
// Sin modo borrador: el sitio público pide lo publicado y no mira la cookie de la vista previa (la tarea 9 prueba el borrador).
vi.mock("next/headers", () => ({ draftMode: async () => ({ isEnabled: false }), cookies: async () => ({ get: () => undefined }) }));
vi.mock("next/font/google", () => ({
  Newsreader: () => ({ variable: "fuente-de-titulos" }),
  Schibsted_Grotesk: () => ({ variable: "fuente-de-texto" }),
  Bodoni_Moda: () => ({ variable: "fuente-de-titulos-de-perfumes" }),
  Jost: () => ({ variable: "fuente-de-texto-de-perfumes" }),
  Archivo: () => ({ variable: "fuente-de-titulos-de-comercios" }),
  Libre_Franklin: () => ({ variable: "fuente-de-texto-de-comercios" }),
}));

afterEach(() => {
  vi.clearAllMocks();
});

const ROCIO = { ...contenidoDeRocio, ajustes: { ...contenidoDeRocio.ajustes, urlDelSitio: "https://rocio-villalba.sitios.axs.test" } };

const parametros = (slug: string) => ({ params: Promise.resolve({ slug }) });

async function layout(slug: string): Promise<ReactElement> {
  const { default: Layout } = await import("@/app/(sitio)/s/[slug]/layout");
  return Layout({ ...parametros(slug), children: null });
}

async function pagina(slug: string): Promise<ReactElement> {
  const { default: Pagina } = await import("@/app/(sitio)/s/[slug]/page");
  return Pagina(parametros(slug));
}

/**
 * Sin sitio, el layout no lanza (desde un layout raíz Next dibujaría su 404 en inglés, D65): pone un <html> neutro, sin el
 * estilo ni la paleta de nadie, y los metadatos del 404.
 */
async function sinSitio(slug: string): Promise<boolean> {
  const { generateMetadata } = await import("@/app/(sitio)/s/[slug]/layout");
  const html = renderToStaticMarkup(await layout(slug));
  const metadatos = await generateMetadata(parametros(slug));
  return (
    html.startsWith('<html lang="es" class="fuente-de-titulos fuente-de-texto"') &&
    html.includes(`--fondo:${PALETA_LAPACHO.fondo}`) &&
    !html.includes("data-movimiento") &&
    metadatos.title === TEXTOS_DE_LA_APLICACION.noEncontrado
  );
}

/** Lo que lanza `notFound()` de Next: un error con este `digest`. */
async function esNoEncontrado(promesa: Promise<unknown>): Promise<boolean> {
  try {
    await promesa;
    return false;
  } catch (error) {
    return (error as { digest?: string }).digest === "NEXT_HTTP_ERROR_FALLBACK;404";
  }
}

describe("el layout del sitio", () => {
  it("pide lo publicado del slug y dibuja su paleta y su tipografía en <html>", async () => {
    cms.obtenerSitio.mockResolvedValue(ROCIO);

    const html = renderToStaticMarkup(await layout("rocio-villalba"));

    expect(cms.obtenerSitio).toHaveBeenCalledWith("rocio-villalba");
    expect(html).toMatch(/^<html lang="es" class="fuente-de-titulos fuente-de-texto"/);
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_LAPACHO))) expect(html).toContain(`${variable}:${valor}`);
    expect(html).toContain('data-movimiento="suave"');
  });

  it("con una paleta oscura <html> pide color-scheme dark; con una clara, no (P8 de la revisión final)", async () => {
    cms.obtenerSitio.mockResolvedValue({ ...ROCIO, ajustes: { ...ROCIO.ajustes, paleta: "noche" } });
    expect(renderToStaticMarkup(await layout("rocio-villalba"))).toMatch(/^<html [^>]*style="[^"]*color-scheme:dark/);

    cms.obtenerSitio.mockResolvedValue(ROCIO);
    expect(renderToStaticMarkup(await layout("rocio-villalba"))).not.toContain("color-scheme");
  });

  it("un sitio de perfumes lleva la tipografía y la paleta de su molde", async () => {
    cms.obtenerSitio.mockResolvedValue({ ...ROCIO, ajustes: { ...ROCIO.ajustes, molde: "perfumes", paleta: "azahar" } });

    const html = renderToStaticMarkup(await layout("perfumeria-acosta"));

    expect(html).toMatch(/^<html lang="es" class="fuente-de-titulos-de-perfumes fuente-de-texto-de-perfumes"/);
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_AZAHAR))) expect(html).toContain(`${variable}:${valor}`);
  });

  it("el sitio de comercios usa Archivo y Libre Franklin", async () => {
    cms.obtenerSitio.mockResolvedValue(contenidoDeCostanera);

    const html = renderToStaticMarkup(await layout("tienda-costanera"));

    // Las clases de `TIPOGRAFIAS.comercios`, que el mock de `next/font/google` nombra por su familia (DP7).
    expect(html).toMatch(/^<html lang="es" class="fuente-de-titulos-de-comercios fuente-de-texto-de-comercios"/);
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_LAPACHO))) expect(html).toContain(`${variable}:${valor}`);
  });

  it("un sitio que el CMS no tiene da 404, con el 404 de la aplicación", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(404, "No se pudo obtener el sitio"));

    expect(await esNoEncontrado(pagina("nadie"))).toBe(true);
    expect(await sinSitio("nadie")).toBe(true);
  });

  it("un sitio de un molde a medida da 404: no se dibuja con la biblioteca genérica", async () => {
    cms.obtenerSitio.mockResolvedValue(contenidoDeSabrina);

    expect(await esNoEncontrado(pagina("sabrina"))).toBe(true);
    expect(await sinSitio("sabrina")).toBe(true);
    expect(renderToStaticMarkup(await layout("sabrina"))).not.toContain(contenidoDeSabrina.ajustes.nombre);
  });

  it("el 404 de un slug dice que no encontramos el sitio", async () => {
    const { default: NoEncontrado } = await import("@/app/(sitio)/s/[slug]/not-found");

    expect(renderToStaticMarkup(NoEncontrado())).toContain(TEXTOS_DE_LA_APLICACION.noEncontrado);
  });

  it("otro error del CMS no se disfraza de 404", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(500, "No se pudo obtener el sitio"));

    await expect(layout("rocio-villalba")).rejects.toThrow("No se pudo obtener el sitio");
  });

  it("una paleta sin valores no se dibuja", async () => {
    // Una clave del catálogo sin valores: la de prueba (`soporte/paletaSinValores.ts`).
    cms.obtenerSitio.mockResolvedValue({ ...ROCIO, ajustes: { ...ROCIO.ajustes, paleta: PALETA_SIN_VALORES } });

    await conLaPaletaSinValores(async () => {
      await expect(layout("rocio-villalba")).rejects.toThrow(`La paleta ${PALETA_SIN_VALORES} todavía no tiene valores.`);
    });
  });
});

describe("la página del sitio", () => {
  it("dibuja las secciones, la cabecera y el pie de lo publicado", async () => {
    cms.obtenerSitio.mockResolvedValue(ROCIO);
    const html = renderToStaticMarkup(await pagina("rocio-villalba"));

    expect(html).toContain(ROCIO.ajustes.nombre);
    expect(html).toContain(ROCIO.ajustes.pie.descripcion);
    for (const seccion of ROCIO.secciones) expect(html).toContain(`id="${anclaDe(seccion.tipo)}"`);
  });
});

describe("el sitio de comercios de muestra", () => {
  it("el sitio de comercios de muestra no dice ninguna palabra de perfume", async () => {
    cms.obtenerSitio.mockResolvedValue(contenidoDeCostanera);

    const html = renderToStaticMarkup(await layout("tienda-costanera")) + renderToStaticMarkup(await pagina("tienda-costanera"));

    // Lo dibujado: sus seis secciones y los diez productos del catálogo, con el filtro de la categoría.
    for (const seccion of contenidoDeCostanera.secciones) expect(html).toContain(`id="${anclaDe(seccion.tipo)}"`);
    for (const producto of PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS) expect(html, producto.nombre).toContain(producto.nombre);
    expect(html).toContain('aria-label="Categoría"');
    expect(palabrasDePerfumeEn(html)).toEqual([]);
    // Y el contenido que lo arma, con sus valores y no sus claves (el contrato de un producto trae `imagenDelDecant`, nula).
    expect(textosDe(contenidoDeCostanera).filter((texto) => PALABRAS_DE_PERFUME.test(texto))).toEqual([]);
  });
});

describe("la consulta por WhatsApp del sitio de comercios de muestra", () => {
  it("la consulta por una opción sin nombre se lee entera, sin un hueco donde iría la opción", async () => {
    // El sombrero tiene una sola opción, sin nombre. Cada sección con consulta, dibujada como destacado con ese producto, la arma en el
    // servidor (el catálogo la arma al abrir la ficha, con el mismo mensaje).
    const catalogo = contenidoDeCostanera.secciones.find((seccion) => seccion.tipo === "catalogo");
    const destacados = contenidoDeCostanera.secciones.find((seccion) => seccion.tipo === "destacados");
    if (catalogo?.tipo !== "catalogo" || destacados?.tipo !== "destacados") throw new Error("Tienda Costanera no tiene catálogo ni destacados.");
    const sombrero = catalogo.productos.find((producto) => producto.nombre === "Sombrero de Paja")!;
    expect(sombrero.presentaciones.map(({ etiqueta }) => etiqueta)).toEqual([""]);
    const mensajes = contenidoDeCostanera.secciones.flatMap((seccion) => ("mensajeDeConsulta" in seccion ? [seccion.mensajeDeConsulta] : []));
    expect(mensajes.length).toBeGreaterThan(0);

    for (const mensajeDeConsulta of mensajes) {
      cms.obtenerSitio.mockResolvedValue({ ...contenidoDeCostanera, secciones: [{ ...destacados, productos: [sombrero], mensajeDeConsulta }] });
      const html = renderToStaticMarkup(await pagina("tienda-costanera"));
      const consultas = [...html.matchAll(/href="https:\/\/wa\.me\/\d+\?text=([^"]+)"/g)].map((encontrado) => decodeURIComponent(encontrado[1]!.replaceAll("&amp;", "&")));
      expect(consultas.length, mensajeDeConsulta).toBeGreaterThan(0);
      for (const consulta of consultas) {
        expect(consulta, mensajeDeConsulta).toMatch(/Sombrero de Paja[?.!]/);
        expect(consulta, mensajeDeConsulta).not.toMatch(/\(\s*\)|\s[?.,!]|\b(?:en|de|por|con)[?.!]/);
      }
    }
  });
});

describe("robots.txt y sitemap.xml del slug", () => {
  async function robots(slug: string): Promise<Response> {
    const { GET } = await import("@/app/(sitio)/s/[slug]/robots.txt/route");
    return GET(new Request("http://x/robots.txt"), parametros(slug));
  }

  async function sitemap(slug: string): Promise<Response> {
    const { GET } = await import("@/app/(sitio)/s/[slug]/sitemap.xml/route");
    return GET(new Request("http://x/sitemap.xml"), parametros(slug));
  }

  it("robots.txt deja pasar a todos y apunta al mapa del sitio", async () => {
    cms.obtenerSitio.mockResolvedValue(ROCIO);

    const respuesta = await robots("rocio-villalba");

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("content-type")).toMatch(/^text\/plain/);
    expect(await respuesta.text()).toBe("User-Agent: *\nAllow: /\n\nSitemap: https://rocio-villalba.sitios.axs.test/sitemap.xml\n");
    expect(cms.obtenerSitio).toHaveBeenCalledWith("rocio-villalba");
  });

  it("sin dirección del sitio, robots.txt no apunta a ningún mapa y el mapa no lista nada", async () => {
    cms.obtenerSitio.mockResolvedValue({ ...ROCIO, ajustes: { ...ROCIO.ajustes, urlDelSitio: null } });

    expect(await (await robots("rocio-villalba")).text()).toBe("User-Agent: *\nAllow: /\n");
    expect(await (await sitemap("rocio-villalba")).text()).not.toContain("<url>");
  });

  it("sitemap.xml lista la dirección del sitio", async () => {
    cms.obtenerSitio.mockResolvedValue(ROCIO);

    const respuesta = await sitemap("rocio-villalba");

    expect(respuesta.headers.get("content-type")).toMatch(/^application\/xml/);
    expect(await respuesta.text()).toContain("<url>\n<loc>https://rocio-villalba.sitios.axs.test</loc>");
  });

  it("de un sitio que no existe o es a medida, los dos dan 404", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(404, "No se pudo obtener el sitio"));
    expect((await robots("nadie")).status).toBe(404);
    expect((await sitemap("nadie")).status).toBe(404);

    cms.obtenerSitio.mockResolvedValue(contenidoDeSabrina);
    expect((await robots("sabrina")).status).toBe(404);
    expect((await sitemap("sabrina")).status).toBe(404);
  });
});
