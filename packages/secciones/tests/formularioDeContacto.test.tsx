import type { Ajustes, Seccion, SeccionDeContacto } from "@axs/cms-client";
import { contenidoDeSabrina, seccionesDeMuestra } from "@axs/cms-client/fixtures";
import { Window } from "happy-dom";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Formulario } from "../src/catalogo/contacto/Formulario";

/**
 * El formulario de contacto del catálogo (genéricos, Sabrina y decants) con el JavaScript apagado, o antes de hidratar: abre el WhatsApp
 * del sitio solo con JavaScript, así que sin él no puede mandar lo escrito. Lo que sí no puede hacer es poner el nombre, el contacto y el
 * mensaje en la dirección (el historial, los registros del servidor y del proxy): se manda por POST a la misma página, y un `<noscript>`
 * ofrece el WhatsApp del sitio con el texto del CMS.
 */

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;
const CONTACTO = (contenidoDeSabrina.secciones.find((una: Seccion): una is SeccionDeContacto => una.tipo === "contacto") ??
  (seccionesDeMuestra as Record<string, Seccion>).contacto) as SeccionDeContacto;

function dibujar(): { html: string; documento: Document } {
  const html = renderToStaticMarkup(<Formulario seccion={CONTACTO} ajustes={AJUSTES} />);
  const { DOMParser } = new Window();
  return { html, documento: new DOMParser().parseFromString(html, "text/html") as unknown as Document };
}

describe("el formulario de contacto del catálogo sin JavaScript", () => {
  it("se manda por POST, así lo escrito nunca va en la dirección", () => {
    const formulario = dibujar().documento.querySelector("form");

    expect(formulario?.getAttribute("method")).toBe("post");
    // Sin `action`: vuelve a la misma página, que no lee nada de lo mandado.
    expect(formulario?.hasAttribute("action")).toBe(false);
  });

  it("un <noscript> ofrece el WhatsApp del sitio con el texto del enlace de la confirmación, del CMS", () => {
    const { html } = dibujar();
    const sinJavaScript = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? "";

    expect(sinJavaScript).toContain(`href="https://wa.me/${AJUSTES.datosDeContacto.whatsapp}"`);
    expect(sinJavaScript).toContain(CONTACTO.confirmacion.textoDelEnlace);
  });
});
