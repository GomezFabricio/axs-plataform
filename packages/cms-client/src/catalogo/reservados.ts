/**
 * Los slugs que ningún cliente puede tener: son subdominios del sistema (`www`, `api`, `panel`, ...) o rutas de la
 * aplicación genérica (`s`, la ruta interna por slug, y `muestrario`). Con uno de estos, la dirección del sitio
 * (`<slug>.<dominio de sitios>`) chocaría con algo que no es un sitio. Vive acá, sin Zod, porque lo usan el CMS (para
 * rechazar el slug de un cliente) y el proxy de la aplicación genérica (para no resolverlo), que lo importa por
 * `@axs/cms-client/claves` (DP6).
 */
export const SLUGS_RESERVADOS = ["www", "api", "cms", "panel", "admin", "app", "axs", "mail", "static", "vista-previa", "s", "muestrario"] as const;

/** Si el slug es uno de los reservados, sin importar mayúsculas (`WWW` y `Panel` también lo son). */
export function esSlugReservado(slug: string): boolean {
  return (SLUGS_RESERVADOS as readonly string[]).includes(slug.toLowerCase());
}
