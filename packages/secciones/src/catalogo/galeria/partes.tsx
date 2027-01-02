import type { FotoDeGaleria } from "@axs/cms-client";
import type { CSSProperties } from "react";
import { hayArchivo } from "../../archivos";
import type { TonoDeSilueta } from "../../basicos";

/*
 * Lo que comparten las dos galerías (diseño, sección 8.2): el título, la leyenda debajo de la foto (nunca encima, sin pills
 * ni etiquetas sobre la imagen) y qué fotos se dibujan.
 */

/**
 * Las fotos que se dibujan: las que tienen archivo y, en la vista previa, las que faltan (`null`, su silueta). Un archivo
 * que ya no está (la dirección vacía, D74) sale de la lista: dejaría un lugar vacío en la grilla.
 */
export function fotosQueSeVen(fotos: readonly FotoDeGaleria[]): FotoDeGaleria[] {
  return fotos.filter((foto) => foto.imagen === null || hayArchivo(foto.imagen));
}

/** Las siluetas de una grilla alternan el relleno para que se lea como grilla y no como un solo bloque. */
export function tonoDeLaSilueta(indice: number): TonoDeSilueta {
  return indice % 2 === 0 ? "acento" : "superficie";
}

/** El id del título, para nombrar la tira (una región que se recorre con el teclado) sin escribir un texto propio. */
export function idDelTitulo(ancla: string): string {
  return `${ancla}-titulo`;
}

export const TITULO: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 500,
  fontSize: "clamp(30px,4.4vw,52px)",
  lineHeight: 1.06,
  letterSpacing: "-.01em",
  color: "var(--texto)",
  textWrap: "balance",
};

export const LEYENDA: CSSProperties = {
  margin: 0,
  paddingTop: 10,
  fontSize: 14,
  lineHeight: 1.45,
  color: "var(--texto-secundario)",
};

/** La sección de una galería: el fondo, la fuente y el aire de las demás secciones de catálogo. */
export const SECCION: CSSProperties = {
  fontFamily: "var(--fuente-texto)",
  background: "var(--fondo)",
  padding: "clamp(72px,10vw,128px) clamp(20px,5vw,64px)",
};

/** La caja de cada foto: la pone la sección (la foto la llena recortada) con el radio chico, el de una grilla de fotos. */
export const CAJA_DE_LA_FOTO: CSSProperties = {
  overflow: "hidden",
  borderRadius: "var(--radio-sm, 12px)",
};
