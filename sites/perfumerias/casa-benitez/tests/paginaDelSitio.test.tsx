import { anclaDe } from "@axs/cms-client";
import { contenidoDeCasaBenitez } from "@axs/cms-client/fixtures";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";

/**
 * La página entera de la demo a partir del contenido (diseño, sección 11): la cabecera, el pie y el botón flotante genéricos del
 * paquete (la demo no tiene exclusivas) y las secciones en el orden del contenido, con las dos de lujo en su versión estática.
 */

const html = renderToStaticMarkup(<PaginaDelSitio sitio={contenidoDeCasaBenitez} />);

describe("la página de Casa Benítez", () => {
  it("dibuja cada sección del contenido, en su orden", () => {
    const anclas = [...html.matchAll(/<section[^>]* id="([^"]+)"/g)].map((coincidencia) => coincidencia[1]);

    expect(anclas).toEqual(contenidoDeCasaBenitez.secciones.map((seccion) => anclaDe(seccion.tipo)));
  });

  it("el pie dice que es una demo", () => {
    expect(html).toContain("Sitio de demostración de Axs. Casa Benítez es una perfumería inventada.");
  });

  it("lleva la cabecera, el pie y el botón flotante, con el WhatsApp del contenido", () => {
    expect(html).toContain("<header");
    expect(html).toContain("<footer");
    expect(html).toContain(`wa.me/${contenidoDeCasaBenitez.ajustes.datosDeContacto.whatsapp}`);
  });

  it("sin material, las dos secciones de lujo salen en su versión estática, sin videos ni lienzo", () => {
    expect(html).toContain('data-modo="estatica"');
    expect(html).not.toContain("<video");
    expect(html).not.toContain("<canvas");
  });
});
