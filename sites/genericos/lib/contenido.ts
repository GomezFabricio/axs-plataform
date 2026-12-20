import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { ErrorCms, obtenerSitio, type ContenidoDeSitio } from "@axs/cms-client";
import { esMoldeGenerico } from "@axs/cms-client/moldes";
import { COOKIE_DE_VISTA_PREVIA, RUTA_PARA_CERRAR_LA_VISTA_PREVIA } from "./vistaPrevia";

/**
 * El contenido que dibuja un sitio genérico: lo publicado de su slug (`obtenerSitio`, con la caché de 60 segundos de siempre,
 * una entrada por slug), o el borrador si quien mira abrió la vista previa. Copia a sabiendas de `lib/contenido.ts` de Sabrina
 * (DP16, D50), con el slug del host en lugar de uno fijo. Es la única función que decide entre los dos, y la usan el layout (la
 * paleta de `<html>`, el estilo de animación y los metadatos) y la página: así la vista previa se ve entera como será.
 *
 * Solo con el modo borrador encendido (lo enciende `/vista-previa` después de que el CMS aceptó el token) lee la cookie y pide
 * con el token. Sin modo borrador no lee la cookie: el público ve lo publicado.
 *
 * **Con el modo borrador encendido nunca dibuja lo publicado en nombre del borrador.** Si no puede mantener la vista previa (la
 * cookie ya no está porque el token venció, o el CMS dice 401 porque el token venció, es de otro sitio o la persona perdió el
 * permiso) lleva a `/vista-previa/cerrar`, que apaga el modo y explica qué pasó. El sitio no decide qué permite el token: el CMS
 * lo vuelve a juzgar en cada pedido, para el slug del host. Cualquier otro error no se disfraza.
 */
export async function contenidoParaMostrar(slug: string): Promise<ContenidoDeSitio> {
  if ((await draftMode()).isEnabled) {
    const token = (await cookies()).get(COOKIE_DE_VISTA_PREVIA)?.value;
    if (token === undefined || token === "") redirect(RUTA_PARA_CERRAR_LA_VISTA_PREVIA);
    try {
      return await obtenerSitio(slug, { tokenDeVistaPrevia: token });
    } catch (error) {
      if (!(error instanceof ErrorCms && error.estado === 401)) throw error;
    }
    redirect(RUTA_PARA_CERRAR_LA_VISTA_PREVIA);
  }
  return obtenerSitio(slug);
}

/**
 * Lo que `leer` trae, si la aplicación genérica lo dibuja; `null` si no: el CMS no tiene el sitio (404) o es de un molde a
 * medida (Sabrina pedida como `sabrina.<dominio>`), que no se ve con la biblioteca genérica (diseño, sección 10). Quien lo llama
 * responde el 404. Cualquier otro error del CMS no se disfraza de 404.
 */
async function soloSiEsGenerico(leer: () => Promise<ContenidoDeSitio>): Promise<ContenidoDeSitio | null> {
  let sitio: ContenidoDeSitio;
  try {
    sitio = await leer();
  } catch (error) {
    if (error instanceof ErrorCms && error.estado === 404) return null;
    throw error;
  }
  return esMoldeGenerico(sitio.ajustes.molde) ? sitio : null;
}

/** El sitio del slug para dibujar: lo publicado o, en la vista previa, el borrador (`contenidoParaMostrar`). */
export function sitioGenerico(slug: string): Promise<ContenidoDeSitio | null> {
  return soloSiEsGenerico(() => contenidoParaMostrar(slug));
}

/**
 * El sitio del slug, siempre lo publicado, sin mirar el modo borrador ni las cookies: lo que ve un buscador (`robots.txt` y el
 * mapa del sitio) no cambia porque el navegador de alguien tenga una vista previa abierta.
 */
export function sitioGenericoPublicado(slug: string): Promise<ContenidoDeSitio | null> {
  return soloSiEsGenerico(() => obtenerSitio(slug));
}

/**
 * Lo que `/vista-previa` le pregunta al CMS con el token: el sitio del slug del host, solo si es de un molde genérico. Un token de
 * Sabrina aceptado para `sabrina.<dominio>` no abre nada acá: la aplicación no dibuja sitios a medida.
 */
export async function sitioGenericoConToken(slug: string, tokenDeVistaPrevia: string): Promise<ContenidoDeSitio | null> {
  const sitio = await obtenerSitio(slug, { tokenDeVistaPrevia });
  return esMoldeGenerico(sitio.ajustes.molde) ? sitio : null;
}
