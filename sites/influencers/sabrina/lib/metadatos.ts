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

/** Lo que, dentro de un `<script>`, podría cerrarlo o cambiar cómo se lee, con su escape de JSON. */
const ESCAPES_DENTRO_DE_UN_SCRIPT: Readonly<Record<string, string>> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

/**
 * Los datos estructurados listos para escribirlos dentro de `<script type="application/ld+json">`. Los textos vienen de los
 * ajustes que se editan en el panel: un `</script>` en la descripción del pie cerraría el script y lo que sigue correría
 * como código en el navegador de quien mira, también en la vista previa del borrador. Escapados, siguen siendo el mismo
 * JSON para los buscadores.
 */
export function datosEstructuradosParaElScript(ajustes: Ajustes): string {
  return JSON.stringify(datosEstructuradosDe(ajustes)).replace(/[<>&\u2028\u2029]/g, (caracter) => ESCAPES_DENTRO_DE_UN_SCRIPT[caracter] ?? caracter);
}
