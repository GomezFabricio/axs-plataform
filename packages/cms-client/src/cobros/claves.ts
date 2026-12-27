/**
 * Las claves del contrato de cobros (diseño de suscripciones y cobros, sección 19). Viven en un módulo sin Zod ni cliente
 * HTTP, a propósito: las importan el navegador del panel y los sitios por `@axs/cms-client/claves`, y con Zod pesarían en el
 * bundle (D84; `tests/cobros-claves.test.ts`). Los esquemas y las funciones del contrato van aparte y importan estas claves.
 */

/** Los planes. Cada uno tiene una conducta programada, por eso la clave vive en el código; sus montos y textos, en la lista de precios. */
export const CLAVES_DE_PLAN = ["generico", "aMedida"] as const;
export type ClaveDePlan = (typeof CLAVES_DE_PLAN)[number];

/** Los extras que se cobran una vez. */
export const CLAVES_DE_EXTRA = ["seccionAdicional", "seccionNueva", "cargaDeContenido", "dominio", "productoDeLujo"] as const;
export type ClaveDeExtra = (typeof CLAVES_DE_EXTRA)[number];

/** Cada cuánto se cobra la suscripción. */
export const PERIODICIDADES = ["mensual", "anual"] as const;
export type Periodicidad = (typeof PERIODICIDADES)[number];

/** La página del sitio de Axs donde está el botón de arrepentimiento (sección 14, D55 y D64). */
export const RUTA_DEL_ARREPENTIMIENTO = "/legales/arrepentimiento";
