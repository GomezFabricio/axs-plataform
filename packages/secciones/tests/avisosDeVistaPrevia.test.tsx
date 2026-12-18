import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AvisosDeVistaPrevia } from "../src/basicos";

/**
 * La franja de la vista previa: lista, arriba de la página, lo que impediría publicar el borrador. Dibuja lo que
 * manda el CMS, uno por línea y en su orden; sin avisos no dibuja nada.
 */

const AVISOS = ["Solo un testimonio puede ir destacado.", "Falta completar «Respuesta» en «Preguntas frecuentes»."];

describe("AvisosDeVistaPrevia", () => {
  it("lista cada aviso, en su orden", () => {
    const html = renderToStaticMarkup(<AvisosDeVistaPrevia avisos={AVISOS} />);

    const items = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((coincidencia) => coincidencia[1]);
    expect(items).toEqual(AVISOS);
  });

  it("sin avisos no dibuja nada", () => {
    expect(renderToStaticMarkup(<AvisosDeVistaPrevia avisos={[]} />)).toBe("");
  });

  it("un aviso con marcas de HTML se muestra como texto, no como marcas", () => {
    const html = renderToStaticMarkup(<AvisosDeVistaPrevia avisos={["<img src=x onerror=alert(1)>"]} />);

    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("es una nota aparte y no tapa la página: no es fija ni flota", () => {
    const html = renderToStaticMarkup(<AvisosDeVistaPrevia avisos={AVISOS} />);

    expect(html).toMatch(/role="note"/);
    expect(html).not.toMatch(/position:\s*(fixed|absolute|sticky)/);
  });

  it("el ícono es de un peso que el sitio carga (`regular` no tiene clase propia en Phosphor)", () => {
    const html = renderToStaticMarkup(<AvisosDeVistaPrevia avisos={AVISOS} />);

    expect(html).toContain('class="ph-light ph-warning-circle"');
  });

  it("no lleva un borde lateral de color (el skill de diseño lo prohíbe): el aviso se distingue por el fondo y el ícono", () => {
    const html = renderToStaticMarkup(<AvisosDeVistaPrevia avisos={AVISOS} />);

    expect(html).not.toMatch(/border-(left|right|inline-start|inline-end)\s*:/i);
  });

  it("solo usa colores de la paleta del sitio", () => {
    const html = renderToStaticMarkup(<AvisosDeVistaPrevia avisos={AVISOS} />);

    expect(html).toMatch(/var\(--fondo-alterno\)/);
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
});
