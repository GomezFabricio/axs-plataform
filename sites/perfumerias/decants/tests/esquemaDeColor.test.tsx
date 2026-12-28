import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { PALETAS_DE_ESTUDIO, variablesDelEstudio } from "@axs/secciones/paletas";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

/**
 * Con la paleta oscura, `<html>` pide `color-scheme: dark`, así las barras de scroll y los controles del navegador también son
 * oscuros (P8 de la revisión final); con la clara no pide nada.
 */

const contenido = vi.hoisted(() => ({ actual: null as unknown }));
vi.mock("@/lib/contenido", () => ({ contenidoParaMostrar: async () => contenido.actual }));
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  DM_Serif_Display: () => ({ variable: "fuente-de-titulos" }),
  Hanken_Grotesk: () => ({ variable: "fuente-de-texto" }),
}));

async function htmlDelLayout(paleta: string): Promise<string> {
  contenido.actual = { ...contenidoDeDecants, ajustes: { ...contenidoDeDecants.ajustes, paleta } };
  const { default: Layout } = await import("@/app/(sitio)/layout");
  return renderToStaticMarkup(await Layout({ children: null }));
}

describe("el esquema de color de la raíz", () => {
  it("con la Noche, <html> pide color-scheme dark; con la Botella, no", async () => {
    expect(await htmlDelLayout("decantsNoche")).toMatch(/^<html [^>]*style="[^"]*color-scheme:dark/);
    expect(await htmlDelLayout("decantsBotella")).not.toContain("color-scheme");
  });

  it("las dos paletas llevan en <html> las seis variables de la banda de estudio (D7 del rediseño)", async () => {
    for (const clave of ["decantsBotella", "decantsNoche"] as const) {
      const html = await htmlDelLayout(clave);
      const variables = Object.entries(variablesDelEstudio(PALETAS_DE_ESTUDIO[clave]!));
      expect(variables, clave).toHaveLength(6);
      for (const [variable, valor] of variables) expect(html, `${clave}: ${variable}`).toContain(`${variable}:${valor}`);
    }
  });
});
