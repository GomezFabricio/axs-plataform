import type { Ajustes } from "@axs/cms-client";
import { contenidoDeAcosta, contenidoDeCostanera, contenidoDeRocio } from "@axs/cms-client/fixtures";
import { PALETAS, PALETA_LAPACHO } from "@axs/secciones/paletas";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaginaGenerica } from "@/components/PaginaGenerica";
import { datosEstructuradosDe, metadatosDe, paletaDe, viewportDe } from "@/lib/metadatos";
import { PALETA_SIN_VALORES, conLaPaletaSinValores } from "./soporte/paletaSinValores";

/**
 * Lo que un sitio genérico dice de sí mismo al navegador y a los buscadores: todo desde los ajustes que manda el CMS, como
 * el sitio de Sabrina. Los datos estructurados son de una persona o de una tienda, según el molde (D59 del molde de perfumerías), y se escriben con
 * `jsonParaUnScript` (D109 del proyecto 3, DP15).
 */

const AJUSTES: Ajustes = { ...contenidoDeRocio.ajustes, urlDelSitio: "https://rocio-villalba.sitios.axs.test" };

describe("metadatos desde los ajustes", () => {
  it("el título, la plantilla y la descripción salen del SEO y del nombre del sitio", () => {
    const metadatos = metadatosDe(AJUSTES);

    expect(metadatos.title).toEqual({ default: AJUSTES.seo.titulo, template: "%s · Rocío Villalba" });
    expect(metadatos.description).toBe(AJUSTES.seo.descripcion);
  });

  it("Open Graph y Twitter usan la descripción para compartir, o la de la página si no hay", () => {
    const conDescripcion = metadatosDe({ ...AJUSTES, seo: { ...AJUSTES.seo, descripcionAlCompartir: "Para compartir" } });
    expect(conDescripcion.openGraph).toMatchObject({ title: AJUSTES.seo.titulo, description: "Para compartir", siteName: "Rocío Villalba", url: AJUSTES.urlDelSitio });
    expect(conDescripcion.twitter).toMatchObject({ description: "Para compartir" });

    expect(metadatosDe(AJUSTES).openGraph).toMatchObject({ description: AJUSTES.seo.descripcion });
  });

  it("la dirección del sitio fija la base y el canónico; sin dirección no hay ninguno", () => {
    const metadatos = metadatosDe(AJUSTES);
    expect(String(metadatos.metadataBase)).toBe("https://rocio-villalba.sitios.axs.test/");
    expect(metadatos.alternates).toEqual({ canonical: "/" });

    const sinDireccion = metadatosDe({ ...AJUSTES, urlDelSitio: null });
    expect(sinDireccion.metadataBase).toBeUndefined();
    expect(sinDireccion.alternates).toBeUndefined();
    expect(sinDireccion.openGraph).not.toHaveProperty("url");
  });

  it("el color de la barra del navegador sale de la paleta del sitio", () => {
    expect(viewportDe(AJUSTES).themeColor).toBe(PALETA_LAPACHO.fondo);
  });

  it("una paleta sin valores no se dibuja", async () => {
    // Una clave del catálogo sin valores (la de prueba, `soporte/paletaSinValores.ts`); `toString` no es una clave.
    await conLaPaletaSinValores(() => {
      expect(Object.hasOwn(PALETAS, PALETA_SIN_VALORES)).toBe(false);
      expect(() => paletaDe({ paleta: PALETA_SIN_VALORES })).toThrow(`La paleta ${PALETA_SIN_VALORES} todavía no tiene valores.`);
    });
    expect(() => paletaDe({ paleta: "toString" as Ajustes["paleta"] })).toThrow("La paleta toString todavía no tiene valores.");
    // Al terminar la prueba, la paleta vuelve a tener sus valores.
    expect(paletaDe({ paleta: PALETA_SIN_VALORES })).toBe(PALETAS[PALETA_SIN_VALORES]);
  });
});

describe("datos estructurados", () => {
  it("son de una persona: el nombre, la descripción del pie y las redes", () => {
    const conRedes: Ajustes = {
      ...AJUSTES,
      pie: { ...AJUSTES.pie, enlaces: [{ texto: "Instagram", icono: "instagram-logo", url: "https://example.com/rocio/instagram" }] },
    };

    expect(datosEstructuradosDe(conRedes)).toEqual({
      "@context": "https://schema.org",
      "@type": "Person",
      name: "Rocío Villalba",
      description: AJUSTES.pie.descripcion,
      sameAs: ["https://example.com/rocio/instagram"],
    });
  });
});

describe("el tipo de los datos estructurados sale del molde", () => {
  it("una perfumería es una tienda (Store) y una marca personal, una persona (Person)", () => {
    // Revisión de la tarea 8 del molde de perfumerías (D59): el sitio de muestra de perfumes decía `Person`.
    const deAcosta = datosEstructuradosDe(contenidoDeAcosta.ajustes);
    expect(deAcosta).toEqual({
      "@context": "https://schema.org",
      "@type": "Store",
      name: "Perfumería Acosta",
      description: contenidoDeAcosta.ajustes.pie.descripcion,
      sameAs: [],
    });
    expect(datosEstructuradosDe(AJUSTES)["@type"]).toBe("Person");
    // Y la página lo escribe así.
    const html = renderToStaticMarkup(createElement(PaginaGenerica, { sitio: { ...contenidoDeAcosta, secciones: [] } }));
    expect(html).toContain('"@type":"Store"');
  });
});

describe("el tipo de los datos estructurados de un comercio", () => {
  it("un comercio se describe como Store", () => {
    expect(datosEstructuradosDe(contenidoDeCostanera.ajustes)).toEqual({
      "@context": "https://schema.org",
      "@type": "Store",
      name: "Tienda Costanera",
      description: contenidoDeCostanera.ajustes.pie.descripcion,
      sameAs: [],
    });
    const html = renderToStaticMarkup(createElement(PaginaGenerica, { sitio: { ...contenidoDeCostanera, secciones: [] } }));
    expect(html).toContain('"@type":"Store"');
  });
});

describe("los datos estructurados en la página", () => {
  const APERTURA = '<script type="application/ld+json">';

  function scriptDe(ajustes: Ajustes): { html: string; script: string } {
    const html = renderToStaticMarkup(createElement(PaginaGenerica, { sitio: { ...contenidoDeRocio, ajustes } }));
    const desde = html.indexOf(APERTURA) + APERTURA.length;
    return { html, script: html.slice(desde, html.indexOf("</script>", desde)) };
  }

  it("una descripción con </script> no cierra el script", () => {
    const descripcion = 'Hola</script><script>alert("hola")</script> <!-- & chau\u2028\u2029';
    const ajustes: Ajustes = { ...AJUSTES, pie: { ...AJUSTES.pie, descripcion } };

    const { html, script } = scriptDe(ajustes);

    expect(html).not.toContain("</script><script>");
    expect(script).not.toMatch(/[<>&\u2028\u2029]/);
    expect(JSON.parse(script)).toEqual(datosEstructuradosDe(ajustes));
  });

  it("sin esos caracteres el script es el JSON de siempre", () => {
    expect(scriptDe(AJUSTES).script).toBe(JSON.stringify(datosEstructuradosDe(AJUSTES)));
  });
});

describe("la imagen al compartir", () => {
  const IMAGEN = { url: "https://cms.axs.test/api/medios/file/portada.jpg", textoAlternativo: "La portada del sitio", ancho: 2000, alto: 1050 };

  it("la imagen del SEO va en Open Graph y en Twitter, con su texto alternativo y su tamaño", () => {
    const metadatos = metadatosDe({ ...AJUSTES, seo: { ...AJUSTES.seo, imagen: IMAGEN } });
    const esperada = [{ url: IMAGEN.url, alt: IMAGEN.textoAlternativo, width: 2000, height: 1050 }];

    expect(metadatos.openGraph).toMatchObject({ images: esperada });
    expect(metadatos.twitter).toMatchObject({ card: "summary_large_image", images: esperada });
  });

  it("sin imagen del SEO no se inventa ninguna", () => {
    const metadatos = metadatosDe({ ...AJUSTES, seo: { ...AJUSTES.seo, imagen: null } });

    expect(metadatos.openGraph).not.toHaveProperty("images");
    expect(metadatos.twitter).not.toHaveProperty("images");
  });
});
