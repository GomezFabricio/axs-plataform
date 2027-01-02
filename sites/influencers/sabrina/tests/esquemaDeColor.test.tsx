import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

/**
 * Con la paleta oscura (Cacao), `<html>` pide `color-scheme: dark`, así las barras de scroll y los controles del navegador también son
 * oscuros (P8 de la revisión final); con la clara no pide nada.
 */

const contenido = vi.hoisted(() => ({ actual: null as unknown }));
vi.mock("@/lib/contenido", () => ({ contenidoParaMostrar: async () => contenido.actual }));
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  Cormorant_Garamond: () => ({ variable: "fuente-de-titulos" }),
  Mulish: () => ({ variable: "fuente-de-texto" }),
}));

async function htmlDelLayout(paleta: string): Promise<string> {
  contenido.actual = { ...contenidoDeSabrina, ajustes: { ...contenidoDeSabrina.ajustes, paleta } };
  const { default: Layout } = await import("@/app/(sitio)/layout");
  return renderToStaticMarkup(await Layout({ children: null }));
}

describe("el esquema de color de la raíz", () => {
  it("con la Cacao, <html> pide color-scheme dark; con la Rosa que publica, no: su página no cambia", async () => {
    expect(await htmlDelLayout("sabrinaCacao")).toMatch(/^<html [^>]*style="[^"]*color-scheme:dark/);
    expect(await htmlDelLayout("sabrinaRosa")).not.toContain("color-scheme");
  });
});
