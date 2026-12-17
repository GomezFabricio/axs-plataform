import { cookies, draftMode } from "next/headers";
import { ErrorCms, obtenerSitio, type ContenidoDeSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "./sitio";

/** La cookie donde `/vista-previa` guarda el token de vista previa que el CMS aceptó. */
export const COOKIE_DE_VISTA_PREVIA = "vista-previa";

/**
 * El contenido que dibuja la página: lo publicado, o el borrador si quien mira abrió la vista previa. Es la única
 * función del sitio que decide entre los dos, y la usan el layout (la paleta de `<html>`, el estilo de animación y
 * los metadatos), la página y los metadatos del navegador: así la vista previa se ve entera como será, y no con la
 * paleta de lo publicado y las secciones del borrador.
 *
 * Solo con el modo borrador encendido (lo enciende `/vista-previa` después de que el CMS aceptó el token) lee la
 * cookie y pide con el token. Sin modo borrador no lee la cookie y la página se arma como siempre: el público ve
 * lo publicado.
 *
 * El sitio no decide qué permite el token: el CMS lo vuelve a juzgar en cada pedido. Si ya no vale (venció, la
 * persona perdió el permiso) responde 401 y se dibuja lo publicado. Cualquier otro error no se disfraza.
 */
export async function contenidoParaMostrar(): Promise<ContenidoDeSitio> {
  if ((await draftMode()).isEnabled) {
    const token = (await cookies()).get(COOKIE_DE_VISTA_PREVIA)?.value;
    if (token !== undefined && token !== "") {
      try {
        return await obtenerSitio(SLUG_DEL_SITIO, { tokenDeVistaPrevia: token });
      } catch (error) {
        if (!(error instanceof ErrorCms && error.estado === 401)) throw error;
      }
    }
  }
  return obtenerSitio(SLUG_DEL_SITIO);
}
