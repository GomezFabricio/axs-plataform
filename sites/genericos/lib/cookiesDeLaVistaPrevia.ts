/**
 * Los nombres de las cookies de una vista previa abierta, en un solo lugar (pendiente M2 de la revisión de la tarea 9). Los
 * escriben `lib/vistaPrevia.ts` (que importa `next/headers`) y `route.ts` de `/vista-previa`, y los lee el `proxy.ts`, que corre en
 * cada pedido y no puede traer `next/headers`: por eso viven en un módulo sin imports. Si un nombre cambiara en un solo lado, la
 * portada con el borrador quedaría sin los encabezados de la vista previa.
 */

/** La cookie donde `/vista-previa` guarda el token de vista previa que el CMS aceptó. Sin `Domain`: es solo de ese host. */
export const COOKIE_DE_VISTA_PREVIA = "vista-previa";

/** La cookie con la que Next recuerda que el modo borrador está encendido (`draftMode().enable()`). La pone Next, no la aplicación. */
export const COOKIE_DEL_MODO_BORRADOR = "__prerender_bypass";
