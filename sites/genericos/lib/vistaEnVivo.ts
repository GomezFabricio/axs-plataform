// Copiado de `sites/influencers/sabrina/lib/vistaEnVivo.ts` (DP16, D50). La dirección es la pública del propio host: el proxy la lleva al
// slug de ese host, y el navegador del panel nunca le habla al CMS ni elige a qué sitio le pregunta.

import type { ContenidoDeSitio } from "@axs/cms-client";
import { DemasiadosPedidos } from "@axs/secciones/vista-previa";

/** La ruta del sitio que le pide el contenido armado al CMS: el navegador nunca habla con el CMS (DP26). */
export const RUTA_DEL_CONTENIDO_EN_VIVO = "/vista-previa/en-vivo/contenido";

/** Cuánto se espera para reintentar si el 429 no dice cuánto. */
const SEGUNDOS_SI_NO_DICE = 5;

/**
 * Le pide al sitio el contenido armado con lo que se está escribiendo en el panel. Va por POST a este mismo sitio, que se lo
 * reenvía al CMS desde el servidor: sin CORS y sin cookies (por eso `credentials: "omit"`), que Safari bloquea en un marco.
 * Un 401 (el token venció, o la persona ya no puede) da `null`; un 429 lanza `DemasiadosPedidos` con lo que pide esperar el
 * CMS (la vista reintenta una vez); cualquier otro error lanza. La respuesta ya la validó el
 * servidor contra el contrato: acá no se vuelve a validar (es código de cliente, sin Zod).
 */
export async function pedirElContenidoEnVivo(token: string, datos: unknown): Promise<ContenidoDeSitio | null> {
  const respuesta = await fetch(RUTA_DEL_CONTENIDO_EN_VIVO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, datos }),
    cache: "no-store",
    credentials: "omit",
  });
  if (respuesta.status === 401) return null;
  if (respuesta.status === 429) {
    const pedido = Number(respuesta.headers.get("Retry-After"));
    throw new DemasiadosPedidos(Number.isFinite(pedido) && pedido > 0 ? pedido : SEGUNDOS_SI_NO_DICE);
  }
  if (!respuesta.ok) throw new Error("No se pudo armar la vista previa");
  return (await respuesta.json()) as ContenidoDeSitio;
}
