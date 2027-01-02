import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { archivosDe } from "@axs/secciones/guardias";
import { PALETA_DECANTS_BOTELLA, variablesDePaleta } from "@axs/secciones/paletas";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Copiado de `sites/perfumerias/casa-benitez/tests/layoutDeLaVistaPrevia.test.tsx` (D18, D36), con las fuentes y la paleta del sitio de decants.
 *
 * Las páginas de la vista previa (la vista al costado del editor y la que explica que la vista previa venció) no pasan por
 * el layout del sitio público. Ese layout pide el contenido con `contenidoParaMostrar`, que mira el modo borrador y la
 * cookie de la vista previa en una pestaña, y sin modo borrador pide lo publicado. Colgadas de él, la vista al costado
 * mostraba «venció» cuando el marco recibía la cookie del modo borrador pero no la del token (una es `SameSite=None`, la
 * otra `Lax`), y el error de Next con un sitio sin publicar. Tienen su propio layout raíz (un grupo de rutas), que no le
 * pide nada al CMS.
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
  DM_Serif_Display: () => ({ variable: "fuente-de-titulos" }),
  Hanken_Grotesk: () => ({ variable: "fuente-de-texto" }),
}));

afterEach(() => {
  vi.clearAllMocks();
});

/** La dirección de una página de `app/`: sin los grupos de rutas (`(nombre)`), que no entran en la URL. */
function direccionDe(pagina: string): string {
  const partes = relative(APP, dirname(pagina)).split(sep).filter((parte) => parte !== "" && !/^\(.+\)$/.test(parte));
  return `/${partes.join("/")}`;
}

/** El archivo de la página que responde esa dirección. */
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

describe("de qué layout cuelga cada página", () => {
  it("la vista al costado y la página de la vista previa vencida no pasan por un layout que pide contenido o mira la pestaña", () => {
    for (const direccion of ["/vista-previa/en-vivo", "/vista-previa/no-disponible"]) {
      const layouts = layoutsDe(paginaDe(direccion));

      expect(layouts.length, `${direccion} tiene su layout raíz`).toBeGreaterThan(0);
      expect(layouts.filter(pideContenidoOMiraLaPestana).map((layout) => relative(RAIZ, layout))).toEqual([]);
    }
  });

  it("la portada sí: su layout pide el contenido para mostrar (lo publicado, o el borrador de la pestaña)", () => {
    const layouts = layoutsDe(paginaDe("/"));

    expect(layouts.some((layout) => readFileSync(layout, "utf8").includes("contenidoParaMostrar"))).toBe(true);
  });
});

describe("el layout de la vista previa", () => {
  async function layoutDeLaVistaPrevia() {
    const [layout] = layoutsDe(paginaDe("/vista-previa/en-vivo"));
    const modulo = (await import(/* @vite-ignore */ layout!)) as { default: (props: { children: React.ReactNode }) => React.ReactElement };
    return modulo.default({ children: null });
  }

  it("no le pide nada al CMS ni mira el modo borrador ni las cookies", async () => {
    await layoutDeLaVistaPrevia();

    expect(next.draftMode).not.toHaveBeenCalled();
    expect(next.cookies).not.toHaveBeenCalled();
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("pone las fuentes del sitio y una paleta suya en <html>: la vista al costado trae encima la de su contenido", async () => {
    const arbol = await layoutDeLaVistaPrevia();
    const props = arbol.props as { lang: string; className: string; style: Record<string, string> };

    expect(arbol.type).toBe("html");
    expect(props.lang).toBe("es");
    expect(props.className).toBe("fuente-de-titulos fuente-de-texto");
    expect(props.style).toEqual(variablesDePaleta(PALETA_DECANTS_BOTELLA));
  });
});
