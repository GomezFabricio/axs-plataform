import { renderToStaticMarkup } from "react-dom/server";
import {
  contenidoDeAcosta,
  contenidoDeCostanera,
  seccionesDeMuestra,
  seccionesDeMuestraDeComercios,
  seccionesDeMuestraDePerfumes,
  seccionesMaximas,
  seccionesMaximasDeComercios,
  seccionesMinimas,
  seccionesMinimasDeComercios,
  seccionesMinimasDePerfumes,
  seccionesSinFotosDeComercios,
} from "@axs/cms-client/fixtures";
import type { ClavePaleta } from "@axs/cms-client/claves";
import { MOLDES } from "@axs/cms-client/moldes";
import { PALETAS, PALETA_AZAHAR, PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";
import { PALETA_SIN_VALORES, conLaPaletaSinValores } from "./soporte/paletaSinValores";
import { palabrasDePerfumeEn } from "./soporte/palabrasDePerfume";

/**
 * El muestrario (plan, «Cómo se capturan los sitios genéricos»): una ruta de la aplicación que dibuja una sola sección con
 * los fixtures del molde, sin pedir nada al CMS, para las capturas de diseño. Solo existe con `MUESTRARIO=1` (el proxy
 * además lo deja solo en el host sin slug, `tests/proxy.test.ts`).
 */

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));

vi.mock("@axs/cms-client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  Newsreader: () => ({ variable: "fuente-de-titulos" }),
  Schibsted_Grotesk: () => ({ variable: "fuente-de-texto" }),
  Bodoni_Moda: () => ({ variable: "fuente-de-titulos-de-perfumes" }),
  Jost: () => ({ variable: "fuente-de-texto-de-perfumes" }),
  Archivo: () => ({ variable: "fuente-de-titulos-de-comercios" }),
  Libre_Franklin: () => ({ variable: "fuente-de-texto-de-comercios" }),
  Bricolage_Grotesque: () => ({ variable: "fuente-de-titulos-alternativa" }),
  Literata: () => ({ variable: "fuente-de-texto-alternativa" }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

type Parametros = Record<string, string | string[] | undefined>;

async function pagina(parametros: Parametros): Promise<string> {
  const { default: Pagina } = await import("@/app/(muestrario)/muestrario/page");
  return renderToStaticMarkup(await Pagina({ searchParams: Promise.resolve(parametros) }));
}

async function esNoEncontrado(promesa: Promise<unknown>): Promise<boolean> {
  try {
    await promesa;
    return false;
  } catch (error) {
    return (error as { digest?: string }).digest === "NEXT_HTTP_ERROR_FALLBACK;404";
  }
}

const FAQ = { tipo: "faq", variante: "acordeon", paleta: "lapacho", contenido: "muestra", estilo: "suave" };

describe("el muestrario", () => {
  it("sin MUESTRARIO el muestrario da 404", async () => {
    vi.stubEnv("MUESTRARIO", "");
    expect(await esNoEncontrado(pagina(FAQ))).toBe(true);

    vi.stubEnv("MUESTRARIO", "true");
    expect(await esNoEncontrado(pagina(FAQ))).toBe(true);

    // El 404 es el de la aplicación (`not-found.tsx`), no el de Next.
    const { default: NoEncontrado } = await import("@/app/(muestrario)/muestrario/not-found");
    expect(renderToStaticMarkup(NoEncontrado())).toContain(TEXTOS_DE_LA_APLICACION.noEncontrado);
  });

  it("con MUESTRARIO=1 dibuja la sección pedida con la paleta y el estilo, sin pedir nada al CMS", async () => {
    vi.stubEnv("MUESTRARIO", "1");

    const html = await pagina({ ...FAQ, estilo: "sin-animacion" });

    expect(html).toContain(seccionesDeMuestra.faq.items[0]!.pregunta);
    expect(html).not.toContain(seccionesDeMuestra.testimonios.titulo);
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_LAPACHO))) expect(html).toContain(`${variable}:${valor}`);
    expect(html).toContain('data-movimiento="sin-animacion"');
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("con una paleta oscura, :root pide color-scheme dark; con una clara, no (P8 de la revisión final)", async () => {
    vi.stubEnv("MUESTRARIO", "1");

    expect(await pagina({ ...FAQ, paleta: "noche" })).toMatch(/:root\{[^}]*;color-scheme:dark\}/);
    expect(await pagina(FAQ)).not.toContain("color-scheme");
  });

  it("cada contenido es su fixture: mínimo y máximo", async () => {
    vi.stubEnv("MUESTRARIO", "1");

    expect(await pagina({ ...FAQ, contenido: "minimo" })).toContain(seccionesMinimas.faq.items[0]!.pregunta);
    expect(await pagina({ ...FAQ, contenido: "maximo" })).toContain(seccionesMaximas.faq.titulo);
  });

  it("la variante pedida es la que se dibuja", async () => {
    vi.stubEnv("MUESTRARIO", "1");

    const acordeon = await pagina(FAQ);
    const abierta = await pagina({ ...FAQ, variante: "abierta" });

    expect(abierta).not.toBe(acordeon);
    expect(abierta).toContain(seccionesDeMuestra.faq.items[1]!.respuesta);
  });

  it("sin paleta, contenido ni estilo usa los primeros del molde y la muestra", async () => {
    vi.stubEnv("MUESTRARIO", "1");

    const html = await pagina({ tipo: "faq", variante: "acordeon" });

    expect(html).toContain(`--fondo:${PALETA_LAPACHO.fondo}`);
    expect(html).toContain('data-movimiento="suave"');
    expect(html).toContain(seccionesDeMuestra.faq.titulo);
  });

  it("con molde=perfumes dibuja la sección con los fixtures, la paleta, los ajustes y la tipografía del molde de perfumes", async () => {
    vi.stubEnv("MUESTRARIO", "1");

    const html = await pagina({ molde: "perfumes", tipo: "catalogo", variante: "grilla" });

    expect(html).toContain(seccionesDeMuestraDePerfumes.catalogo.titulo);
    expect(html).toContain(seccionesDeMuestraDePerfumes.catalogo.productos[0]!.nombre);
    // La primera paleta del molde de perfumes y la tipografía de perfumes en un contenedor de toda la página (H6, D43).
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_AZAHAR))) expect(html).toContain(`${variable}:${valor}`);
    expect(html).toMatch(/<div class="fuente-de-titulos-de-perfumes fuente-de-texto-de-perfumes"/);
    expect(html).not.toContain("fuente-de-titulos ");
    // Los ajustes son los de Acosta: el pie de la muestra de perfumes y no el de Rocío.
    expect(html).toContain(contenidoDeAcosta.ajustes.pie.nota);
    // Sus secciones de catálogo, con la voz de una perfumería y no «Soy Rocío».
    const presentacion = await pagina({ molde: "perfumes", tipo: "sobreMi", variante: "fotoAlCostado" });
    expect(presentacion).toContain(seccionesDeMuestraDePerfumes.sobreMi.titulo);
    expect(presentacion).not.toContain(seccionesDeMuestra.sobreMi.titulo);
    expect(await pagina({ molde: "perfumes", tipo: "catalogo", variante: "lista", contenido: "minimo" })).toContain(seccionesMinimasDePerfumes.catalogo.titulo);
    // El local, en sus dos variantes, con los textos de su fixture.
    for (const variante of ["fotoYDatos", "datos"]) {
      const local = await pagina({ molde: "perfumes", tipo: "local", variante });
      expect(local, variante).toContain(seccionesDeMuestraDePerfumes.local.direccion);
      expect(local, variante).toContain(seccionesDeMuestraDePerfumes.local.boton.texto);
    }
  });

  it("el muestrario de comercios dibuja cada tipo con cada paleta", async () => {
    vi.stubEnv("MUESTRARIO", "1");
    const molde = MOLDES.comercios;
    const contenidos = { muestra: seccionesDeMuestraDeComercios, minimo: seccionesMinimasDeComercios, maximo: seccionesMaximasDeComercios, sinFotos: seccionesSinFotosDeComercios };

    for (const [tipo, variantes] of Object.entries(molde.tipos)) {
      for (const variante of variantes) {
        for (const paleta of molde.paletas) {
          const caso = `${tipo} ${variante} ${paleta}`;
          const html = await pagina({ molde: "comercios", tipo, variante, paleta });
          for (const [variable, valor] of Object.entries(variablesDePaleta(PALETAS[paleta]!))) expect(html, caso).toContain(`${variable}:${valor}`);
          // La tipografía de comercios (DP7) y los ajustes de Tienda Costanera, no los de Rocío ni los de Acosta.
          expect(html, caso).toMatch(/<div class="fuente-de-titulos-de-comercios fuente-de-texto-de-comercios"/);
          expect(html, caso).toContain(contenidoDeCostanera.ajustes.pie.nota);
          expect(palabrasDePerfumeEn(html), caso).toEqual([]);
        }
        // Los cuatro contenidos de los fixtures, con la primera paleta: cada uno dibuja la sección de su fixture.
        for (const [contenido, secciones] of Object.entries(contenidos)) {
          const caso = `${tipo} ${variante} ${contenido}`;
          expect(secciones[tipo as keyof typeof secciones], caso).toBeDefined();
          const html = await pagina({ molde: "comercios", tipo, variante, contenido });
          expect(html, caso).toContain(`--fondo:${PALETA_LAPACHO.fondo}`);
          expect(palabrasDePerfumeEn(html), caso).toEqual([]);
        }
      }
    }
    // El catálogo es el de la tienda, con sus productos.
    const catalogo = await pagina({ molde: "comercios", tipo: "catalogo", variante: "grilla" });
    expect(catalogo).toContain(seccionesDeMuestraDeComercios.catalogo.titulo);
    for (const producto of seccionesDeMuestraDeComercios.catalogo.productos) expect(catalogo, producto.nombre).toContain(producto.nombre);
  });

  it("sin molde es el de marca personal, con su tipografía", async () => {
    vi.stubEnv("MUESTRARIO", "1");

    const html = await pagina(FAQ);

    expect(html).toMatch(/<div class="fuente-de-titulos fuente-de-texto"/);
    expect(await pagina({ ...FAQ, molde: "marcaPersonal" })).toBe(html);
  });

  it("una paleta del molde sin valores da 404", async () => {
    vi.stubEnv("MUESTRARIO", "1");
    // Toda paleta de un molde tiene valores (un test del paquete lo exige): para probar este camino, un molde de prueba que
    // lista la paleta de prueba sin valores (`soporte/paletaSinValores.ts`).
    const molde = MOLDES.marcaPersonal as { paletas: readonly ClavePaleta[] };
    const original = molde.paletas;
    molde.paletas = [...original, PALETA_SIN_VALORES];
    try {
      await conLaPaletaSinValores(async () => {
        expect(await esNoEncontrado(pagina({ ...FAQ, paleta: PALETA_SIN_VALORES }))).toBe(true);
      });
    } finally {
      molde.paletas = original;
    }
  });

  it("con tipografia=alternativa dibuja la pareja alternativa del molde, para compararla; sin el parámetro, la del molde", async () => {
    vi.stubEnv("MUESTRARIO", "1");

    const delMolde = await pagina(FAQ);
    const alternativa = await pagina({ ...FAQ, tipografia: "alternativa" });

    expect(delMolde).toMatch(/<div class="fuente-de-titulos fuente-de-texto"/);
    expect(alternativa).toMatch(/<div class="fuente-de-titulos-alternativa fuente-de-texto-alternativa"/);
    expect(alternativa).not.toContain("fuente-de-titulos fuente-de-texto");
    expect(alternativa).toContain(seccionesDeMuestra.faq.items[0]!.pregunta);
  });

  it.each([
    ["un molde inexistente", { ...FAQ, molde: "otro" }],
    ["un molde a medida", { ...FAQ, molde: "sabrina" }],
    ["un molde repetido", { ...FAQ, molde: ["perfumes", "perfumes"] }],
    ["un tipo que el molde de perfumes no ofrece", { ...FAQ, molde: "perfumes", tipo: "propuestas", variante: "destacadaYLista" }],
    ["una paleta de otro molde", { ...FAQ, molde: "perfumes", paleta: "lapacho" }],
    ["una tipografía que no existe", { ...FAQ, tipografia: "otra" }],
    ["una tipografía repetida", { ...FAQ, tipografia: ["alternativa", "alternativa"] }],
    ["la tipografía alternativa de un molde que no la tiene", { ...FAQ, molde: "perfumes", tipo: "catalogo", variante: "grilla", paleta: "azahar", tipografia: "alternativa" }],
  ])("%s da 404", async (_caso, parametros) => {
    vi.stubEnv("MUESTRARIO", "1");

    expect(await esNoEncontrado(pagina(parametros))).toBe(true);
  });

  it.each([
    ["un tipo que el molde no ofrece (el catálogo de productos es de perfumes)", { ...FAQ, tipo: "catalogo", variante: "grilla" }],
    ["un tipo que no existe", { ...FAQ, tipo: "toString" }],
    ["sin tipo", { ...FAQ, tipo: undefined }],
    ["una variante de otro tipo", { ...FAQ, variante: "franja" }],
    ["una paleta que el molde no ofrece", { ...FAQ, paleta: "sabrinaRosa" }],
    ["un contenido que no existe", { ...FAQ, contenido: "otro" }],
    ["un estilo que no existe", { ...FAQ, estilo: "rapido" }],
    ["un parámetro repetido", { ...FAQ, tipo: ["faq", "faq"] }],
  ])("%s da 404", async (_caso, parametros) => {
    vi.stubEnv("MUESTRARIO", "1");

    expect(await esNoEncontrado(pagina(parametros))).toBe(true);
  });
});
