/**
 * Las rutas propias del panel, sin la ruta del panel por delante (`/admin`): la configuración, las
 * vistas y los componentes de cliente usan la misma. Módulo puro: no importa Payload ni Next.
 */

/** La pantalla donde se elige la contraseña nueva después de entrar con una provisoria. */
export const RUTA_DE_CLAVE_NUEVA = "/clave-nueva";

/** La biblioteca de fotos y videos del espacio de una clienta. */
export const RUTA_DE_FOTOS_Y_VIDEOS = "/fotos-y-videos";

/** El equipo del espacio de una clienta. */
export const RUTA_DE_EQUIPO = "/equipo";

/** La lista de productos del espacio de un cliente: la colección de Payload, filtrada por el espacio (`baseFilter`). */
export const RUTA_DE_PRODUCTOS = "/collections/productos";

/** Todas las personas del panel, para el espacio Axs. */
export const RUTA_DE_PERSONAS = "/personas";

/** La suscripción y los cobros del cliente del espacio (diseño de suscripciones y cobros, sección 11). */
export const RUTA_DE_SUSCRIPCION = "/suscripcion";

/** Los cobros del espacio Axs: las suscripciones de los clientes (diseño de suscripciones y cobros, sección 12). */
export const RUTA_DE_COBROS = "/cobros";

/** Las revisiones de cobros abiertas («Para revisar»), dentro de los cobros. */
export const RUTA_PARA_REVISAR = "/cobros/revisar";

/** Las credenciales de la cuenta de Mercado Pago de Axs («Cobros · Mercado Pago», D92), dentro de los cobros. */
export const RUTA_DE_MERCADO_PAGO = "/cobros/mercado-pago";

/** La ficha de una suscripción, dentro de los cobros. */
export const RUTA_DE_LA_FICHA = "/cobros/:id";

/** La ruta de la ficha de la suscripción `id`, sin la ruta del panel por delante. */
export function rutaDeLaFicha(id: number): string {
  return `${RUTA_DE_COBROS}/${id}`;
}

/** Las clientas de Axs, para el espacio Axs. */
export const RUTA_DE_CLIENTAS = "/clientas";

/**
 * Una ruta del panel con la ruta del panel por delante (`/admin` por defecto, o la que esté configurada).
 * Sin `path` es la del propio panel. Pura, para que la usen también los componentes de cliente.
 */
export function rutaDelPanel(rutaDelAdmin: string, path: string): string {
  return `${rutaDelAdmin.replace(/\/+$/, "")}${path}` || "/";
}
