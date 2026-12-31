import { describe, expect, it, vi } from "vitest";

/**
 * Las familias de los moldes genéricos se declaran juntas y cada página usa solo dos (S5 de la revisión final): con la precarga de
 * siempre, toda página precargaba todas. Van sin precarga; la medida del LCP que lo decidió está en D104. Las dos de comercios (DP7
 * del molde de comercios) tampoco se precargan.
 */

const llamadas = vi.hoisted(() => [] as Array<{ familia: string; opciones: Record<string, unknown> }>);
vi.mock("next/font/google", () => {
  const fuente = (familia: string) => (opciones: Record<string, unknown>) => {
    llamadas.push({ familia, opciones });
    return { variable: familia };
  };
  return {
    Newsreader: fuente("Newsreader"),
    Schibsted_Grotesk: fuente("Schibsted_Grotesk"),
    Bodoni_Moda: fuente("Bodoni_Moda"),
    Jost: fuente("Jost"),
    Archivo: fuente("Archivo"),
    Libre_Franklin: fuente("Libre_Franklin"),
  };
});

describe("las tipografías de los moldes genéricos", () => {
  it("ninguna de las seis familias se precarga", async () => {
    await import("@/lib/tipografias");

    expect(llamadas.map((llamada) => llamada.familia).sort()).toEqual(["Archivo", "Bodoni_Moda", "Jost", "Libre_Franklin", "Newsreader", "Schibsted_Grotesk"]);
    for (const { familia, opciones } of llamadas) expect(opciones["preload"], familia).toBe(false);
  });
});
