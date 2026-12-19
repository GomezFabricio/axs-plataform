import { renderToStaticMarkup } from "react-dom/server";
import { seccionesDeMuestra, seccionesMaximas, seccionesMinimas } from "@axs/cms-client/fixtures";
import { PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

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

  it.each([
    ["un tipo que el molde no ofrece todavía", { ...FAQ, tipo: "enlaces", variante: "lista" }],
    ["un tipo que no existe", { ...FAQ, tipo: "toString" }],
    ["sin tipo", { ...FAQ, tipo: undefined }],
    ["una variante de otro tipo", { ...FAQ, variante: "franja" }],
    ["una paleta que el molde no ofrece", { ...FAQ, paleta: "sabrinaRosa" }],
    ["una paleta sin valores", { ...FAQ, paleta: "banado" }],
    ["un contenido que no existe", { ...FAQ, contenido: "otro" }],
    ["un estilo que no existe", { ...FAQ, estilo: "rapido" }],
    ["un parámetro repetido", { ...FAQ, tipo: ["faq", "faq"] }],
  ])("%s da 404", async (_caso, parametros) => {
    vi.stubEnv("MUESTRARIO", "1");

    expect(await esNoEncontrado(pagina(parametros))).toBe(true);
  });
});
