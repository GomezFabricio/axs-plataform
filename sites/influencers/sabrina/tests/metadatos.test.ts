import type { Ajustes } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { PALETA_SABRINA_ALTERNATIVA, PALETA_SABRINA_ROSA } from "@axs/secciones/paletas";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";
import { datosEstructuradosDe, metadatosDe, paletaDe, viewportDe } from "@/lib/metadatos";

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;

describe("metadatos desde los ajustes", () => {
  it("el título, la plantilla y la descripción salen del SEO y del nombre del sitio", () => {
    const metadatos = metadatosDe(AJUSTES);

    expect(metadatos.title).toEqual({ default: AJUSTES.seo.titulo, template: "%s · Sabrina Báez" });
    expect(metadatos.description).toBe(AJUSTES.seo.descripcion);
  });

  it("Open Graph y Twitter usan la descripción para compartir", () => {
    const metadatos = metadatosDe(AJUSTES);

    expect(metadatos.openGraph).toMatchObject({ title: AJUSTES.seo.titulo, description: AJUSTES.seo.descripcionAlCompartir, siteName: "Sabrina Báez", url: AJUSTES.urlDelSitio });
    expect(metadatos.twitter).toMatchObject({ title: AJUSTES.seo.titulo, description: AJUSTES.seo.descripcionAlCompartir });
  });

  it("sin descripción para compartir se comparte la de la página", () => {
    const metadatos = metadatosDe({ ...AJUSTES, seo: { ...AJUSTES.seo, descripcionAlCompartir: null } });

    expect(metadatos.openGraph).toMatchObject({ description: AJUSTES.seo.descripcion });
    expect(metadatos.twitter).toMatchObject({ description: AJUSTES.seo.descripcion });
  });

  it("la dirección del sitio fija la base y el canónico", () => {
    const metadatos = metadatosDe(AJUSTES);

    expect(String(metadatos.metadataBase)).toBe("https://sabrinabaez.com.ar/");
    expect(metadatos.alternates).toEqual({ canonical: "/" });
  });

  it("sin dirección del sitio no hay base ni canónico", () => {
    const metadatos = metadatosDe({ ...AJUSTES, urlDelSitio: null });

    expect(metadatos.metadataBase).toBeUndefined();
    expect(metadatos.alternates).toBeUndefined();
    expect(metadatos.openGraph).not.toHaveProperty("url");
  });

  it("no lleva palabras clave: no se ven", () => {
    expect(metadatosDe(AJUSTES)).not.toHaveProperty("keywords");
  });

  it("el color de la barra del navegador sale de la paleta del sitio", () => {
    expect(viewportDe(AJUSTES).themeColor).toBe(PALETA_SABRINA_ROSA.fondo);
  });

  it("una paleta que no es de Sabrina no se dibuja", () => {
    // Sus exclusivas piden los 76 tokens y una paleta de otro molde trae solo los del catálogo. Hoy toda paleta del
    // catálogo es de Sabrina: se prueba con una clave inventada.
    expect(() => paletaDe({ ...AJUSTES, paleta: "paletaDeOtroMolde" as Ajustes["paleta"] })).toThrow("La paleta paletaDeOtroMolde no es de este sitio.");
    expect(() => paletaDe({ ...AJUSTES, paleta: "toString" as Ajustes["paleta"] })).toThrow("La paleta toString no es de este sitio.");
  });

  it("la paleta alternativa se dibuja con sus valores, y su fondo es el color de la barra", () => {
    const alternativa = { ...AJUSTES, paleta: "sabrinaAlternativa" } as const;

    expect(paletaDe(alternativa)).toBe(PALETA_SABRINA_ALTERNATIVA);
    expect(viewportDe(alternativa).themeColor).toBe(PALETA_SABRINA_ALTERNATIVA.fondo);
  });
});

describe("datos estructurados", () => {
  it("el nombre, la descripción, la zona y las redes salen de los ajustes", () => {
    expect(datosEstructuradosDe(AJUSTES)).toEqual({
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      name: "Sabrina Báez",
      description: AJUSTES.pie.descripcion,
      areaServed: "Formosa, Argentina",
      address: { "@type": "PostalAddress", addressLocality: "Formosa", addressCountry: "AR" },
      sameAs: AJUSTES.pie.enlaces.map((enlace) => enlace.url),
    });
  });
});

describe("los datos estructurados en la página", () => {
  const APERTURA = '<script type="application/ld+json">';

  /** Lo que la página escribe dentro del script de los datos estructurados, tal cual. */
  function scriptDe(ajustes: Ajustes): { html: string; script: string } {
    const html = renderToStaticMarkup(createElement(PaginaDelSitio, { sitio: { ...contenidoDeSabrina, ajustes } }));
    const desde = html.indexOf(APERTURA) + APERTURA.length;
    return { html, script: html.slice(desde, html.indexOf("</script>", desde)) };
  }

  it("un texto con </script> no cierra el script: lo que podría cortarlo va escapado y el JSON dice lo mismo", () => {
    // Lo escribe en el pie quien edita el sitio: el borrador se dibuja en el navegador de quien lo revisa.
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
