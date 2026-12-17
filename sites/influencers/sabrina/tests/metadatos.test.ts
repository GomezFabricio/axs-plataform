import type { Ajustes } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { PALETA_SABRINA_ALTERNATIVA, PALETA_SABRINA_ROSA } from "@axs/secciones/paletas";
import { describe, expect, it } from "vitest";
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

  it("una paleta sin valores no se dibuja", () => {
    // Toda paleta del catálogo de hoy tiene valores: se prueba con una clave inventada.
    expect(() => paletaDe({ ...AJUSTES, paleta: "paletaSinValores" as Ajustes["paleta"] })).toThrow("paletaSinValores");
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
