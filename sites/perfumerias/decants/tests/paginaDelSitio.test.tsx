import { anclaDe } from "@axs/cms-client";
import { contenidoDibujableDeDecants as contenidoDeDecants } from "./soporte/contenidoDibujable";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";
import { estrellaDeDecants, pasarelaDeDecants } from "./soporte/lujo";

/**
 * La página entera del sitio de decants a partir del contenido de muestra: la cabecera propia, el pie y el botón flotante genéricos del
 * paquete y las secciones en el orden del contenido, las tres exclusivas incluidas.
 */

const html = renderToStaticMarkup(<PaginaDelSitio sitio={contenidoDeDecants} />);

describe("la página del sitio de decants", () => {
  it("dibuja cada sección del contenido, en su orden, cada una con su ancla", () => {
    const anclas = [...html.matchAll(/<section[^>]* id="([^"]+)"/g)].map((coincidencia) => coincidencia[1]);

    expect(anclas).toEqual(contenidoDeDecants.secciones.map((seccion) => anclaDe(seccion.tipo)));
    expect(anclas).toEqual(expect.arrayContaining(["portada", "catalogo"]));
  });

  it("el pie lleva la nota del contenido (la del sitio de muestra aclara que es una demostración)", () => {
    expect(html).toContain(contenidoDeDecants.ajustes.pie.nota);
    expect(contenidoDeDecants.ajustes.pie.nota).toContain("demostración");
  });

  it("lleva la cabecera propia, el pie y el botón flotante, con el WhatsApp del contenido", () => {
    expect(html).toContain("data-cabecera-decants");
    expect(html).toContain("<footer");
    expect(html).toContain(`wa.me/${contenidoDeDecants.ajustes.datosDeContacto.whatsapp}`);
    expect(html.indexOf("data-cabecera-decants")).toBeLessThan(html.indexOf("<main"));
  });

  it("no dibuja ninguna sección de lujo: el contenido no trae la pasarela y el sitio todavía no tiene material (tarea 18)", () => {
    expect(html).not.toContain("<video");
    expect(html).not.toContain("<canvas");
    expect(html).not.toContain("data-modo=");
  });

  it("con la pasarela y el producto estrella que ofrece el molde, y el manifiesto vacío, las dos salen en su versión estática (D4 del rediseño)", () => {
    const secciones = [...contenidoDeDecants.secciones];
    secciones.splice(2, 0, pasarelaDeDecants());
    secciones.splice(4, 0, estrellaDeDecants());
    const conLujo = renderToStaticMarkup(<PaginaDelSitio sitio={{ ...contenidoDeDecants, secciones }} />);
    const anclas = [...conLujo.matchAll(/<section[^>]* id="([^"]+)"/g)].map((coincidencia) => coincidencia[1]);

    expect(anclas).toEqual(secciones.map((seccion) => anclaDe(seccion.tipo)));
    expect([...conLujo.matchAll(/data-modo="([^"]+)"/g)].map((coincidencia) => coincidencia[1])).toEqual(["estatica", "estatica"]);
    expect(conLujo).not.toContain("<video");
    expect(conLujo).not.toContain("<canvas");
    for (const { producto } of pasarelaDeDecants().diapositivas) expect(conLujo).toContain(producto.nombre);
  });

  it("antes de «Qué es un decant» no aparece la palabra: ni en la cabecera ni en la portada, y esa sección la explica", () => {
    const sinHojas = html.replace(/<style[\s\S]*?<\/style>/g, "");
    const visible = (fragmento: string) => fragmento.replace(/<[^>]+>/g, " ").toLowerCase();
    const comienzoDeLaExplicacion = sinHojas.indexOf('id="queEs"');
    const antes = sinHojas.slice(sinHojas.indexOf("<header"), comienzoDeLaExplicacion);
    const laExplicacion = sinHojas.slice(comienzoDeLaExplicacion, sinHojas.indexOf('id="catalogo"'));

    expect(comienzoDeLaExplicacion).toBeGreaterThan(0);
    expect(antes).toContain('id="portada"');
    // El nombre del sitio lo pone el cliente y puede llevar la palabra (hoy es «Decants», D5 del rediseño): se descuenta.
    expect(visible(antes).replaceAll(contenidoDeDecants.ajustes.nombre.toLowerCase(), "")).not.toContain("decant");
    // La primera vez que aparece, se explica: la sección que sigue a la portada es la que lo define.
    expect(visible(laExplicacion)).toContain("decant");
    // Y dentro de esa sección la primera aparición, contando el `alt` de la foto, es la del título (que va con la explicación):
    // la foto no se lee antes. El sitio de muestra no lleva leyenda (v5): el orden de la leyenda lo prueba `exclusivas.test.tsx`.
    const primera = laExplicacion.toLowerCase().indexOf("decant");
    expect(primera).toBeGreaterThan(laExplicacion.indexOf("<h2"));
    expect(primera).toBeLessThan(laExplicacion.indexOf("</h2>"));
    expect(laExplicacion.indexOf("<h2")).toBeLessThan(laExplicacion.indexOf("<img"));
    expect(visible(laExplicacion)).toContain(contenidoDeDecants.secciones.find((seccion) => seccion.tipo === "decantsQueEs")!.titulo.toLowerCase());
  });

  it("«Qué es un decant» va segunda, justo después de la portada", () => {
    const anclas = [...html.matchAll(/<section[^>]* id="([^"]+)"/g)].map((coincidencia) => coincidencia[1]);

    expect(anclas.slice(0, 2)).toEqual(["portada", "queEs"]);
  });
});
