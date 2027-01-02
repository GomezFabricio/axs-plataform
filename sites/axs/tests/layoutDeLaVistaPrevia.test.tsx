import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import type { ReactElement, ReactNode } from "react";
import type { Metadata } from "next";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { archivosDe } from "@axs/secciones/guardias";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import { afterEach, describe, expect, it, vi } from "vitest";
import { seccionDe } from "@/lib/paginas";
import { PALETA_DE_AXS } from "@/lib/paleta";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { TEXTOS_DE_LA_VISTA_PREVIA } from "@/lib/textosDeLaVistaPrevia";
import { PRECIOS, RAIZ_DEL_SITIO, conFotos, contenidoDeLaVidriera, documentoDe } from "./soporte/vidriera";

/**
 * Copiado de `sites/perfumerias/decants/tests/layoutDeLaVistaPrevia.test.tsx` (D23, D57), con las fuentes y la paleta del marco de Axs.
 *
 * Las páginas de la vista previa (la pestaña, la vista al costado del editor y la que explica que la vista previa venció) tienen su propio
 * layout raíz (D34): no pasan por el de la vidriera, que pide lo publicado, ni por el del marco, que dibuja la cabecera y el pie. Ese
 * layout no le pide nada al CMS ni mira el modo borrador ni las cookies; pone las fuentes y la paleta del marco en `<html>`, y cada vista
 * trae encima la paleta de su contenido.
 */

const APP = join(RAIZ_DEL_SITIO, "app");

const next = vi.hoisted(() => ({ draftMode: vi.fn(), cookies: vi.fn() }));

vi.mock("next/headers", () => ({ draftMode: next.draftMode, cookies: next.cookies }));
// Las hojas de estilos las procesa PostCSS (Tailwind) dentro de Next: acá no hacen falta.
vi.mock("@/app/globals.css", () => ({}));
vi.mock("@/app/(vidriera)/vidriera.css", () => ({}));
vi.mock("next/font/google", () => ({
  Bricolage_Grotesque: (opciones: { variable: string }) => ({ variable: `clase-de${opciones.variable}` }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

/** La dirección de una página de `app/`: sin los grupos de rutas (`(nombre)`), que no entran en la URL. */
function direccionDe(pagina: string): string {
  const partes = relative(APP, dirname(pagina))
    .split(sep)
    .filter((parte) => parte !== "" && !/^\(.+\)$/.test(parte));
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

/** Si el archivo le pide algo al CMS, mira el modo borrador o las cookies, o dibuja la cabecera o el pie del marco. */
function pideContenidoODibujaElMarco(archivo: string): boolean {
  return /["'][^"']*lib\/contenido["']|["']@axs\/cms-client["']|["']next\/headers["']|CabeceraDeAxs|PieDeAxs/.test(readFileSync(archivo, "utf8"));
}

const PAGINAS_DE_LA_VISTA_PREVIA = ["/vista-previa/borrador", "/vista-previa/en-vivo", "/vista-previa/no-disponible"];

type LayoutDeLaVistaPrevia = { default: (props: { children: ReactNode }) => ReactElement; metadata: Metadata };

async function layoutDeLaVistaPrevia(): Promise<LayoutDeLaVistaPrevia> {
  const [layout] = layoutsDe(paginaDe("/vista-previa/en-vivo"));
  return (await import(/* @vite-ignore */ layout!)) as LayoutDeLaVistaPrevia;
}

describe("de qué layout cuelga cada página", () => {
  it("las tres páginas de la vista previa tienen su layout raíz, que no pide contenido, no mira la pestaña ni dibuja el marco", () => {
    for (const direccion of PAGINAS_DE_LA_VISTA_PREVIA) {
      const layouts = layoutsDe(paginaDe(direccion));

      expect(layouts.map((layout) => relative(RAIZ_DEL_SITIO, layout)), direccion).toEqual([join("app", "(vista-previa)", "layout.tsx")]);
      expect(layouts.filter(pideContenidoODibujaElMarco).map((layout) => relative(RAIZ_DEL_SITIO, layout))).toEqual([]);
    }
  });

  it("las páginas de la vidriera cuelgan del suyo, que sí pide lo publicado", () => {
    const layouts = layoutsDe(paginaDe("/"));

    expect(layouts.some((layout) => readFileSync(layout, "utf8").includes("leerVidriera"))).toBe(true);
  });
});

describe("el layout de la vista previa", () => {
  it("no le pide nada al CMS ni mira el modo borrador ni las cookies", async () => {
    const pedido = vi.fn();
    vi.stubGlobal("fetch", pedido);

    (await layoutDeLaVistaPrevia()).default({ children: null });

    expect(next.draftMode).not.toHaveBeenCalled();
    expect(next.cookies).not.toHaveBeenCalled();
    expect(pedido).not.toHaveBeenCalled();
  });

  it("pone las fuentes del sitio y la paleta del marco en <html>: cada vista trae encima la de su contenido", async () => {
    const arbol = (await layoutDeLaVistaPrevia()).default({ children: null });
    const props = arbol.props as { lang: string; className: string; style: Record<string, string> };

    expect(arbol.type).toBe("html");
    expect(props.lang).toBe("es-AR");
    expect(props.className).toBe("clase-de--fuente-titulos clase-de--fuente-texto");
    expect(props.style).toEqual(estiloDeLaRaiz(PALETA_DE_AXS));
  });

  it("no tiene la cabecera ni el pie del marco", async () => {
    const { VistaDelBorrador } = await import("@/components/VistaDelBorrador");
    const contenido = conFotos(contenidoDeLaVidriera());
    const opciones = { altaSolaAbierta: true, rubros: ["marcaPersonal", "perfumes"] } as const;

    const documento = documentoDe((await layoutDeLaVistaPrevia()).default({ children: <VistaDelBorrador contenido={contenido} precios={PRECIOS} opciones={opciones} /> }));

    // Ni la cabecera (la marca que lleva al inicio, el botón de arrepentimiento) ni el pie (las condiciones del alta) ni el salto al
    // contenido: la vista previa es el contenido solo.
    expect(documento.querySelector(`[aria-label="${TEXTOS_DEL_SITIO.irAlInicio}"]`)).toBeNull();
    expect(documento.querySelector(`a[href="${RUTA_DEL_ARREPENTIMIENTO}"]`)).toBeNull();
    expect(documento.querySelector('a[href="/alta/condiciones"]')).toBeNull();
    expect(documento.querySelector(`nav[aria-label="${TEXTOS_DEL_SITIO.enlacesLegales}"]`)).toBeNull();
    expect(documento.body.textContent).not.toContain(TEXTOS_DEL_SITIO.saltarAlContenido);
    expect(documento.body.querySelector(":scope > header, :scope > footer, :scope > div > header")).toBeNull();
    // Y sí el contenido: la portada del borrador.
    expect(documento.body.textContent).toContain(seccionDe(contenido, "axsPortada")!.titulo);
  });

  it("la vista previa no indexa: el layout y cada página dicen noindex", async () => {
    expect((await layoutDeLaVistaPrevia()).metadata.robots).toMatchObject({ index: false, follow: false });
    for (const direccion of PAGINAS_DE_LA_VISTA_PREVIA) {
      const { metadata } = (await import(/* @vite-ignore */ paginaDe(direccion))) as { metadata: Metadata };
      expect(metadata.robots, direccion).toMatchObject({ index: false, follow: false });
    }
  });
});

describe("la página que explica que la vista previa venció", () => {
  it("dice sus textos del sitio, con la paleta del marco, sin pedirle nada al CMS", async () => {
    const pedido = vi.fn();
    vi.stubGlobal("fetch", pedido);
    const { default: NoDisponible, metadata } = (await import(/* @vite-ignore */ paginaDe("/vista-previa/no-disponible"))) as { default: () => ReactElement; metadata: Metadata };

    const documento = documentoDe(NoDisponible());

    expect(documento.querySelector("h1")?.textContent).toBe(TEXTOS_DE_LA_VISTA_PREVIA.titulo);
    expect(documento.body.textContent).toContain(TEXTOS_DE_LA_VISTA_PREVIA.explicacion);
    expect(metadata.title).toBe(TEXTOS_DE_LA_VISTA_PREVIA.titulo);
    expect(pedido).not.toHaveBeenCalled();
  });
});
