import type { Medio, ReelDeSabrina } from "@axs/cms-client";
import { hayArchivo } from "@axs/secciones/acciones";

/**
 * Ayudas puras de la pasarela de reels. Sin React ni DOM, para que se puedan probar
 * solas cuando el sitio tenga suite de tests.
 */

/** Un reel como lo dibuja la pasarela: su enlace ya viene decidido (`""` si no hay uno seguro). */
export interface ReelParaLaPasarela {
  titulo: string;
  descripcion: string;
  video: { url: string };
  imagen: Medio;
  enlace: string;
}

/**
 * Los reels que se dibujan. Un reel sin video (un archivo que falta o que es de otro cliente) se saca: sin video
 * no hay reel. Uno sin portada sigue, el video va sin póster. Un enlace que no es `https://` no llega al cliente:
 * ni como `href` ni dentro de los datos que viajan al componente de cliente (la pasarela lo vuelve a comprobar).
 */
export function reelsParaLaPasarela(reels: readonly ReelDeSabrina[]): ReelParaLaPasarela[] {
  return reels
    .filter((reel) => hayArchivo(reel.video))
    .map((reel) => ({
      titulo: reel.titulo,
      descripcion: reel.descripcion,
      video: reel.video,
      imagen: reel.imagen,
      enlace: reel.accion !== null && esEnlaceSeguro(reel.accion.url) ? reel.accion.url : "",
    }));
}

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
