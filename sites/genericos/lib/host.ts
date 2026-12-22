import { esSlugDeSubdominio, esSlugReservado } from "@axs/cms-client/claves";

/**
 * Qué sitio pide un host (diseño, sección 10): `<slug>.<dominioDeSitios>` da el `slug`, y cualquier otro host, ninguno. Es la
 * única función de la aplicación que lo decide, y la llama el proxy en cada pedido: así un host nunca ve otro sitio (foco 1
 * del plan). Los dominios propios de cada cliente llegan con el proyecto 8, sobre esta misma función.
 *
 * - El host se compara en minúsculas y sin el puerto (`ana.localhost:3102` con `localhost` da `ana`).
 * - Solo vale un subdominio de un nivel: `x.y.<dominio>`, el dominio solo u otro dominio no dan slug.
 * - Un slug reservado (`www`, `s`, `muestrario`, ...) no es de nadie (DP6), y uno que no es una etiqueta de subdominio
 *   tampoco: el slug viaja a la dirección del CMS, y solo pasa lo que `clientas.slug` acepta (D52).
 * - Sin `dominioDeSitios` (la variable ausente o vacía) ningún host da slug.
 *
 * Importa solo `@axs/cms-client/claves`, sin Zod: corre en el proxy.
 */
export function resolverSlug(host: string | null, dominioDeSitios: string): string | null {
  const dominio = dominioDeSitios.trim().toLowerCase();
  if (host === null || dominio === "") return null;
  const sinPuerto = host.trim().toLowerCase().replace(/:\d+$/, "");
  const sufijo = `.${dominio}`;
  if (!sinPuerto.endsWith(sufijo)) return null;
  const slug = sinPuerto.slice(0, -sufijo.length);
  if (!esSlugDeSubdominio(slug) || esSlugReservado(slug)) return null;
  return slug;
}
