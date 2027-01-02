/**
 * La miniatura de un video (DP27): un cuadro del video que toma el navegador al elegir el archivo y que se guarda como
 * texto en el propio video (`data:image/jpeg;base64,...`). Payload no genera una imagen de un MP4 y en el servidor
 * haría falta `ffmpeg`.
 *
 * Es un dato que llega del navegador y que el panel dibuja como imagen, así que se trata como entrada no confiable: el
 * servidor solo acepta un JPEG en base64 de un largo acotado (nunca un SVG ni otra dirección), y el panel vuelve a
 * mirarlo antes de dibujarlo. Este módulo es puro (sin Payload ni React): lo usan el servidor y los componentes.
 */

/**
 * El lado mayor al que se baja el cuadro del video (el ancho de uno horizontal, el alto de uno vertical: así un cuadro
 * vertical pesa lo mismo que uno horizontal); un video más chico no se agranda.
 */
export const ANCHO_DE_LA_MINIATURA = 320;

/** Largo máximo del texto guardado, prefijo incluido: son constantes técnicas, no decisiones de negocio. */
export const LARGO_MAXIMO_DE_LA_MINIATURA = 60000;

export const PREFIJO_DE_LA_MINIATURA = "data:image/jpeg;base64,";

/** Todo JPEG empieza con los bytes FF D8 FF, que en base64 son estos cuatro caracteres. */
const COMIENZO_DE_UN_JPEG_EN_BASE64 = "/9j/";

/** Base64 estándar con su relleno al final: sin espacios, saltos de línea ni comillas. */
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/**
 * Si el valor puede guardarse y dibujarse como miniatura. Vacío (o ausente) vale: es un video sin miniatura. Si no, tiene
 * que ser un texto con el prefijo de un JPEG en base64, solo caracteres de base64 después (que empiezan como un JPEG) y
 * hasta `LARGO_MAXIMO_DE_LA_MINIATURA` caracteres.
 */
export function esMiniaturaValida(valor: unknown): boolean {
  if (valor === null || valor === undefined || valor === "") return true;
  if (typeof valor !== "string") return false;
  if (valor.length > LARGO_MAXIMO_DE_LA_MINIATURA) return false;
  if (!valor.startsWith(PREFIJO_DE_LA_MINIATURA)) return false;
  const contenido = valor.slice(PREFIJO_DE_LA_MINIATURA.length);
  return contenido.startsWith(COMIENZO_DE_UN_JPEG_EN_BASE64) && BASE64.test(contenido);
}

/**
 * La medida del cuadro que se dibuja: la del video con su lado mayor en `ANCHO_DE_LA_MINIATURA` (uno horizontal queda de
 * 320 de ancho, uno vertical de 320 de alto) y la proporción del video, o la del video si ninguno de sus lados pasa de
 * ahí (no se agranda). Una medida que no existe (0, negativa, sin cargar) da 0 por 0: no hay nada que dibujar.
 */
export function medidaDeLaMiniatura(ancho: number, alto: number): { ancho: number; alto: number } {
  if (!Number.isFinite(ancho) || !Number.isFinite(alto) || ancho <= 0 || alto <= 0) return { ancho: 0, alto: 0 };
  const ladoMayor = Math.max(ancho, alto);
  if (ladoMayor <= ANCHO_DE_LA_MINIATURA) return { ancho: Math.round(ancho), alto: Math.round(alto) };
  const escala = ANCHO_DE_LA_MINIATURA / ladoMayor;
  return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) };
}
