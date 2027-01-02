import { cookies, draftMode } from "next/headers";
import { COOKIE_DE_VISTA_PREVIA } from "./cookiesDeLaVistaPrevia";

// Copiado de `sites/influencers/sabrina/lib/vistaPrevia.ts` (DP16, D50). Las rutas son públicas (`/vista-previa/...`): el proxy las
// reescribe al slug del host, y una redirección nunca lleva a `/s/<slug>/...`, que el proxy rechaza.

// El nombre de la cookie vive en `./cookiesDeLaVistaPrevia` (sin `next/headers`, así el proxy lo importa); se reexporta acá para quien ya lo pide de este módulo.
export { COOKIE_DE_VISTA_PREVIA };

/** Donde se cierra una vista previa que ya no vale (apaga el modo borrador): una página no puede apagarlo, una ruta sí. */
export const RUTA_PARA_CERRAR_LA_VISTA_PREVIA = "/vista-previa/cerrar";

/** La página que explica que la vista previa venció o no se pudo abrir y que se abre de nuevo desde el panel. */
export const RUTA_DE_LA_VISTA_PREVIA_QUE_NO_ESTA = "/vista-previa/no-disponible";

/**
 * Sale de la vista previa: apaga el modo borrador y borra la cookie del token. Solo se puede desde una ruta (o una
 * acción de servidor), no mientras se dibuja una página.
 */
export async function apagarLaVistaPrevia(): Promise<void> {
  (await draftMode()).disable();
  (await cookies()).delete(COOKIE_DE_VISTA_PREVIA);
}
