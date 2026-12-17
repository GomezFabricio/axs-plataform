import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { PALETA_SABRINA_ROSA, variablesDePaleta } from "@axs/secciones/paletas";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * La vista previa se ve entera como será: el layout y la página piden el contenido con la misma función
 * (`contenidoParaMostrar`), así la paleta de `<html>`, el estilo de animación y los metadatos son los del borrador
 * y no los de lo publicado, y los avisos del borrador salen arriba de la página.
 */

const pedidos = vi.hoisted(() => ({ contenidoParaMostrar: vi.fn(), obtenerSitio: vi.fn() }));
// La paleta alternativa todavía no tiene valores (tarea 17): para ver que se toma la del borrador, se le da una.
const PALETA_DEL_BORRADOR_MARCADA = vi.hoisted(() => ({ marca: "VALOR-DE-LA-PALETA-DEL-BORRADOR" }));

vi.mock("@/lib/contenido", () => ({ contenidoParaMostrar: pedidos.contenidoParaMostrar }));
vi.mock("@axs/cms-client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: pedidos.obtenerSitio }));
vi.mock("@axs/secciones/paletas", async (importOriginal) => {
  const original = await importOriginal<typeof import("@axs/secciones/paletas")>();
  const propia = { ...original.PALETA_SABRINA_ROSA, fondo: PALETA_DEL_BORRADOR_MARCADA.marca };
  return { ...original, PALETAS: { ...original.PALETAS, sabrinaAlternativa: propia } };
});
// La hoja de estilos la procesa PostCSS (Tailwind) dentro de Next: acá no hace falta.
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  Cormorant_Garamond: () => ({ variable: "fuente-de-titulos" }),
  Mulish: () => ({ variable: "fuente-de-texto" }),
}));

/** Lo que tiene el borrador y no lo publicado: otro estilo de animación, otra paleta y otro título. */
function borrador(cambio: Partial<ContenidoDeSitio> = {}): ContenidoDeSitio {
  return {
    ...contenidoDeSabrina,
    ajustes: {
      ...contenidoDeSabrina.ajustes,
      paleta: "sabrinaAlternativa",
      estiloDeAnimacion: "sin-animacion",
      seo: { ...contenidoDeSabrina.ajustes.seo, titulo: "Título del borrador" },
    },
    ...cambio,
  };
}

afterEach(() => {
  vi.clearAllMocks();
});

function conElBorrador(contenido: ContenidoDeSitio = borrador()): void {
  pedidos.contenidoParaMostrar.mockResolvedValue(contenido);
}

/** El primer elemento de un árbol que cumple la condición. */
function buscar(nodo: ReactNode, cumple: (elemento: ReactElement<Record<string, unknown>>) => boolean): ReactElement<Record<string, unknown>> | undefined {
  if (!isValidElement<Record<string, unknown>>(nodo)) return undefined;
  if (cumple(nodo)) return nodo;
  const hijos = (nodo.props as { children?: ReactNode }).children;
  for (const hijo of Array.isArray(hijos) ? hijos : [hijos]) {
    const hallado = buscar(hijo as ReactNode, cumple);
    if (hallado) return hallado;
  }
  return undefined;
}

describe("el layout en la vista previa", () => {
  it("<html> toma la paleta del borrador, no la de lo publicado", async () => {
    conElBorrador();
    const { default: Layout } = await import("@/app/layout");

    const arbol = await Layout({ children: null });

    expect(arbol.type).toBe("html");
    expect((arbol.props as { style: Record<string, string> }).style).toEqual(variablesDePaleta({ ...PALETA_SABRINA_ROSA, fondo: PALETA_DEL_BORRADOR_MARCADA.marca }));
    expect((arbol.props as { style: Record<string, string> }).style["--fondo"]).not.toBe(PALETA_SABRINA_ROSA.fondo);
  });

  it("monta el movimiento con el estilo de animación del borrador", async () => {
    conElBorrador();
    const { default: Layout } = await import("@/app/layout");

    const arbol = await Layout({ children: null });

    const movimiento = buscar(arbol, (elemento) => elemento.type === ProveedorDeMovimiento);
    expect(movimiento?.props["estilo"]).toBe("sin-animacion");
  });

  it("los metadatos y el color de la barra salen del borrador", async () => {
    conElBorrador();
    const { generateMetadata, generateViewport } = await import("@/app/layout");

    const metadatos = await generateMetadata();
    const viewport = await generateViewport();

    expect(metadatos.title).toMatchObject({ default: "Título del borrador" });
    expect(viewport.themeColor).toBe(PALETA_DEL_BORRADOR_MARCADA.marca);
  });

  it("nunca le pide al CMS directamente: todo pasa por contenidoParaMostrar", async () => {
    conElBorrador();
    const { default: Layout, generateMetadata, generateViewport } = await import("@/app/layout");

    await Layout({ children: null });
    await generateMetadata();
    await generateViewport();

    expect(pedidos.contenidoParaMostrar).toHaveBeenCalledTimes(3);
    expect(pedidos.obtenerSitio).not.toHaveBeenCalled();
  });
});

describe("la página en la vista previa", () => {
  async function paginaCon(contenido: ContenidoDeSitio): Promise<string> {
    conElBorrador(contenido);
    const { default: Pagina } = await import("@/app/page");
    return renderToStaticMarkup(await Pagina());
  }

  it("dibuja el borrador con los avisos arriba", async () => {
    const html = await paginaCon(borrador({ avisos: ["Solo un testimonio puede ir destacado.", "Falta completar «Respuesta» en «Preguntas frecuentes»."] }));

    expect(html).toContain('role="note"');
    expect(html).toContain("Solo un testimonio puede ir destacado.");
    // Arriba de la página: antes que la cabecera y que cualquier sección.
    expect(html.indexOf('role="note"')).toBeLessThan(html.indexOf("<header"));
    expect(html.indexOf('role="note"')).toBeLessThan(html.indexOf("<main"));
    expect(pedidos.obtenerSitio).not.toHaveBeenCalled();
  });

  it("sin avisos (lo publicado y un borrador completo) no dibuja la franja", async () => {
    expect(await paginaCon(borrador())).not.toContain('role="note"');
    expect(await paginaCon(borrador({ avisos: [] }))).not.toContain('role="note"');
  });

  it("la franja no tapa la cabecera fija: baja lo que ella ocupa", async () => {
    const html = await paginaCon(borrador({ avisos: ["Un aviso."] }));

    expect(html).toMatch(/<div style="padding-top:6rem"><aside/);
  });
});

describe("la página que explica que la vista previa venció o no se pudo abrir", () => {
  it("lo dice con los textos del sitio y manda a abrirla de nuevo desde el panel", async () => {
    const { default: NoDisponible } = await import("@/app/vista-previa/no-disponible/page");
    const { TEXTOS_DE_LA_VISTA_PREVIA } = await import("@/lib/textosDeLaVistaPrevia");

    const html = renderToStaticMarkup(NoDisponible());

    expect(html).toContain(TEXTOS_DE_LA_VISTA_PREVIA.titulo);
    expect(html).toContain(TEXTOS_DE_LA_VISTA_PREVIA.explicacion);
    expect(TEXTOS_DE_LA_VISTA_PREVIA.titulo).toMatch(/venci|no se pudo abrir/);
    expect(TEXTOS_DE_LA_VISTA_PREVIA.explicacion).toMatch(/panel/);
    // No es un sitio: ni cabecera ni secciones ni contenido de nadie.
    expect(html).not.toContain("<header");
    expect(pedidos.contenidoParaMostrar).not.toHaveBeenCalled();
  });

  it("no se indexa", async () => {
    const { metadata } = await import("@/app/vista-previa/no-disponible/page");

    expect(metadata.robots).toMatchObject({ index: false });
  });

  it("sus textos no llevan el carácter raya larga ni la palabra «clienta»", async () => {
    const { TEXTOS_DE_LA_VISTA_PREVIA } = await import("@/lib/textosDeLaVistaPrevia");

    for (const texto of Object.values(TEXTOS_DE_LA_VISTA_PREVIA)) {
      expect(texto).not.toContain("—");
      expect(texto.toLowerCase()).not.toContain("clienta");
    }
  });
});
