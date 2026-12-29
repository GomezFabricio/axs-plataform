import { describe, expect, it, vi } from "vitest";

/**
 * Las fuentes del sitio (DP11 del rediseño, maqueta v5): Piazzolla para los títulos, con su eje óptico (`opsz`) y su itálica (el
 * énfasis de la portada), y Archivo para el texto, con su eje de ancho (`wdth`), que es lo que angosta las cifras (`[data-cifra]` en
 * `app/globals.css`). Las dos de `next/font/google`, que las baja en el build y las sirve desde el sitio, con `display: swap`; se
 * precarga solo la de los títulos, que es la de lo primero que se ve. Ninguna de la lista prohibida de las reglas anti-IA.
 */

const llamadas = vi.hoisted(() => ({ titulos: [] as unknown[], texto: [] as unknown[] }));
vi.mock("next/font/google", () => ({
  Piazzolla: (opciones: unknown) => {
    llamadas.titulos.push(opciones);
    return { variable: "fuente-de-titulos" };
  },
  Archivo: (opciones: unknown) => {
    llamadas.texto.push(opciones);
    return { variable: "fuente-de-texto" };
  },
}));

const { CLASES_DE_LAS_FUENTES } = await import("@/lib/fuentes");

describe("las fuentes del sitio de decants", () => {
  it("los títulos van en Piazzolla con su eje óptico y su itálica, en --fuente-titulos, y se precargan", () => {
    expect(llamadas.titulos).toEqual([
      expect.objectContaining({ subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], variable: "--fuente-titulos", display: "swap" }),
    ]);
    expect((llamadas.titulos[0] as { preload?: boolean }).preload).not.toBe(false);
    // Variable: todos los pesos que piden las secciones (560 en los títulos, 640 en el logotipo) salen del mismo archivo.
    expect((llamadas.titulos[0] as { weight?: string }).weight ?? "variable").toBe("variable");
  });

  it("el texto va en Archivo con su eje de ancho, en --fuente-texto, sin precarga", () => {
    expect(llamadas.texto).toEqual([expect.objectContaining({ subsets: ["latin"], axes: ["wdth"], variable: "--fuente-texto", display: "swap", preload: false })]);
    expect((llamadas.texto[0] as { weight?: string }).weight ?? "variable").toBe("variable");
  });

  it("<html> recibe las dos variables", () => {
    expect(CLASES_DE_LAS_FUENTES.split(" ").sort()).toEqual(["fuente-de-texto", "fuente-de-titulos"]);
  });
});
