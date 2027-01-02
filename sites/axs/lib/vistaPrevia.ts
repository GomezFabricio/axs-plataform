import { cookies, draftMode } from "next/headers";
import { CAMINO_DE_LA_VISTA_PREVIA, COOKIE_DE_VISTA_PREVIA } from "./cookiesDeLaVistaPrevia";

// Copiado de `sites/perfumerias/decants/lib/vistaPrevia.ts` (D23, D57), con la pestaña en su propia página (B3, D64) y la cookie del token
// solo debajo de `/vista-previa` (D113).

/** La cookie donde `/vista-previa` guarda el token de vista previa que el CMS aceptó (su nombre vive en `cookiesDeLaVistaPrevia.ts`). */
export { CAMINO_DE_LA_VISTA_PREVIA, COOKIE_DE_VISTA_PREVIA };

/**
 * La pestaña de la vista previa: la página que dibuja el borrador (B3, D64). Las de la vidriera no lo dibujan nunca, así que la entrada
 * lleva acá y no al inicio.
 */
export const RUTA_DE_LA_PESTANA = `${CAMINO_DE_LA_VISTA_PREVIA}/borrador`;

/** Donde se cierra una vista previa que ya no vale (apaga el modo borrador): una página no puede apagarlo, una ruta sí. */
export const RUTA_PARA_CERRAR_LA_VISTA_PREVIA = `${CAMINO_DE_LA_VISTA_PREVIA}/cerrar`;

/** La página que explica que la vista previa venció o no se pudo abrir y que se abre de nuevo desde el panel. */
export const RUTA_DE_LA_VISTA_PREVIA_QUE_NO_ESTA = `${CAMINO_DE_LA_VISTA_PREVIA}/no-disponible`;

/**
 * Sale de la vista previa: apaga el modo borrador y borra la cookie del token, con el mismo camino con que se guardó (una cookie se borra
 * solo con su camino). Solo se puede desde una ruta (o una acción de servidor), no mientras se dibuja una página.
 */
export async function apagarLaVistaPrevia(): Promise<void> {
  (await draftMode()).disable();
  (await cookies()).delete({ name: COOKIE_DE_VISTA_PREVIA, path: CAMINO_DE_LA_VISTA_PREVIA });
}
