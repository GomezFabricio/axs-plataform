/**
 * Ayudas puras de la pasarela de reels. Sin React ni DOM, para que se puedan probar
 * solas cuando el sitio tenga suite de tests.
 */

/**
 * Índice del reel al que se pasa con un paso hacia adelante o hacia atrás. Es circular:
 * después del último vuelve al primero y antes del primero va al último.
 */
export function indiceCircular(actual: number, paso: 1 | -1, total: number): number {
  if (total <= 0) return 0;
  return (((actual + paso) % total) + total) % total;
}

/**
 * Un enlace se dibuja solo si empieza con `https://` (decisión D7 del cambio). El CMS ya
 * lo valida al guardar; el sitio lo vuelve a comprobar porque el texto termina en un
 * `href`, y un esquema como `javascript:` ejecutaría código en el navegador de quien visita.
 */
export function esEnlaceSeguro(url: string): boolean {
  return url.startsWith("https://");
}
