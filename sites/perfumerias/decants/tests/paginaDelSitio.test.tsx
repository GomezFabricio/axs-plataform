import { anclaDe } from "@axs/cms-client";
import { contenidoDibujable } from "@/tests/soporte/contenido";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";

/**
 * La página entera del sitio de decants a partir del contenido: la cabecera propia, el pie y el botón flotante genéricos del paquete y
 * las secciones en el orden del contenido. Se prueba con las secciones que el registro ya dibuja (`tests/soporte/contenido.ts`): las
 * tres exclusivas llegan con la tarea 15.
 */

const html = renderToStaticMarkup(<PaginaDelSitio sitio={contenidoDibujable} />);

describe("la página del sitio de decants", () => {
  it("dibuja cada sección del contenido, en su orden, cada una con su ancla", () => {
    const anclas = [...html.matchAll(/<section[^>]* id="([^"]+)"/g)].map((coincidencia) => coincidencia[1]);

    expect(anclas).toEqual(contenidoDibujable.secciones.map((seccion) => anclaDe(seccion.tipo)));
    expect(anclas).toEqual(expect.arrayContaining(["portada", "catalogo"]));
  });

  it("el pie dice que es una demo", () => {
    expect(html).toContain(contenidoDibujable.ajustes.pie.nota);
    expect(contenidoDibujable.ajustes.pie.nota).toContain("demostración");
  });

  it("lleva la cabecera propia, el pie y el botón flotante, con el WhatsApp del contenido", () => {
    expect(html).toContain("data-cabecera-decants");
    expect(html).toContain("<footer");
    expect(html).toContain(`wa.me/${contenidoDibujable.ajustes.datosDeContacto.whatsapp}`);
    expect(html.indexOf("data-cabecera-decants")).toBeLessThan(html.indexOf("<main"));
  });

  it("no dibuja ninguna sección de lujo: el sitio todavía no tiene material (tarea 17)", () => {
    expect(html).not.toContain("<video");
    expect(html).not.toContain("<canvas");
    expect(html).not.toContain("data-modo=");
  });

  it("antes de la explicación de «decant» no aparece la palabra: ni en la cabecera ni en la portada", () => {
    const sinHojas = html.replace(/<style[\s\S]*?<\/style>/g, "");
    const antes = sinHojas.slice(sinHojas.indexOf("<header"), sinHojas.indexOf('id="catalogo"'));

    expect(antes).toContain('id="portada"');
    expect(antes.replace(/<[^>]+>/g, " ").toLowerCase()).not.toContain("decant");
  });
});
