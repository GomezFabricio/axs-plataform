import { describe, expect, it } from "vitest";
import { ICONO_DE_LA_PESTANA } from "@/panel/iconoDeLaPestana";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";

/**
 * El ícono de la pestaña del navegador: el de Axs (la «a» sobre el cuadrado de tinta, como `Icono`) en
 * lugar del de Payload. Es texto dentro de un SVG: nada dibujado a mano, ningún trazo.
 */

function svg(): string {
  const prefijo = "data:image/svg+xml,";
  expect(ICONO_DE_LA_PESTANA.startsWith(prefijo)).toBe(true);
  return decodeURIComponent(ICONO_DE_LA_PESTANA.slice(prefijo.length));
}

describe("el ícono de la pestaña", () => {
  it("es un SVG con la inicial de la marca como texto", () => {
    expect(svg()).toMatch(new RegExp(`<text[^>]*>${TEXTOS_DEL_PANEL.axs.inicial}</text>`));
  });

  it("es solo un cuadrado redondeado y una letra: ningún trazo dibujado", () => {
    expect(svg()).toContain("<rect");
    expect(svg()).not.toMatch(/<path|<polygon|<polyline|<line|<circle|<ellipse/);
  });

  it("usa la tinta de la marca de fondo, no el ícono de Payload", () => {
    expect(svg()).toContain('fill="#152527"');
  });
});
