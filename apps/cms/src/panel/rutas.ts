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
 * Las altas del espacio Axs: la lista, la ficha de cada una y «Primeros pasos» del cliente que acaba de pagar (diseño del alta con vista
 * previa, secciones 11 y 12). Se declaran antes que sus vistas (tareas 18 y 19) porque los correos del alta enlazan estas direcciones
 * (`{ficha}`, `{primerosPasos}`, D74).
 */
export const RUTA_DE_ALTAS = "/altas";

/** La pantalla de «Nueva alta» (el alta hecha por Axs), dentro de las altas. Va antes que la ficha: `/altas/:id` también la cubriría. */
export const RUTA_DE_NUEVA_ALTA = "/altas/nueva";

/** La ficha de un alta, dentro de las altas. */
export const RUTA_DE_LA_FICHA_DEL_ALTA = "/altas/:id";

/** La ruta de la ficha del alta `id`, sin la ruta del panel por delante. */
export function rutaDeLaFichaDelAlta(id: number): string {
  return `${RUTA_DE_ALTAS}/${id}`;
}

/** Lo que le falta hacer a un cliente que acaba de recibir sus accesos: el inicio de su espacio. */
export const RUTA_DE_PRIMEROS_PASOS = "/primeros-pasos";

/**
 * Una ruta del panel con la ruta del panel por delante (`/admin` por defecto, o la que esté configurada).
 * Sin `path` es la del propio panel. Pura, para que la usen también los componentes de cliente.
 */
export function rutaDelPanel(rutaDelAdmin: string, path: string): string {
  return `${rutaDelAdmin.replace(/\/+$/, "")}${path}` || "/";
}
