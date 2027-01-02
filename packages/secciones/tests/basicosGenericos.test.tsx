import type { Ajustes } from "@axs/cms-client";
import { contenidoDeRocio } from "@axs/cms-client/fixtures";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BotonFlotante, CabeceraGenerica, PieGenerico } from "../src/basicos";

/**
 * La cabecera, el pie y el botón flotante de los sitios genéricos (diseño, sección 10): todo lo que dicen sale de los
 * ajustes del CMS. La cabecera va en el flujo de la página (no es fija, D41) y no tiene menú; con logo dibuja el logo y,
 * sin logo, el nombre. Que solo usen tokens del catálogo, sin colores ni textos escritos, lo vigilan las guardias del
 * paquete (`tokensDelSitio.test.ts`, `sinColoresEscritos.test.ts`, `sinTextosEscritos.test.ts`).
 */

const AJUSTES: Ajustes = contenidoDeRocio.ajustes;

/** El CSS de las hojas que dibuja un HTML (`<style>`), todas juntas. */
function hojasDe(html: string): string {
  return [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((hoja) => hoja[1]!).join("\n");
}
const LOGO = { url: "https://cms.test/media/logo-rocio.png", textoAlternativo: "Rocío por el Norte" };

describe("la cabecera genérica", () => {
  it("sin logo escribe el nombre del sitio en la fuente de los títulos", () => {
    const html = renderToStaticMarkup(<CabeceraGenerica ajustes={AJUSTES} />);

    expect(html).toContain(`>${AJUSTES.nombre}<`);
    expect(html).toContain("var(--fuente-titulos)");
    expect(html).not.toContain("<img");
  });

  it("con logo dibuja el logo, con su texto alternativo, y no el nombre", () => {
    const html = renderToStaticMarkup(<CabeceraGenerica ajustes={{ ...AJUSTES, cabecera: { ...AJUSTES.cabecera, logo: LOGO } }} />);

    expect(html).toContain(`src="${LOGO.url}"`);
    expect(html).toContain(`alt="${LOGO.textoAlternativo}"`);
    expect(html).not.toContain(`>${AJUSTES.nombre}<`);
  });

  it("lleva el botón de la cabecera con su acción", () => {
    const html = renderToStaticMarkup(<CabeceraGenerica ajustes={AJUSTES} />);

    expect(html).toContain("data-boton-de-accion");
    expect(html).toContain(`>${AJUSTES.cabecera.boton.texto}</a>`);
    expect(html).toContain('href="https://wa.me/5493704000001"');
  });

  it("el nombre más largo que acepta el campo (30) no se corta: pasa a dos líneas como mucho", () => {
    // A 390 px, «Perfumería Acosta» se leía «Perfumería Acos…» (revisión de la tarea 8 del molde de perfumerías, D59).
    const nombre = "Perfumería Acosta de la Plaza.";
    expect(nombre).toHaveLength(30);
    const html = renderToStaticMarkup(<CabeceraGenerica ajustes={{ ...AJUSTES, nombre }} />);

    expect(html).toContain(`>${nombre}<`);
    expect(html).not.toMatch(/text-overflow:ellipsis|white-space:nowrap/);
    expect(hojasDe(html)).toMatch(/\[data-cabecera-generica\] > \[data-nombre\]\s*\{\s*-webkit-line-clamp:\s*2;/);
    // Un nombre largo baja hasta 16 px en el celular; uno corto, como el de Rocío, sigue con el tamaño de siempre.
    expect(html).toContain("font-size:clamp(16px,2.2vw,26px)");
    expect(renderToStaticMarkup(<CabeceraGenerica ajustes={AJUSTES} />)).toContain("font-size:clamp(20px,2.2vw,26px)");
  });

  it("en escritorio el botón no se achica; debajo de 480 px se achica y parte su texto, así el nombre no pierde su segunda línea", () => {
    // P3 de la revisión final: a 390 px, «Estudio de Fotografía Lucía M.» con «Pedí tu presupuesto» escondía el final del nombre.
    const nombre = "Estudio de Fotografía Lucía M.";
    const texto = "Pedí tu presupuesto.";
    expect([nombre.length, texto.length]).toEqual([30, 20]);
    const html = renderToStaticMarkup(<CabeceraGenerica ajustes={{ ...AJUSTES, nombre, cabecera: { ...AJUSTES.cabecera, boton: { ...AJUSTES.cabecera.boton, texto } } }} />);

    // El estilo en línea no dice si el botón se achica: si lo dijera, la hoja del celular no podría cambiarlo.
    expect(html).not.toMatch(/<a[^>]*data-boton-de-accion[^>]*style="[^"]*flex-shrink/);
    const hoja = hojasDe(html);
    expect(hoja).toMatch(/\[data-cabecera-generica\] > \[data-boton-de-accion\]\s*\{[^}]*flex-shrink:\s*0/);
    expect(hoja).toMatch(/@media \(max-width: 479px\)\s*\{[^@]*\[data-cabecera-generica\] > \[data-boton-de-accion\]\s*\{[^}]*flex-shrink:\s*1;[^}]*max-width:\s*50%/);
    expect(hoja).not.toMatch(/white-space:\s*nowrap/);
    // La Bodoni de perfumes es más ancha: a 390 px, en dos líneas el nombre más largo no entraba; en el celular puede ir en tres.
    expect(hoja).toMatch(/@media \(max-width: 479px\)\s*\{[^@]*\[data-cabecera-generica\] > \[data-nombre\]\s*\{\s*-webkit-line-clamp:\s*3;/);
    expect(html).not.toMatch(/<span[^>]*data-nombre[^>]*style="[^"]*line-clamp/);
  });

  it("va en el flujo de la página, sin posición fija, y no pasa de 80 px de alto", () => {
    const html = renderToStaticMarkup(<CabeceraGenerica ajustes={AJUSTES} />);

    expect(html).not.toMatch(/position:(fixed|sticky|absolute)/);
    expect(html).toContain("max-height:80px");
    expect(html).not.toContain("<nav");
  });
});

describe("el pie genérico", () => {
  it("dice el nombre, la descripción y la nota del pie", () => {
    const html = renderToStaticMarkup(<PieGenerico ajustes={AJUSTES} />);

    for (const texto of [AJUSTES.pie.nombre, AJUSTES.pie.descripcion, AJUSTES.pie.nota]) expect(html).toContain(texto);
  });

  it("cada red del pie es un enlace con su ícono, en otra pestaña", () => {
    const enlaces = [
      { texto: "Instagram", icono: "instagram-logo", url: "https://example.com/rocio/instagram" },
      { texto: "TikTok", icono: "tiktok-logo", url: "https://example.com/rocio/tiktok" },
    ] as const;

    const html = renderToStaticMarkup(<PieGenerico ajustes={{ ...AJUSTES, pie: { ...AJUSTES.pie, enlaces: [...enlaces] } }} />);

    for (const enlace of enlaces) {
      expect(html).toContain(`href="${enlace.url}" target="_blank" rel="noopener"`);
      expect(html).toContain(`ph-${enlace.icono}`);
      expect(html).toContain(enlace.texto);
    }
  });

  it("sin enlaces no deja una lista vacía", () => {
    expect(renderToStaticMarkup(<PieGenerico ajustes={AJUSTES} />)).not.toContain("<ul");
  });
});

describe("el botón flotante", () => {
  it("lleva al WhatsApp del sitio, con un nombre para quien no ve el ícono", () => {
    const html = renderToStaticMarkup(<BotonFlotante ajustes={AJUSTES} />);

    expect(html).toContain('href="https://wa.me/5493704000001"');
    expect(html).toContain("ph-whatsapp-logo");
    expect(html).toMatch(/aria-label="[^"]+"/);
    expect(html).toContain("position:fixed");
  });
});
