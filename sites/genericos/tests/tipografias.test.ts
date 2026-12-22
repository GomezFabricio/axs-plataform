import { describe, expect, it, vi } from "vitest";

/**
 * Las cuatro familias de los moldes genéricos se declaran juntas y cada página usa solo dos (S5 de la revisión final): con la
 * precarga de siempre, toda página precargaba las cuatro. Van sin precarga; la medida del LCP que lo decidió está en D104.
 */

const llamadas = vi.hoisted(() => [] as Array<{ familia: string; opciones: Record<string, unknown> }>);
vi.mock("next/font/google", () => {
  const fuente = (familia: string) => (opciones: Record<string, unknown>) => {
    llamadas.push({ familia, opciones });
    return { variable: familia };
  };
  return { Newsreader: fuente("Newsreader"), Schibsted_Grotesk: fuente("Schibsted_Grotesk"), Bodoni_Moda: fuente("Bodoni_Moda"), Jost: fuente("Jost") };
});

describe("las tipografías de los moldes genéricos", () => {
  it("ninguna de las cuatro familias se precarga", async () => {
    await import("@/lib/tipografias");

    expect(llamadas.map((llamada) => llamada.familia).sort()).toEqual(["Bodoni_Moda", "Jost", "Newsreader", "Schibsted_Grotesk"]);
    for (const { familia, opciones } of llamadas) expect(opciones["preload"], familia).toBe(false);
  });
});
