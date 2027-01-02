import { PALETA_DECANTS_BOTELLA, variablesDePaleta } from "@axs/secciones/paletas";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TEXTOS_DEL_SITIO } from "@/lib/textosDelSitio";

/**
 * El 404 del sitio de decants (`app/global-not-found.tsx`, como la aplicación genérica, DP14 y D65 del proyecto 4): con dos layouts raíz y
 * ninguno común, una dirección que no existe mostraba la página de Next, en inglés y sin la paleta. Se dibuja sin el CMS (puede ser lo
 * que no responde), con la paleta de partida (Botella) y las fuentes del sitio, y su frase vive en `lib/textosDelSitio.ts` (D68).
 */

vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  DM_Serif_Display: () => ({ variable: "fuente-de-titulos" }),
  Hanken_Grotesk: () => ({ variable: "fuente-de-texto" }),
}));

describe("el 404 del sitio de decants", () => {
  it("en español, con las fuentes y la paleta del sitio, y la frase de los textos del sitio", async () => {
    const { default: NoEncontrado } = await import("@/app/global-not-found");
    const html = renderToStaticMarkup(NoEncontrado());

    expect(html).toMatch(/^<html lang="es" class="fuente-de-titulos fuente-de-texto"/);
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_DECANTS_BOTELLA))) expect(html, variable).toContain(`${variable}:${valor}`);
    expect(html).toContain(TEXTOS_DEL_SITIO.noEncontrado);
    expect(html).not.toContain("could not be found");
  });

  it("no se indexa y su título es la frase", async () => {
    const { metadata } = await import("@/app/global-not-found");

    expect(metadata.title).toBe(TEXTOS_DEL_SITIO.noEncontrado);
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });

  it("no le pide nada al CMS", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const codigo = readFileSync(fileURLToPath(new URL("../app/global-not-found.tsx", import.meta.url)), "utf8");

    expect(codigo).not.toMatch(/@axs\/cms-client|lib\/contenido/);
  });
});
