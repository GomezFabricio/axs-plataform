import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ContenidoDeSitio, DocumentoLegal, SeccionDeAxsLegales } from "@axs/cms-client";
import { Renderizador } from "@axs/secciones";
import { leerVidriera } from "@/lib/contenido";
import { RUTA_DE_DOCUMENTO, documentoDeLaRuta, rutaDelDocumento, type DocumentoConPagina } from "@/lib/legales";
import { metadatosDe, tituloConLaMarca } from "@/lib/metadatos";
import { seccionDe } from "@/lib/paginas";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";

// La página de un documento legal de la vidriera (secciones 6, 8.8 y 15 del diseño, tarea 12): hoy, solo la política de privacidad. El
// arrepentimiento es la página del marco (`RUTA_DEL_ARREPENTIMIENTO`, 12b) y las condiciones de contratación, las del alta: cualquier otro
// tramo da el 404 del grupo, también la clave con otra forma de escribirla. Tiene página un documento que `axsLegales` trae. Se arma al
// construir y se revalida como el contenido (DP7); `dynamicParams` queda encendido, como en los rubros.

export const revalidate = 60;

type Propiedades = { params: Promise<{ documento: string }> };

/** La sección y el documento de la ruta, si el documento tiene página y la sección lo trae. Si no, `null`. */
function documentoConPagina(contenido: ContenidoDeSitio, ruta: string): { seccion: SeccionDeAxsLegales; documento: DocumentoLegal; clave: DocumentoConPagina } | null {
  const clave = documentoDeLaRuta(ruta);
  const seccion = seccionDe(contenido, "axsLegales");
  const documento = seccion?.documentos.find((uno) => uno.documento === clave);
  return seccion === null || clave === null || documento === undefined ? null : { seccion, documento, clave };
}

/** Una página por documento con página que trae lo publicado; sin servicio, ninguna. */
export async function generateStaticParams(): Promise<Array<{ documento: string }>> {
  const lectura = await leerVidriera();
  if (lectura.estado === "noDisponible") return [];
  return Object.values(RUTA_DE_DOCUMENTO)
    .filter((ruta) => documentoConPagina(lectura.contenido, ruta) !== null)
    .map((ruta) => ({ documento: ruta }));
}

/**
 * El documento no tiene `seo`: el título es el suyo con la marca (D109) y la descripción y la imagen para compartir, las de `ajustes.seo`
 * (sección 16); sin servicio, `noindex` (D51). Un documento sin página no dice nada propio: la página da 404 con lo del layout.
 */
export async function generateMetadata({ params }: Propiedades): Promise<Metadata> {
  const [lectura, { documento: ruta }] = await Promise.all([leerVidriera(), params]);
  if (lectura.estado === "noDisponible") return metadatosDe(lectura, { titulo: "", descripcion: "", imagen: null, ruta: "/" });
  const conPagina = documentoConPagina(lectura.contenido, ruta);
  if (conPagina === null) return {};
  const { nombre, seo } = lectura.contenido.ajustes;
  return metadatosDe(lectura, {
    titulo: tituloConLaMarca(conPagina.documento.titulo, nombre),
    descripcion: seo.descripcion,
    imagen: null,
    ruta: rutaDelDocumento(conPagina.clave),
  });
}

export default async function PaginaDelDocumento({ params }: Propiedades) {
  const [lectura, { documento: ruta }] = await Promise.all([leerVidriera(), params]);
  // Sin servicio, el layout dibuja la página neutra en lugar de esta.
  if (lectura.estado === "noDisponible") return null;
  const { contenido } = lectura;
  const conPagina = documentoConPagina(contenido, ruta);
  if (conPagina === null) notFound();
  // La página no muestra precios ni botones al alta: no los pide.
  const registro = crearRegistroDeLaVidriera(datosDelRegistroDe(contenido, null, null), "completa");
  return <Renderizador secciones={[{ ...conPagina.seccion, documentos: [conPagina.documento] }]} ajustes={contenido.ajustes} registro={registro} />;
}
