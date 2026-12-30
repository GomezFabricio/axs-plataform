import type { Metadata, Viewport } from "next";
import type { Ajustes, Medio, PreciosPublicos } from "@axs/cms-client";
import { jsonParaUnScript } from "@axs/secciones/json-para-un-script";
import { PALETA_AXS_DIA, PALETA_AXS_NOCHE, PALETA_NEUTRA, type PaletaDelCatalogo } from "@axs/secciones/paletas";
import { tieneArchivo, type LecturaDeLaVidriera } from "./contenido";
import { direccionDelSitio, sePuedeIndexar } from "./sitio";

// El patrón de `sites/perfumerias/decants/lib/metadatos.ts` (sección 16 del diseño), con las paletas de la vidriera, la dirección de
// `URL_DEL_SITIO_DE_AXS` (D44) y una sola función para las páginas, que recibe la lectura y no los ajustes (D51, D64).

/** Las paletas que dibuja la vidriera: las dos de su molde (`axs`), que Axs elige en el panel (D35). */
const PALETAS_DE_LA_VIDRIERA: Readonly<Record<"axsDia" | "axsNoche", PaletaDelCatalogo>> = {
  axsDia: PALETA_AXS_DIA,
  axsNoche: PALETA_AXS_NOCHE,
};

/** Los valores de la paleta de la vidriera. Una clave que no es de su molde no se dibuja, aunque tenga valores en otro. */
export function paletaDe(ajustes: Pick<Ajustes, "paleta">): PaletaDelCatalogo {
  const clave = ajustes.paleta;
  if (!Object.hasOwn(PALETAS_DE_LA_VIDRIERA, clave)) throw new Error(`La paleta ${clave} no es de la vidriera de Axs.`);
  return PALETAS_DE_LA_VIDRIERA[clave as keyof typeof PALETAS_DE_LA_VIDRIERA];
}

/** El color de la barra del navegador: el fondo de la paleta elegida. */
export function viewportDe(ajustes: Pick<Ajustes, "paleta">): Viewport {
  return { themeColor: paletaDe(ajustes).fondo, width: "device-width", initialScale: 1 };
}

/** El color de la barra de la página neutra (el sitio sin servicio). */
export const VIEWPORT_SIN_SERVICIO: Viewport = { themeColor: PALETA_NEUTRA.fondo, width: "device-width", initialScale: 1 };

/** Lo que una página de la vidriera dice de sí misma: los datos del `seo` de su sección (sección 16) y su ruta. */
export interface DatosDeLaPagina {
  titulo: string;
  descripcion: string;
  imagen: Medio | null;
  ruta: string;
}

/** El origen público del CMS (`NEXT_PUBLIC_URL_DEL_CMS`, el de `serverURL` de Payload): el único del que sale una imagen para compartir. */
function origenPublicoDelCms(): string | null {
  const escrita = process.env.NEXT_PUBLIC_URL_DEL_CMS;
  if (!escrita) return null;
  try {
    const { protocol, origin } = new URL(escrita);
    return protocol === "https:" ? origin : null;
  } catch {
    return null;
  }
}

/**
 * La imagen para compartir (D42): la de la página o, si no vale, la de los ajustes. Vale solo una dirección `https://` absoluta del
 * origen público del CMS, con su ancho y su alto: una relativa se resolvería contra el dominio de la vidriera y la tarjeta saldría rota,
 * una de otro origen no es una foto del cliente, y sin el tamaño las redes la piden antes de dibujarla. No se genera ninguna por código.
 */
function imagenParaCompartir(...candidatas: Array<Medio | null>): Medio | null {
  const origenDelCms = origenPublicoDelCms();
  if (origenDelCms === null) return null;
  return (
    candidatas.find((imagen): imagen is Medio => {
      if (!tieneArchivo(imagen) || imagen.ancho === undefined || imagen.alto === undefined) return false;
      try {
        return new URL(imagen.url).origin === origenDelCms;
      } catch {
        return false;
      }
    }) ?? null
  );
}

const SIN_INDEXAR = { index: false, follow: false } as const;

/**
 * Los metadatos de una página de la vidriera. Con el sitio `noDisponible`, el mensaje del CMS como título y `noindex`, aunque se pueda
 * indexar: un layout no puede cambiar los metadatos de una página, así que lo dice cada una (D51). Si no:
 * - el título de la página tal cual (`absolute`): los `seo.titulo` ya llevan la marca, y una plantilla la repetiría (D89);
 * - la canónica, `og:url` y la imagen para compartir solo con `direccionDelSitio()` (D44);
 * - `index` solo si `sePuedeIndexar()`: sin `INDEXAR_SITIO_DE_AXS=1` cada página dice `noindex`, también en la copia de prueba (D50).
 */
export function metadatosDe(lectura: LecturaDeLaVidriera, pagina: DatosDeLaPagina): Metadata {
  if (lectura.estado === "noDisponible") return { title: lectura.mensaje, robots: SIN_INDEXAR };
  const { nombre, seo } = lectura.contenido.ajustes;
  const direccion = direccionDelSitio();
  const imagen = direccion === null ? null : imagenParaCompartir(pagina.imagen, seo.imagen);
  const imagenes = imagen === null ? {} : { images: [{ url: imagen.url, alt: imagen.textoAlternativo, width: imagen.ancho, height: imagen.alto }] };
  return {
    ...(direccion === null ? {} : { metadataBase: direccion, alternates: { canonical: pagina.ruta } }),
    title: { absolute: pagina.titulo },
    description: pagina.descripcion,
    openGraph: {
      type: "website",
      locale: "es_AR",
      siteName: nombre,
      ...(direccion === null ? {} : { url: new URL(pagina.ruta, direccion).href }),
      title: pagina.titulo,
      description: pagina.descripcion,
      ...imagenes,
    },
    twitter: { card: "summary_large_image", title: pagina.titulo, description: pagina.descripcion, ...imagenes },
    robots: sePuedeIndexar() ? { index: true, follow: true } : SIN_INDEXAR,
  };
}

/**
 * Los metadatos de una página que no lee el CMS para dibujarse (el botón de arrepentimiento, tarea 12b, D48): los mismos que `metadatosDe`,
 * sin imagen para compartir (es del CMS) y con el nombre que le pasa quien llama. La canónica sale de `direccionDelSitio()` y el `index`, de
 * `sePuedeIndexar()`, igual que en las otras páginas (D44, D50); el título va tal cual (D89).
 */
export function metadatosSinElCms(pagina: Omit<DatosDeLaPagina, "imagen">, nombre: string): Metadata {
  const direccion = direccionDelSitio();
  return {
    ...(direccion === null ? {} : { metadataBase: direccion, alternates: { canonical: pagina.ruta } }),
    title: { absolute: pagina.titulo },
    description: pagina.descripcion,
    openGraph: {
      type: "website",
      locale: "es_AR",
      siteName: nombre,
      ...(direccion === null ? {} : { url: new URL(pagina.ruta, direccion).href }),
      title: pagina.titulo,
      description: pagina.descripcion,
    },
    twitter: { card: "summary", title: pagina.titulo, description: pagina.descripcion },
    robots: sePuedeIndexar() ? { index: true, follow: true } : SIN_INDEXAR,
  };
}

/**
 * El título de una página cuya sección no tiene `seo` propio (el contacto y los documentos legales, sección 16): su título y el nombre del
 * sitio, con la forma de los `seo.titulo` de partida («Planes y precios · Axs»). El nombre sale de los ajustes, del panel (D109).
 */
export function tituloConLaMarca(titulo: string, nombre: string): string {
  return `${titulo} · ${nombre}`;
}

/**
 * Los metadatos del layout: los del inicio (`ajustes.seo`) sin la canónica ni `og:url`, que pone cada página con su ruta. Así una página
 * que no dijera la suya, como el 404 del grupo, no hereda la del inicio.
 */
export function metadatosDelLayout(lectura: LecturaDeLaVidriera): Metadata {
  if (lectura.estado === "noDisponible") return metadatosDe(lectura, { titulo: "", descripcion: "", imagen: null, ruta: "/" });
  const { seo } = lectura.contenido.ajustes;
  const { alternates: _canonica, openGraph, ...resto } = metadatosDe(lectura, { titulo: seo.titulo, descripcion: seo.descripcion, imagen: seo.imagen, ruta: "/" });
  const { url: _url, ...openGraphSinUrl } = (openGraph ?? {}) as NonNullable<Metadata["openGraph"]> & { url?: unknown };
  return { ...resto, openGraph: openGraphSinUrl };
}

/**
 * Los datos estructurados del inicio (sección 16): una `Organization` con el nombre, lo que dice el pie, el área donde trabaja
 * (`datosDeContacto.localidad`) y las redes del pie. Todo sale de los ajustes que Axs edita en el panel.
 */
export function datosEstructuradosDelInicio({ nombre, pie, datosDeContacto }: Pick<Ajustes, "nombre" | "pie" | "datosDeContacto">) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: nombre,
    description: pie.descripcion,
    areaServed: datosDeContacto.localidad,
    sameAs: pie.enlaces.map((enlace) => enlace.url),
  };
}

/**
 * La `Organization` lista para escribirla dentro de `<script type="application/ld+json">`: los textos vienen del panel, y el escape
 * (`jsonParaUnScript`, del paquete) evita que un `</script>` en el pie cierre el script. Escapada, sigue siendo el mismo JSON.
 */
export function datosEstructuradosDelInicioParaElScript(ajustes: Pick<Ajustes, "nombre" | "pie" | "datosDeContacto">): string {
  return jsonParaUnScript(datosEstructuradosDelInicio(ajustes));
}

/** Lo que el `Service` de `/planes` dice de sí mismo: el título y el texto de `axsPlanes` y el nombre de Axs (los ajustes). */
export interface DatosDelServicio {
  nombre: string;
  descripcion: string;
  proveedor: string;
}

/**
 * Los datos estructurados de `/planes` (secciones 10 y 16): un `Service` con un `Offer` por plan de la lista, con el mensual como
 * `price`, `priceCurrency: "ARS"` y una `UnitPriceSpecification` por mes (`unitCode: "MON"`). Sin precios, el `Service` sin ofertas:
 * ningún monto inventado (D7). Google no muestra fichas de `Service`; es para que el dato sea legible.
 */
export function datosEstructuradosDePlanes(precios: PreciosPublicos | null, servicio: DatosDelServicio) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: servicio.nombre,
    description: servicio.descripcion,
    provider: { "@type": "Organization", name: servicio.proveedor },
    ...(precios === null
      ? {}
      : {
          offers: precios.planes.map((plan) => ({
            "@type": "Offer",
            name: plan.nombre,
            description: plan.descripcion,
            price: plan.mensual,
            priceCurrency: precios.moneda,
            priceSpecification: { "@type": "UnitPriceSpecification", price: plan.mensual, priceCurrency: precios.moneda, unitCode: "MON" },
          })),
        }),
  };
}

/** El `Service` de `/planes` listo para `<script type="application/ld+json">`, escapado con `jsonParaUnScript` (los textos son del panel). */
export function datosEstructuradosDePlanesParaElScript(precios: PreciosPublicos | null, servicio: DatosDelServicio): string {
  return jsonParaUnScript(datosEstructuradosDePlanes(precios, servicio));
}
