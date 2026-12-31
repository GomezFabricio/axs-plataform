import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { archivosDe } from "@axs/secciones/guardias";
import { PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

/**
 * Las páginas de la vista previa (la que explica que venció, y las de la vista al costado en la tarea 9b) no pasan por el layout
 * del sitio. Ese layout pide el contenido con `contenidoParaMostrar`, que mira el modo borrador y la cookie de la vista previa en
 * una pestaña (D108 del proyecto 3, DP14): colgadas de él, mostrarían un error del sitio sin publicar donde tiene que ir la
 * explicación. Tienen su propio layout raíz (un grupo de rutas), que no le pide nada al CMS. Copia a sabiendas del test de Sabrina.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const APP = join(RAIZ, "app");

const next = vi.hoisted(() => ({ draftMode: vi.fn(), cookies: vi.fn() }));
const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));

vi.mock("next/headers", () => ({ draftMode: next.draftMode, cookies: next.cookies }));
vi.mock("@axs/cms-client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));
// La hoja de estilos la procesa PostCSS (Tailwind) dentro de Next: acá no hace falta.
vi.mock("@/app/globals.css", () => ({}));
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

/** La dirección de una página de `app/`, con el slug de la ruta interna: sin los grupos de rutas, que no entran en la URL. */
function direccionDe(pagina: string): string {
  const partes = relative(APP, dirname(pagina)).split(sep).filter((parte) => parte !== "" && !/^\(.+\)$/.test(parte));
  return `/${partes.join("/")}`;
}

/** El archivo de la página que responde esa dirección interna. */
function paginaDe(direccion: string): string {
  const halladas = archivosDe(APP, [".tsx"]).filter((archivo) => archivo.endsWith(`${sep}page.tsx`) && direccionDe(archivo) === direccion);
  expect(halladas, `una sola página para ${direccion}`).toHaveLength(1);
  return halladas[0]!;
}

/** Los layouts que envuelven una página, del más cercano a la raíz de `app/`. */
function layoutsDe(pagina: string): string[] {
  const layouts: string[] = [];
  for (let carpeta = dirname(pagina); carpeta.startsWith(APP); carpeta = dirname(carpeta)) {
    const layout = join(carpeta, "layout.tsx");
    if (existsSync(layout)) layouts.push(layout);
    if (carpeta === APP) break;
  }
  return layouts;
}

/** Si el archivo le pide algo al CMS o mira el modo borrador o las cookies de la pestaña. */
function pideContenidoOMiraLaPestana(archivo: string): boolean {
  return /["'][^"']*lib\/contenido["']|["']@axs\/cms-client["']|["']next\/headers["']/.test(readFileSync(archivo, "utf8"));
}

const NO_DISPONIBLE = "/s/[slug]/vista-previa/no-disponible";

describe("de qué layout cuelga cada página", () => {
  it("la página de la vista previa vencida no pasa por un layout que pide contenido o mira la pestaña", () => {
    const layouts = layoutsDe(paginaDe(NO_DISPONIBLE));

    expect(layouts.length, "tiene su layout raíz").toBeGreaterThan(0);
    expect(layouts.filter(pideContenidoOMiraLaPestana).map((layout) => relative(RAIZ, layout))).toEqual([]);
  });

  it("el layout de la vista previa no importa lib/contenido, @axs/cms-client ni next/headers", () => {
    const [layout] = layoutsDe(paginaDe(NO_DISPONIBLE));

    expect(pideContenidoOMiraLaPestana(layout!)).toBe(false);
  });

  it("la página del sitio sí: su layout pide el contenido para mostrar (lo publicado, o el borrador de la pestaña)", () => {
    const layouts = layoutsDe(paginaDe("/s/[slug]"));

    expect(layouts.some((layout) => readFileSync(layout, "utf8").includes("sitioGenerico"))).toBe(true);
    expect(layouts.some((layout) => layout.includes("vista-previa"))).toBe(false);
  });
});

describe("el layout de la vista previa", () => {
  async function layoutDeLaVistaPrevia() {
    const [layout] = layoutsDe(paginaDe(NO_DISPONIBLE));
    const modulo = (await import(/* @vite-ignore */ layout!)) as { default: (props: { children: React.ReactNode }) => React.ReactElement };
    return modulo.default({ children: null });
  }

  it("no le pide nada al CMS ni mira el modo borrador ni las cookies", async () => {
    await layoutDeLaVistaPrevia();

    expect(next.draftMode).not.toHaveBeenCalled();
    expect(next.cookies).not.toHaveBeenCalled();
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("pone las fuentes de marca personal y la paleta lapacho en <html>", async () => {
    const arbol = await layoutDeLaVistaPrevia();
    const props = arbol.props as { lang: string; className: string; style: Record<string, string> };

    expect(arbol.type).toBe("html");
    expect(props.lang).toBe("es");
    expect(props.className).toBe("fuente-de-titulos fuente-de-texto");
    expect(props.style).toEqual(variablesDePaleta(PALETA_LAPACHO));
  });
});

describe("la página que explica que la vista previa venció", () => {
  async function pagina() {
    const modulo = (await import("@/app/(vista-previa)/s/[slug]/vista-previa/no-disponible/page")) as {
      default: () => React.ReactElement;
      metadata: { robots?: { index?: boolean; follow?: boolean } };
    };
    return modulo;
  }

  it("dice los dos textos de la aplicación", async () => {
    const html = renderToStaticMarkup((await pagina()).default());

    expect(html).toContain(TEXTOS_DE_LA_APLICACION.tituloDeLaVistaPrevia);
    expect(html).toContain(TEXTOS_DE_LA_APLICACION.explicacionDeLaVistaPrevia);
  });

  it("ningún buscador la guarda", async () => {
    expect((await pagina()).metadata.robots).toEqual({ index: false, follow: false });
  });
});
