/**
 * Dibuja un cuadro de la secuencia en el lienzo, cubriendo su caja como `object-fit: cover`: llena la caja y recorta lo que sobra,
 * centrado. El material es cuadrado (diseño del molde de perfumerías, sección 12): en escritorio se recorta arriba y abajo, en el
 * celular a los lados. El lienzo toma el tamaño de la caja por la densidad de la pantalla, hasta 2: más que eso pesa y no se nota.
 */

/** La caja del lienzo en px de CSS. */
export interface CajaDelLienzo {
  ancho: number;
  alto: number;
}

/** Lo que el lienzo necesita de un cuadro: una imagen con su tamaño. */
export type CuadroDibujable = CanvasImageSource & { readonly width: number; readonly height: number; readonly naturalWidth?: number; readonly naturalHeight?: number };

/** Hasta qué densidad de pantalla se dibuja. */
export const DENSIDAD_MAXIMA = 2;

export function dibujarCuadro(contexto: CanvasRenderingContext2D, imagen: CuadroDibujable, caja: CajaDelLienzo, densidad: number): void {
  const escala = Number.isFinite(densidad) ? Math.min(DENSIDAD_MAXIMA, Math.max(1, densidad)) : 1;
  const ancho = Math.round(caja.ancho * escala);
  const alto = Math.round(caja.alto * escala);
  const anchoDeLaImagen = imagen.naturalWidth || imagen.width;
  const altoDeLaImagen = imagen.naturalHeight || imagen.height;
  if (ancho <= 0 || alto <= 0 || anchoDeLaImagen <= 0 || altoDeLaImagen <= 0) return;

  // Cambiar el tamaño de un lienzo lo borra y rehace su memoria: solo si cambió.
  const lienzo = contexto.canvas;
  if (lienzo.width !== ancho) lienzo.width = ancho;
  if (lienzo.height !== alto) lienzo.height = alto;

  const cubre = Math.max(ancho / anchoDeLaImagen, alto / altoDeLaImagen);
  const anchoDibujado = anchoDeLaImagen * cubre;
  const altoDibujado = altoDeLaImagen * cubre;
  contexto.imageSmoothingQuality = "high";
  contexto.drawImage(imagen, (ancho - anchoDibujado) / 2, (alto - altoDibujado) / 2, anchoDibujado, altoDibujado);
}
