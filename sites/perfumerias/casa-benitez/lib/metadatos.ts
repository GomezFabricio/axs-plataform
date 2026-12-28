import type { Metadata, Viewport } from "next";
import type { Ajustes } from "@axs/cms-client";
import { jsonParaUnScript } from "@axs/secciones/json-para-un-script";
import { PALETA_CASA_BENITEZ_NOCHE, PALETA_CASA_BENITEZ_PIEDRA, PALETA_NEUTRA, type PaletaDelCatalogo } from "@axs/secciones/paletas";

// Copiado de `sites/influencers/sabrina/lib/metadatos.ts` (D36), con las paletas de la demo y el tipo de una tienda.

/**
 * Lo que el sitio dice de sí mismo al navegador y a los buscadores, todo desde los ajustes que manda el CMS (el título, las
 * descripciones, la dirección, el lugar y las redes). El sitio no escribe ninguno.
 */

/** Las paletas que dibuja la demo: las dos de su molde (`casaBenitez`). */
const PALETAS_DE_CASA_BENITEZ: Readonly<Record<"casaBenitezPiedra" | "casaBenitezNoche", PaletaDelCatalogo>> = {
  casaBenitezPiedra: PALETA_CASA_BENITEZ_PIEDRA,
  casaBenitezNoche: PALETA_CASA_BENITEZ_NOCHE,
};

/** Los valores de la paleta del sitio. Una clave que no es de la demo no se dibuja, aunque tenga valores en otro molde. */
export function paletaDe(ajustes: Pick<Ajustes, "paleta">): PaletaDelCatalogo {
  const clave = ajustes.paleta;
  if (!Object.hasOwn(PALETAS_DE_CASA_BENITEZ, clave)) throw new Error(`La paleta ${clave} no es de este sitio.`);
  return PALETAS_DE_CASA_BENITEZ[clave as keyof typeof PALETAS_DE_CASA_BENITEZ];
}

export function metadatosDe(ajustes: Ajustes): Metadata {
  const { seo, nombre, urlDelSitio } = ajustes;
  const descripcionAlCompartir = seo.descripcionAlCompartir ?? seo.descripcion;
  // La imagen del SEO es la que muestran WhatsApp y las redes al compartir el enlace; sin ella no se inventa ninguna.
  const imagenes =
    seo.imagen === null
      ? {}
      : {
          images: [
            {
              url: seo.imagen.url,
              alt: seo.imagen.textoAlternativo,
              ...(seo.imagen.ancho === undefined ? {} : { width: seo.imagen.ancho }),
              ...(seo.imagen.alto === undefined ? {} : { height: seo.imagen.alto }),
            },
          ],
        };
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
      ...imagenes,
    },
    twitter: { card: "summary_large_image", title: seo.titulo, description: descripcionAlCompartir, ...imagenes },
    robots: { index: true, follow: true },
  };
}

export function viewportDe(ajustes: Pick<Ajustes, "paleta">): Viewport {
  return { themeColor: paletaDe(ajustes).fondo, width: "device-width", initialScale: 1 };
}

/**
 * Los metadatos de la página neutra de un sitio sin servicio (diseño de cobros, sección 18): el mensaje del CMS como título, nada del
 * negocio y que ningún buscador la guarde mientras dure la pausa (`noindex`, D61).
 */
export function metadatosSinServicio(mensaje: string): Metadata {
  return { title: mensaje, robots: { index: false } };
}

/** El color de la barra del navegador de la página neutra: el fondo de la paleta neutra. */
export const VIEWPORT_SIN_SERVICIO: Viewport = { themeColor: PALETA_NEUTRA.fondo, width: "device-width", initialScale: 1 };

/** El JSON-LD de la página: una tienda (como los sitios de perfumes de la aplicación genérica, D59), dónde atiende y sus redes. */
export function datosEstructuradosDe({ nombre, pie, datosDeContacto }: Ajustes) {
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    name: nombre,
    description: pie.descripcion,
    areaServed: datosDeContacto.ubicacion,
    address: { "@type": "PostalAddress", addressLocality: datosDeContacto.localidad, addressCountry: datosDeContacto.codigoDePais },
    sameAs: pie.enlaces.map((enlace) => enlace.url),
  };
}

/**
 * Los datos estructurados listos para escribirlos dentro de `<script type="application/ld+json">`. Los textos vienen de los ajustes
 * que se editan en el panel: el escape (`jsonParaUnScript`, del paquete) evita que un `</script>` en la descripción del pie cierre el
 * script. Escapados, siguen siendo el mismo JSON para los buscadores.
 */
export function datosEstructuradosParaElScript(ajustes: Ajustes): string {
  return jsonParaUnScript(datosEstructuradosDe(ajustes));
}
