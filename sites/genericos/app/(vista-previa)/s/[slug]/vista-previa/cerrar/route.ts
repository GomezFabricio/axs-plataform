import { redirect } from "next/navigation";
import { apagarLaVistaPrevia, RUTA_DE_LA_VISTA_PREVIA_QUE_NO_ESTA } from "@/lib/vistaPrevia";

// Copiado de `sites/influencers/sabrina/app/(vista-previa)/vista-previa/cerrar/route.ts` (DP16, D50).

/**
 * GET /vista-previa/cerrar
 *
 * A donde lleva la página cuando está en modo borrador y la vista previa ya no se puede mantener (el token venció, es de otro
 * sitio o el CMS lo rechazó). Una página no puede apagar el modo borrador, una ruta sí: apaga el modo, borra la cookie del token y
 * lleva a la página que explica que la vista previa venció. No pregunta nada al CMS ni deja ver contenido.
 */
export async function GET(): Promise<never> {
  await apagarLaVistaPrevia();
  redirect(RUTA_DE_LA_VISTA_PREVIA_QUE_NO_ESTA);
}
