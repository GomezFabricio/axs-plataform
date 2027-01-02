import type { Metadata, Viewport } from "next";
import type { Ajustes } from "@axs/cms-client";
import { esMoldeGenerico, type ClaveMoldeGenerico } from "@axs/cms-client/moldes";
import { jsonParaUnScript } from "@axs/secciones/json-para-un-script";
import { PALETAS, PALETA_LAPACHO, PALETA_NEUTRA, type PaletaDelCatalogo } from "@axs/secciones/paletas";
import { TEXTOS_DE_LA_APLICACION } from "./textosDeLaAplicacion";

/**
 * Lo que un sitio genérico dice de sí mismo al navegador y a los buscadores, todo desde los ajustes que manda el CMS (el
 * título, las descripciones, la dirección y las redes), como el sitio de Sabrina (`lib/metadatos.ts` de su sitio). La
 * aplicación no escribe ninguno.
 */

/**
 * Los valores de la paleta del sitio. Una clave del catálogo puede no tener valores todavía (una paleta reservada para un molde
 * que aún no la diseñó): no se dibuja con otra en su lugar, como `paletaDe` de Sabrina (D49).
 */
export function paletaDe(ajustes: Pick<Ajustes, "paleta">): PaletaDelCatalogo {
  const clave = ajustes.paleta;
  const paleta = Object.hasOwn(PALETAS, clave) ? PALETAS[clave] : undefined;
  if (paleta === undefined) throw new Error(`La paleta ${clave} todavía no tiene valores.`);
  return paleta;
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
 * Qué es, para schema.org, el dueño de un sitio de cada molde genérico: una persona en marca personal y una tienda en perfumes y en comercios
 * (D59 del molde de perfumerías). Un molde genérico nuevo sin su tipo no compila.
 */
export const TIPO_DE_DATOS_ESTRUCTURADOS: Readonly<Record<ClaveMoldeGenerico, "Person" | "Store">> = { marcaPersonal: "Person", perfumes: "Store", comercios: "Store" };

/**
 * El JSON-LD de la página: el tipo de su molde (una persona o una tienda), con su nombre, la descripción del pie y sus redes.
 * Un molde que no es genérico no llega a esta aplicación (`sitioGenerico`); si llegara, es una persona, como antes.
 */
export function datosEstructuradosDe({ nombre, pie, molde }: Ajustes) {
  return {
    "@context": "https://schema.org",
    "@type": esMoldeGenerico(molde) ? TIPO_DE_DATOS_ESTRUCTURADOS[molde] : "Person",
    name: nombre,
    description: pie.descripcion,
    sameAs: pie.enlaces.map((enlace) => enlace.url),
  };
}

/** Los datos estructurados listos para escribirlos dentro de `<script type="application/ld+json">` (D109 del proyecto 3). */
export function datosEstructuradosParaElScript(ajustes: Ajustes): string {
  return jsonParaUnScript(datosEstructuradosDe(ajustes));
}

/** Los metadatos del 404: su frase como título y que ningún buscador lo guarde. */
export const METADATOS_DEL_404: Metadata = {
  title: TEXTOS_DE_LA_APLICACION.noEncontrado,
  robots: { index: false, follow: false },
};

/** El color de la barra del navegador del 404: el fondo de su paleta. */
export const VIEWPORT_DEL_404: Viewport = { themeColor: PALETA_LAPACHO.fondo, width: "device-width", initialScale: 1 };

/**
 * Los metadatos de la página neutra de un sitio sin servicio (diseño de cobros, sección 18): el mensaje del CMS como título, nada del
 * sitio y que ningún buscador la guarde mientras dure la pausa (`noindex`, D61).
 */
export function metadatosSinServicio(mensaje: string): Metadata {
  return { title: mensaje, robots: { index: false } };
}

/** El color de la barra del navegador de la página neutra: el fondo de la paleta neutra. */
export const VIEWPORT_SIN_SERVICIO: Viewport = { themeColor: PALETA_NEUTRA.fondo, width: "device-width", initialScale: 1 };
