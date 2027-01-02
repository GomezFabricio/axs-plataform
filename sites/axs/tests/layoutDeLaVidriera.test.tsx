import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { BASE_AXS_DIA, PALETA_AXS_DIA, PALETA_AXS_NOCHE, PALETA_NEUTRA, estiloDeLaRaiz } from "@axs/secciones/paletas";
import type { Metadata, Viewport } from "next";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { BASE_DE_AXS, PALETA_DE_AXS } from "@/lib/paleta";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { OPCIONES_DEL_ALTA, PRECIOS, cmsDeMentira, contenidoDeLaVidriera, documentoDe, enlacesA } from "./soporte/vidriera";

/**
 * El layout raíz de la vidriera (D34, D35): la paleta que Axs elige en el panel va en `<html>` y la toma la página entera, el salto al
 * contenido es lo primero que se enfoca y, si el sitio no está disponible, la página neutra con `noindex` (D61 del 5, D47).
 */

vi.mock("next/font/google", () => ({
  Bricolage_Grotesque: (opciones: { variable: string }) => ({ variable: `clase-de${opciones.variable}` }),
}));
// Las hojas de estilos las procesa PostCSS (Tailwind) dentro de Next: acá no hacen falta.
vi.mock("@/app/globals.css", () => ({}));
vi.mock("@/app/(vidriera)/vidriera.css", () => ({}));

type Layout = {
  default: (props: { children: ReactNode }) => Promise<ReactElement>;
  generateMetadata: () => Promise<Metadata>;
  generateViewport: () => Promise<Viewport>;
};

async function layout(): Promise<Layout> {
  return (await import("@/app/(vidriera)/layout")) as Layout;
}

async function dibujar(): Promise<ReactElement> {
  return (await layout()).default({ children: <p data-contenido="">contenido de prueba</p> });
}

const MENSAJE = "Este sitio no está disponible por ahora.";

beforeEach(() => {
  olvidarLosPrecios();
  olvidarLasOpciones();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("la paleta de la vidriera", () => {
  it("el layout pone en <html> la paleta elegida en el panel, también axsNoche, y el body y la cabecera la toman", async () => {
    for (const [clave, paleta] of [
      ["axsDia", PALETA_AXS_DIA],
      ["axsNoche", PALETA_AXS_NOCHE],
    ] as const) {
      cmsDeMentira({ contenido: { estado: 200, cuerpo: contenidoDeLaVidriera({ paleta: clave }) }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });
      const arbol = await dibujar();
      const props = arbol.props as { lang: string; className: string; style: Record<string, string> };

      expect(arbol.type).toBe("html");
      expect(props.lang).toBe("es-AR");
      expect(props.className).toBe("clase-de--fuente-titulos clase-de--fuente-texto");
      expect(props.style, clave).toEqual(estiloDeLaRaiz(paleta, clave));
      // Ningún elemento de adentro vuelve a declarar la paleta: ni el body, ni la cabecera, ni el pie (ningún modo claro alrededor de
      // un main oscuro).
      const documento = documentoDe(arbol);
      const conVariablesDePaleta = [...documento.body.querySelectorAll("[style]")].filter((elemento) => /--fondo\s*:/.test(elemento.getAttribute("style") ?? ""));
      expect(conVariablesDePaleta, clave).toEqual([]);
      expect(documento.querySelector("header")?.getAttribute("style") ?? null).toBeNull();
    }
  });

  it("la oscura pide color-scheme dark en <html>", async () => {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: contenidoDeLaVidriera({ paleta: "axsNoche" }) } });
    const props = (await dibujar()).props as { style: Record<string, string> };

    expect(props.style["colorScheme"]).toBe("dark");
  });

  it("el color de la barra del navegador es el fondo de la paleta elegida", async () => {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: contenidoDeLaVidriera({ paleta: "axsNoche" }) } });

    expect((await (await layout()).generateViewport()).themeColor).toBe(PALETA_AXS_NOCHE.fondo);
  });

  it("PALETA_DE_AXS del alta es la misma que antes", () => {
    // `paleta.test.ts` fija sus valores; acá, que el alta sigue con los 24 de `axsDia`, sin una copia.
    expect(BASE_DE_AXS).toBe(BASE_AXS_DIA);
    expect(PALETA_DE_AXS).toBe(PALETA_AXS_DIA);
    expect(Object.keys(BASE_DE_AXS)).toHaveLength(24);
  });
});

describe("el orden del teclado", () => {
  it("«Saltar al contenido» es lo primero que se enfoca, antes de la cabecera", async () => {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: contenidoDeLaVidriera() } });
    const documento = documentoDe(await dibujar());
    const [primero] = [...documento.body.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")];

    expect(primero?.textContent).toBe(TEXTOS_DEL_SITIO.saltarAlContenido);
    expect(primero?.getAttribute("href")).toBe("#contenido");
    expect(primero?.closest("header")).toBeNull();
    expect(documento.querySelector("main")?.id).toBe("contenido");
    expect(documento.querySelector("main [data-contenido]")?.textContent).toBe("contenido de prueba");
    // Los landmarks: una cabecera, un main y un pie.
    expect(documento.querySelectorAll("header")).toHaveLength(1);
    expect(documento.querySelectorAll("main")).toHaveLength(1);
    expect(documento.querySelectorAll("footer")).toHaveLength(1);
  });
});

describe("el sitio sin servicio", () => {
  it("con el sitio noDisponible, la vidriera dibuja la página neutra con noindex", async () => {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: { estado: "noDisponible", mensaje: MENSAJE } } });
    const modulo = await layout();
    const arbol = await dibujar();
    const documento = documentoDe(arbol);

    expect((arbol.props as { style: Record<string, string> }).style).toEqual(estiloDeLaRaiz(PALETA_NEUTRA));
    expect(documento.querySelector("main")?.textContent).toBe(MENSAJE);
    // Nada del contenido de la página ni del menú.
    expect(documento.querySelector("[data-contenido]")).toBeNull();
    expect(documento.querySelector("header nav")).toBeNull();
    // El botón de arrepentimiento sigue en la primera pantalla y en el pie, como en el marco (sección 15, D88).
    expect(enlacesA(documento.querySelector("header")!, RUTA_DEL_ARREPENTIMIENTO)).toHaveLength(1);
    expect(enlacesA(documento.querySelector("footer")!, RUTA_DEL_ARREPENTIMIENTO)).toHaveLength(1);
    // «Saltar al contenido» es lo primero también acá, y lleva al mensaje.
    const [primero] = [...documento.body.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")];
    expect(primero?.textContent).toBe(TEXTOS_DEL_SITIO.saltarAlContenido);
    expect(documento.getElementById("contenido")?.textContent).toBe(MENSAJE);
    expect((await modulo.generateMetadata()).robots).toEqual({ index: false, follow: false });
    expect((await modulo.generateMetadata()).title).toBe(MENSAJE);
    expect((await modulo.generateViewport()).themeColor).toBe(PALETA_NEUTRA.fondo);
  });

  it("si el CMS no responde, el error no se disfraza de página neutra", async () => {
    cmsDeMentira({ contenido: { estado: 500, cuerpo: {} } });

    await expect(dibujar()).rejects.toThrow();
  });
});

describe("los datos de ayuda", () => {
  it("sin precios ni opciones del alta, la vidriera se dibuja igual y el alta se toma como abierta", async () => {
    const contenido = contenidoDeLaVidriera();
    cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido }, precios: "falla", opciones: { estado: 500, cuerpo: {} } });
    const documento = documentoDe(await dibujar());
    const portada = contenido.secciones.find((seccion) => seccion.tipo === "axsPortada");

    expect(documento.querySelector("[data-contenido]")).not.toBeNull();
    expect(enlacesA(documento.querySelector("header")!, "/alta?plan=generico")[0]?.textContent).toBe(portada?.tipo === "axsPortada" ? portada.textoDelBoton : "");
  });

  it("la vidriera no lee los precios: los piden las páginas que los muestran", async () => {
    const pedidas = cmsDeMentira({ contenido: { estado: 200, cuerpo: contenidoDeLaVidriera() }, precios: { estado: 200, cuerpo: PRECIOS } });
    await dibujar();

    expect(pedidas.filter((direccion) => direccion.endsWith("/api/cobros/precios"))).toEqual([]);
  });
});

describe("el 404 de la vidriera", () => {
  it("una página de la vidriera que no existe dice la frase del 404 en su h1, dentro del layout de la vidriera", async () => {
    const modulo = (await import("@/app/(vidriera)/not-found")) as { default: () => ReactElement };
    const documento = documentoDe(modulo.default());

    expect([...documento.querySelectorAll("h1")].map((titulo) => titulo.textContent)).toEqual([TEXTOS_DEL_SITIO.noEncontrado]);
    // Dentro del layout: no trae su propio <html> ni su <main>, que pone el layout.
    expect(documento.querySelector("main")).toBeNull();
  });
});
