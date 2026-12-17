import type { Metadata, Viewport } from "next";
import type { Ajustes } from "@axs/cms-client";
import { PALETAS, type Paleta } from "@axs/secciones/paletas";

/**
 * Lo que el sitio dice de sí mismo al navegador y a los buscadores, todo desde los ajustes que manda el CMS
 * (el título, las descripciones, la dirección, el lugar y las redes). El sitio no escribe ninguno.
 */

/** Los valores de la paleta del sitio. Una clave reservada sin diseñar no tiene valores: no se dibuja. */
export function paletaDe(ajustes: Pick<Ajustes, "paleta">): Paleta {
  const paleta = PALETAS[ajustes.paleta];
  if (!paleta) throw new Error(`La paleta ${ajustes.paleta} todavía no tiene valores.`);
  return paleta;
}

export function metadatosDe(ajustes: Ajustes): Metadata {
  const { seo, nombre, urlDelSitio } = ajustes;
  const descripcionAlCompartir = seo.descripcionAlCompartir ?? seo.descripcion;
  return {
    ...(urlDelSitio === null ? {} : { metadataBase: new URL(urlDelSitio), alternates: { canonical: "/" } }),
    title: { default: seo.titulo, template: `%s · ${nombre}` },
    description: seo.descripcion,
    authors: [{ name: nombre }],
    openGraph: {
      type: "website",
      locale: "es_AR",
      ...(urlDelSitio === null ? {} : { url: urlDelSitio }),
      siteName: nombre,
      title: seo.titulo,
      description: descripcionAlCompartir,
    },
    twitter: { card: "summary_large_image", title: seo.titulo, description: descripcionAlCompartir },
    robots: { index: true, follow: true },
  };
}

export function viewportDe(ajustes: Pick<Ajustes, "paleta">): Viewport {
  return { themeColor: paletaDe(ajustes).fondo, width: "device-width", initialScale: 1 };
}

/** El JSON-LD de la página: el negocio, dónde atiende y sus redes. */
export function datosEstructuradosDe({ nombre, pie, datosDeContacto }: Ajustes) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: nombre,
    description: pie.descripcion,
    areaServed: datosDeContacto.ubicacion,
    address: { "@type": "PostalAddress", addressLocality: datosDeContacto.localidad, addressCountry: datosDeContacto.codigoDePais },
    sameAs: pie.enlaces.map((enlace) => enlace.url),
  };
}
