/**
 * La cookie `axs_alta` (DP6): la clave de la vista previa que quedó a medias, para que `/alta` ofrezca retomarla.
 *
 * Su vida (tarea 16, decisión sobre el handoff de la 14):
 * - **Es una pista, nunca una prueba.** `/alta` la confirma con el CMS antes de mostrar «Seguir con mi vista previa»; si el CMS no
 *   reconoce la clave (vencida, pagada, descartada o inexistente), el aviso no se muestra.
 * - **Vence con el alta.** Al abrir (`/alta/abrir/<clave>`) se guarda hasta el `venceEl` que dice el CMS; un alta de Axs no vence sola y
 *   un CMS que no contesta no dice nada: ahí, la vida máxima de una vista previa reabierta (7 días, `diasDeLaVistaPrevia`).
 * - **Solo la guarda `abrir`**, y solo si el CMS la reconoce. Una pantalla de Next no puede borrarla al ver que murió: queda hasta que
 *   vence o hasta que otro `abrir` la reemplaza; sin efecto, porque se la confirma cada vez.
 */
export const NOMBRE_DE_LA_COOKIE_DEL_ALTA = "axs_alta";

/** Lo más que dura una vista previa (el parámetro `diasDeLaVistaPrevia` de reabierta, 7 días): la cookie no vive más. */
export const VIDA_MAXIMA_DE_LA_COOKIE_EN_MS = 7 * 24 * 60 * 60_000;

/**
 * Hasta cuándo vale la cookie de un alta que vence el `venceEl` (ISO). Sin `venceEl` (un alta de Axs no vence sola, o el CMS no contestó), o con
 * uno que no se entiende o que ya pasó, la vida máxima de una vista previa.
 */
export function vencimientoDeLaCookie(venceEl: string | null, ahora: Date): Date {
  const tope = new Date(ahora.getTime() + VIDA_MAXIMA_DE_LA_COOKIE_EN_MS);
  if (venceEl === null) return tope;
  const vence = new Date(venceEl);
  // Una fecha que no se entiende, o que ya pasó, no alarga ni acorta nada: se usa el tope.
  if (Number.isNaN(vence.getTime()) || vence.getTime() <= ahora.getTime()) return tope;
  return vence.getTime() < tope.getTime() ? vence : tope;
}

/** Cómo se guarda: ilegible para el JavaScript de la página, sin viajar a otros sitios, solo por HTTPS fuera de desarrollo y solo bajo `/alta`. */
export function opcionesDeLaCookie(vence: Date): { httpOnly: true; sameSite: "lax"; secure: boolean; path: "/alta"; expires: Date } {
  return { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV !== "development", path: "/alta", expires: vence };
}
