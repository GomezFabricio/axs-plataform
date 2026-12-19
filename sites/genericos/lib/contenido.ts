import { ErrorCms, obtenerSitio, type ContenidoDeSitio } from "@axs/cms-client";
import { esMoldeGenerico } from "@axs/cms-client/moldes";

/**
 * El contenido que dibuja un sitio genérico: lo publicado de su slug (`obtenerSitio`, con la caché de 60 segundos de siempre,
 * una entrada por slug). La tarea 9 suma el borrador de la vista previa en una pestaña, como `lib/contenido.ts` de Sabrina.
 */
export function contenidoParaMostrar(slug: string): Promise<ContenidoDeSitio> {
  return obtenerSitio(slug);
}

/**
 * El sitio del slug, si la aplicación genérica lo dibuja; `null` si no: el CMS no lo tiene (404) o es de un molde a medida
 * (Sabrina pedida como `sabrina.<dominio>`), que no se ve con la biblioteca genérica (diseño, sección 10). Quien lo llama
 * responde el 404. Cualquier otro error del CMS no se disfraza de 404.
 */
export async function sitioGenerico(slug: string): Promise<ContenidoDeSitio | null> {
  let sitio: ContenidoDeSitio;
  try {
    sitio = await contenidoParaMostrar(slug);
  } catch (error) {
    if (error instanceof ErrorCms && error.estado === 404) return null;
    throw error;
  }
  return esMoldeGenerico(sitio.ajustes.molde) ? sitio : null;
}
