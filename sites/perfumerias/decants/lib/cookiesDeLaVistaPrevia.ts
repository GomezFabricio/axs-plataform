// Copiado de `sites/perfumerias/casa-benitez/lib/cookiesDeLaVistaPrevia.ts` (D18, D36).

/**
 * Los nombres de las cookies de una vista previa abierta, en un solo lugar. Los escribe `lib/vistaPrevia.ts` (que importa
 * `next/headers`) y los lee el `proxy.ts`, que corre en cada pedido y no puede traer `next/headers`: por eso viven en un módulo sin
 * imports. Si un nombre cambiara en un solo lado, la portada con el borrador quedaría sin los encabezados de la vista previa.
 */

/** La cookie donde `/vista-previa` guarda el token de vista previa que el CMS aceptó. */
export const COOKIE_DE_VISTA_PREVIA = "vista-previa";

/** La cookie con la que Next recuerda que el modo borrador está encendido (`draftMode().enable()`). La pone Next, no el sitio. */
export const COOKIE_DEL_MODO_BORRADOR = "__prerender_bypass";
