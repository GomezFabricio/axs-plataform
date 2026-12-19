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

/**
 * La forma de un slug que sirve de subdominio (DP17, D52): una etiqueta de nombre de dominio escrita como la dicen los
 * navegadores, en minúsculas ASCII. De 1 a 63 caracteres (el tope de una etiqueta), letras sin tildes, números y guion,
 * y sin guion al principio ni al final. La exige `clientas.slug` al guardar, el CMS antes de poner un slug en una
 * dirección y la aplicación genérica antes de resolver un host: así un valor de otra forma nunca llega a
 * `https://<slug>.<dominio>` ni a la dirección del CMS que pide el sitio.
 */
const ETIQUETA_DE_SUBDOMINIO = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** ¿Sirve este texto como subdominio? No recorta ni cambia mayúsculas: se juzga tal cual está. */
export function esSlugDeSubdominio(slug: string): boolean {
  return ETIQUETA_DE_SUBDOMINIO.test(slug);
}
