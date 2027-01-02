import type { Ajustes } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Cabecera } from "@/components/Cabecera";

/**
 * La cabecera del sitio (sección 14 del diseño, D30): el comportamiento de `CabeceraGenerica` (en el flujo de la página, sin menú, el
 * botón de la cabecera a la derecha) con un logotipo propio. Sin logo cargado dibuja el nombre en la fuente de los títulos, con la
 * gota final como un círculo en el acento y, debajo, el descriptor del pie; con logo, dibuja la imagen.
 */

const AJUSTES: Ajustes = contenidoDeDecants.ajustes;
const CON_LOGO: Ajustes = {
  ...AJUSTES,
  cabecera: { ...AJUSTES.cabecera, logo: { url: "http://cms.test/media/logo.png", textoAlternativo: "Logo del negocio" } },
};

const dibujar = (ajustes: Ajustes): string => renderToStaticMarkup(<Cabecera ajustes={ajustes} />);
const sinEtiquetas = (html: string): string => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("la cabecera del sitio de decants", () => {
  it("sin logo, escribe el nombre con la gota y el descriptor del pie", () => {
    const html = dibujar(AJUSTES);
    const logotipo = /<[^>]*data-logotipo[^>]*>([\s\S]*?)<\/[a-z]+>\s*<\/[a-z]+>/.exec(html);

    expect(html).not.toContain("<img");
    expect(html).toContain(AJUSTES.nombre);
    expect(html).toMatch(/data-gota=""[^>]*aria-hidden="true"/);
    expect(html).toContain("var(--acento)");
    expect(html).toMatch(/data-descriptor=""[^>]*>[^<]*Perfumes para probar/);
    expect(html).toContain(AJUSTES.pie.descripcion);
    expect(logotipo).not.toBeNull();
  });

  it("el nombre va en la fuente de los títulos y en el acento de texto; el descriptor, en la secundaria y en mayúsculas", () => {
    const html = dibujar(AJUSTES);

    expect(html).toMatch(/data-nombre=""[^>]*font-family:var\(--fuente-titulos\)/);
    expect(html).toMatch(/data-nombre=""[^>]*color:var\(--acento-texto\)/);
    expect(html).toMatch(/data-descriptor=""[^>]*color:var\(--texto-secundario\)/);
    expect(html).toMatch(/data-descriptor=""[^>]*text-transform:uppercase/);
  });

  it("el descriptor parte sus líneas balanceadas: a 390 px no deja el punto medio colgando al final de la primera línea", () => {
    expect(dibujar(AJUSTES)).toMatch(/data-descriptor=""[^>]*text-wrap:balance/);
  });

  it("con logo, dibuja la imagen con su texto alternativo y no el nombre ni la gota", () => {
    const html = dibujar(CON_LOGO);

    expect(html).toContain('src="http://cms.test/media/logo.png"');
    expect(html).toContain('alt="Logo del negocio"');
    expect(html).not.toContain("data-gota");
    expect(html).not.toContain("data-descriptor");
    expect(sinEtiquetas(html)).not.toContain(AJUSTES.nombre);
  });

  it("cambiar el nombre en los ajustes cambia el logotipo", () => {
    const otro = dibujar({ ...AJUSTES, nombre: "Otro Nombre" });

    expect(otro).toContain("Otro Nombre");
    expect(otro).not.toContain(AJUSTES.nombre);
  });

  it("cambiar el descriptor del pie cambia lo que va debajo del nombre", () => {
    const otro = dibujar({ ...AJUSTES, pie: { ...AJUSTES.pie, descripcion: "Una frase del pie" } });

    expect(otro).toMatch(/data-descriptor=""[^>]*>Una frase del pie</);
  });

  it("lleva el botón de la cabecera, en el flujo de la página y sin menú", () => {
    const html = dibujar(AJUSTES);

    expect(html).toContain("<header");
    expect(html).toContain(AJUSTES.cabecera.boton.texto);
    expect(html).toContain("wa.me/");
    expect(html).not.toContain("<nav");
    expect(html).not.toMatch(/position:\s*(fixed|sticky)/);
  });

  it("un nombre largo no se corta con puntos suspensivos ni con overflow: baja de tamaño", () => {
    const largo = dibujar({ ...AJUSTES, nombre: "N".repeat(30) });
    const corto = dibujar(AJUSTES);
    const tamano = (html: string) => /data-nombre=""[^>]*font-size:([^;"]+)/.exec(html)?.[1];

    expect(tamano(largo)).toBeDefined();
    expect(tamano(largo)).not.toBe(tamano(corto));
    expect(largo).not.toContain("text-overflow:ellipsis");
    expect(largo).not.toMatch(/overflow:\s*hidden/);
  });
});
