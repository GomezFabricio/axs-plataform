import { contenidoDibujable } from "@/tests/soporte/contenido";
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
  contenido.actual = { ...contenidoDibujable, ajustes: { ...contenidoDibujable.ajustes, paleta } };
  const { default: Layout } = await import("@/app/(sitio)/layout");
  return renderToStaticMarkup(await Layout({ children: null }));
}

describe("el esquema de color de la raíz", () => {
  it("con la Noche, <html> pide color-scheme dark; con la Botella, no", async () => {
    expect(await htmlDelLayout("decantsNoche")).toMatch(/^<html [^>]*style="[^"]*color-scheme:dark/);
    expect(await htmlDelLayout("decantsBotella")).not.toContain("color-scheme");
  });
});
