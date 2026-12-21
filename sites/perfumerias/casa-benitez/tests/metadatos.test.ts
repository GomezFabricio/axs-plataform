import type { Ajustes } from "@axs/cms-client";
import { contenidoDeCasaBenitez } from "@axs/cms-client/fixtures";
import { PALETA_CASA_BENITEZ_NOCHE, PALETA_CASA_BENITEZ_PIEDRA, PALETA_LAPACHO } from "@axs/secciones/paletas";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";
import { datosEstructuradosDe, metadatosDe, paletaDe, viewportDe } from "@/lib/metadatos";

// Copiado de `sites/influencers/sabrina/tests/metadatos.test.ts` (D36), con las paletas de la demo y el tipo de una tienda.

const AJUSTES: Ajustes = contenidoDeCasaBenitez.ajustes;
const CON_DIRECCION: Ajustes = { ...AJUSTES, urlDelSitio: "https://casabenitez.axs.com.ar" };

describe("metadatos desde los ajustes", () => {
  it("el título, la plantilla y la descripción salen del SEO y del nombre del sitio", () => {
    const metadatos = metadatosDe(AJUSTES);

    expect(metadatos.title).toEqual({ default: AJUSTES.seo.titulo, template: "%s · Casa Benítez" });
    expect(metadatos.description).toBe(AJUSTES.seo.descripcion);
  });

  it("sin descripción para compartir se comparte la de la página", () => {
    const metadatos = metadatosDe(AJUSTES);

    expect(metadatos.openGraph).toMatchObject({ title: AJUSTES.seo.titulo, description: AJUSTES.seo.descripcion, siteName: "Casa Benítez" });
    expect(metadatos.twitter).toMatchObject({ description: AJUSTES.seo.descripcion });
  });

  it("con descripción para compartir, Open Graph y Twitter usan esa", () => {
    const metadatos = metadatosDe({ ...AJUSTES, seo: { ...AJUSTES.seo, descripcionAlCompartir: "Para compartir" } });

    expect(metadatos.openGraph).toMatchObject({ description: "Para compartir" });
    expect(metadatos.twitter).toMatchObject({ description: "Para compartir" });
  });

  it("la dirección del sitio fija la base y el canónico; sin dirección no hay ninguno", () => {
    const conDireccion = metadatosDe(CON_DIRECCION);
    expect(String(conDireccion.metadataBase)).toBe("https://casabenitez.axs.com.ar/");
    expect(conDireccion.alternates).toEqual({ canonical: "/" });

    const sinDireccion = metadatosDe(AJUSTES);
    expect(sinDireccion.metadataBase).toBeUndefined();
    expect(sinDireccion.alternates).toBeUndefined();
    expect(sinDireccion.openGraph).not.toHaveProperty("url");
  });

  it("el color de la barra del navegador sale de la paleta del sitio", () => {
    expect(viewportDe(AJUSTES).themeColor).toBe(PALETA_CASA_BENITEZ_PIEDRA.fondo);
    expect(viewportDe({ paleta: "casaBenitezNoche" }).themeColor).toBe(PALETA_CASA_BENITEZ_NOCHE.fondo);
  });

  it("solo dibuja las paletas de la demo: una de otro molde, aunque tenga valores, no", () => {
    expect(paletaDe({ paleta: "casaBenitezPiedra" })).toBe(PALETA_CASA_BENITEZ_PIEDRA);
    expect(paletaDe({ paleta: "casaBenitezNoche" })).toBe(PALETA_CASA_BENITEZ_NOCHE);
    expect(PALETA_LAPACHO).toBeDefined();
    expect(() => paletaDe({ paleta: "lapacho" })).toThrow("La paleta lapacho no es de este sitio.");
    expect(() => paletaDe({ paleta: "toString" as Ajustes["paleta"] })).toThrow("La paleta toString no es de este sitio.");
  });
});

describe("datos estructurados", () => {
  it("una tienda: el nombre, la descripción, la ciudad y las redes salen de los ajustes", () => {
    expect(datosEstructuradosDe(AJUSTES)).toEqual({
      "@context": "https://schema.org",
      "@type": "Store",
      name: "Casa Benítez",
      description: AJUSTES.pie.descripcion,
      areaServed: "Centro de Formosa",
      address: { "@type": "PostalAddress", addressLocality: "Formosa", addressCountry: "AR" },
      sameAs: [],
    });
  });
});

describe("los datos estructurados en la página", () => {
  const APERTURA = '<script type="application/ld+json">';

  function scriptDe(ajustes: Ajustes): { html: string; script: string } {
    const html = renderToStaticMarkup(createElement(PaginaDelSitio, { sitio: { ...contenidoDeCasaBenitez, ajustes } }));
    const desde = html.indexOf(APERTURA) + APERTURA.length;
    return { html, script: html.slice(desde, html.indexOf("</script>", desde)) };
  }

  it("un texto con </script> no cierra el script: lo que podría cortarlo va escapado y el JSON dice lo mismo", () => {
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
