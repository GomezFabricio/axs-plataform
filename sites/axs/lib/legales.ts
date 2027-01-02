import type { ClaveDeDocumentoLegal } from "@axs/cms-client/claves";

/**
 * Las páginas de los documentos legales de la vidriera (secciones 6 y 15 del diseño). Solo la política de privacidad tiene página en la
 * vidriera: el arrepentimiento es la página del marco (`RUTA_DEL_ARREPENTIMIENTO`, del 5), que se dibuja aunque el CMS no responda, y las
 * condiciones de contratación son las del alta.
 */

/** Los documentos con página propia en la vidriera. */
export type DocumentoConPagina = Exclude<ClaveDeDocumentoLegal, "arrepentimiento">;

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

/**
 * Los párrafos de un apartado legal (sección 8.8 del diseño): el texto es plano y cada línea en blanco (o con solo espacios) separa un
 * párrafo; un salto de línea suelto queda dentro del mismo. Los bloques vacíos no cuentan. Nada del texto se interpreta como HTML: quien lo
 * dibuja lo escribe como texto.
 */
export function parrafosDe(texto: string): string[] {
  return texto
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n/)
    .map((parrafo) => parrafo.trim())
    .filter((parrafo) => parrafo !== "");
}
