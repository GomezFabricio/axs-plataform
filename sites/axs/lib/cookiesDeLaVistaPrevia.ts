// Copiado de `sites/perfumerias/decants/lib/cookiesDeLaVistaPrevia.ts` (D23, D57), con el camino de la vista previa (D113).

/**
 * El nombre y el camino de la cookie de una vista previa abierta, en un solo lugar y en un módulo sin imports: los usa `lib/vistaPrevia.ts`
 * (que importa `next/headers`) y el camino lo lee también `proxy.ts`, que corre en cada pedido y no puede traer `next/headers`.
 *
 * A diferencia de decants, el proxy no mira las cookies: las páginas de la vidriera no leen el modo borrador y no pasan por él (D64). Por
 * eso tampoco está el nombre de la cookie del modo borrador de Next.
 */

/** La cookie donde `/vista-previa` guarda el token de vista previa que el CMS aceptó. */
export const COOKIE_DE_VISTA_PREVIA = "vista-previa";

/**
 * Todo lo de la vista previa cuelga de acá: las rutas, las páginas y el camino de la cookie del token, que así solo se manda a ellas y no a
 * la vidriera ni al alta (D113). `robots.txt` lo bloquea entero (D109 f).
 */
export const CAMINO_DE_LA_VISTA_PREVIA = "/vista-previa";
