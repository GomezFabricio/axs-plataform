import type { ContenidoDeSitio } from "../tipos";

/**
 * Los fixtures del molde de comercios: el sitio de muestra, Tienda Costanera (DP8 del molde de comercios), una tienda de ropa y
 * calzado del centro de Formosa, inventada. Nace en la tarea 1 con sus ajustes definitivos y sin secciones: la tarea 5 le suma las
 * secciones de cada tipo en sus cuatro estados y los diez productos de demostración, con la forma de los de perfumes.
 *
 * Los textos siguen las reglas anti-IA (voseo, lugares de Formosa, sin raya larga) y no dicen ninguna palabra de perfume.
 */

const WHATSAPP = { tipo: "whatsapp", mensaje: null } as const;

export const contenidoDeCostanera: ContenidoDeSitio = {
  slug: "tienda-costanera",
  ajustes: {
    nombre: "Tienda Costanera",
    molde: "comercios",
    paleta: "lapacho",
    estiloDeAnimacion: "suave",
    urlDelSitio: null,
    // Ni el de ejemplo de las plantillas (`5493704000000`) ni el de los otros sitios de muestra: no es de nadie.
    datosDeContacto: { whatsapp: "5493704000005", ubicacion: "Centro de Formosa", localidad: "Formosa", codigoDePais: "AR" },
    seo: {
      titulo: "Tienda Costanera · Ropa y calzado en Formosa",
      descripcion: "Remeras, camisas, pantalones, calzado y accesorios en el centro de Formosa, con los talles y los precios a la vista.",
      descripcionAlCompartir: null,
      imagen: null,
    },
    bandera: null,
    cabecera: { boton: { texto: "Consultanos", accion: WHATSAPP }, logo: null },
    pie: {
      nombre: "Tienda Costanera",
      descripcion: "Ropa y calzado para todos los días. En el centro de Formosa.",
      enlaces: [],
      nota: "Sitio de muestra de Axs. Tienda Costanera es un negocio inventado.",
    },
    botonFlotante: { accion: WHATSAPP },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
    // Los de partida hablan de «esta botella»: un comercio dice «este producto».
    textosDeFotos: {
      ilustrativa: "Imagen ilustrativa",
      ilustrativaDetalle: "Todavía no tenemos la foto de este producto. Si querés verla, pedila por WhatsApp.",
    },
  },
  secciones: [],
};
