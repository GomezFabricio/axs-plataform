import type { ClaveDeDocumentoLegal } from "@axs/cms-client/claves";

/**
 * Las páginas de los documentos legales de la vidriera (secciones 6 y 15 del diseño). Solo la política de privacidad tiene página en la
 * vidriera: el arrepentimiento es la página del marco (`RUTA_DEL_ARREPENTIMIENTO`, del 5), que se dibuja aunque el CMS no responda, y las
 * condiciones de contratación son las del alta.
 */

type DocumentoConPagina = Exclude<ClaveDeDocumentoLegal, "arrepentimiento">;

/** El tramo de la dirección de cada documento con página propia en la vidriera. */
export const RUTA_DE_DOCUMENTO: Readonly<Record<DocumentoConPagina, string>> = {
  privacidad: "privacidad",
};

/** La dirección de la página de un documento. */
export function rutaDelDocumento(documento: DocumentoConPagina): string {
  return `/legales/${RUTA_DE_DOCUMENTO[documento]}`;
}

/** El documento de un tramo de dirección, o `null` si no es la ruta de ninguno. */
export function documentoDeLaRuta(ruta: string): DocumentoConPagina | null {
  return (Object.keys(RUTA_DE_DOCUMENTO) as DocumentoConPagina[]).find((documento) => RUTA_DE_DOCUMENTO[documento] === ruta) ?? null;
}
