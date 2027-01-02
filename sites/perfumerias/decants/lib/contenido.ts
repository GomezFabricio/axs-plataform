import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { ErrorCms, obtenerSitio, type ContenidoDeSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "./sitio";
import { COOKIE_DE_VISTA_PREVIA, RUTA_PARA_CERRAR_LA_VISTA_PREVIA } from "./vistaPrevia";

// Copiado de `sites/perfumerias/casa-benitez/lib/contenido.ts` (D18, D36).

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
 * **Con el modo borrador encendido nunca dibuja lo publicado en nombre del borrador.** Si no puede mantener la vista
 * previa (la cookie ya no está porque el token venció, o el CMS dice 401 porque el token venció o la persona perdió el
 * permiso) lleva a `/vista-previa/cerrar`, que apaga el modo y explica qué pasó. El sitio no decide qué permite el
 * token: el CMS lo vuelve a juzgar en cada pedido. Cualquier otro error no se disfraza.
 */
export async function contenidoParaMostrar(): Promise<ContenidoDeSitio> {
  if ((await draftMode()).isEnabled) {
    const token = (await cookies()).get(COOKIE_DE_VISTA_PREVIA)?.value;
    if (token === undefined || token === "") redirect(RUTA_PARA_CERRAR_LA_VISTA_PREVIA);
    try {
      return await obtenerSitio(SLUG_DEL_SITIO, { tokenDeVistaPrevia: token });
    } catch (error) {
      if (!(error instanceof ErrorCms && error.estado === 401)) throw error;
    }
    redirect(RUTA_PARA_CERRAR_LA_VISTA_PREVIA);
  }
  return obtenerSitio(SLUG_DEL_SITIO);
}
