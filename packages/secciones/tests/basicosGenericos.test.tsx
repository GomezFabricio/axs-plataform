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
    expect(html).toContain("-webkit-line-clamp:2");
    // Un nombre largo baja hasta 16 px en el celular; uno corto, como el de Rocío, sigue con el tamaño de siempre.
    expect(html).toContain("font-size:clamp(16px,2.2vw,26px)");
    expect(renderToStaticMarkup(<CabeceraGenerica ajustes={AJUSTES} />)).toContain("font-size:clamp(20px,2.2vw,26px)");
    // El botón no se achica: el nombre toma lo que queda.
    expect(html).toMatch(/<a[^>]*data-boton-de-accion[^>]*style="[^"]*flex-shrink:0/);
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
