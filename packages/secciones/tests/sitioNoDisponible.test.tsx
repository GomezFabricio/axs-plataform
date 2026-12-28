import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SitioNoDisponible } from "../src/basicos";

/**
 * La página neutra de un sitio sin servicio (diseño de suscripciones y cobros, sección 18): el mensaje que manda el CMS en un `<main>`
 * centrado, con el fondo y el texto de la paleta neutra, sin cabecera ni pie. Que no escriba ningún texto propio lo mira además el test
 * de textos del paquete, que recorre todo `src/`.
 */

const MENSAJE = "Este sitio no está disponible por ahora.";

function html(mensaje = MENSAJE): string {
  return renderToStaticMarkup(<SitioNoDisponible mensaje={mensaje} />);
}

/** Lo que se lee de la página: el texto fuera de las etiquetas. */
function textoVisible(marcado: string): string {
  return marcado.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

describe("SitioNoDisponible", () => {
  it("muestra el mensaje del CMS en un <main>, sin cabecera ni pie", () => {
    const marcado = html();

    expect(marcado).toMatch(/^<main[\s>]/);
    expect(marcado).toContain(MENSAJE);
    expect(marcado).not.toContain("<header");
    expect(marcado).not.toContain("<footer");
    expect(marcado).not.toContain("<nav");
  });

  it("no escribe ningún texto propio: lo único que se lee es el mensaje que recibe", () => {
    expect(textoVisible(html())).toBe(MENSAJE);
    expect(textoVisible(html("Volvemos pronto."))).toBe("Volvemos pronto.");
  });

  it("pinta con el fondo y el texto de la paleta (variables CSS), sin un color escrito", () => {
    const marcado = html();

    expect(marcado).toContain("background:var(--fondo)");
    expect(marcado).toContain("color:var(--texto)");
    expect(marcado).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });

  it("no nombra ninguna fuente: pide la variable del texto, como todo básico, y el sitio decide cuál es", () => {
    const familias = [...html().matchAll(/font-family:([^;"]+)/g)].map((coincidencia) => coincidencia[1]!.trim());

    expect(familias).toEqual(["var(--fuente-texto)"]);
  });

  it("el mensaje va como texto, no como marcado", () => {
    expect(html("<b>hola</b>")).toContain("&lt;b&gt;hola&lt;/b&gt;");
  });
});
