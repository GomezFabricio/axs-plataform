/**
 * La forma de un slug que sirve de subdominio (DP17, D52): una etiqueta de nombre de dominio escrita como la dicen los
 * navegadores, en minúsculas ASCII. De 1 a 63 caracteres (el tope de una etiqueta), letras sin tildes, números y guion,
 * y sin guion al principio ni al final. Es lo que valida `clientas.slug` y lo que se exige antes de poner un slug en una
 * dirección, así un valor guardado de otra forma nunca llega a un `https://<slug>.<dominio>`.
 */
const ETIQUETA_DE_SUBDOMINIO = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** ¿Sirve este texto como subdominio? No recorta ni cambia mayúsculas: se juzga tal cual está guardado. */
export function esSlugDeSubdominio(slug: string): boolean {
  return ETIQUETA_DE_SUBDOMINIO.test(slug);
}

/** El mensaje del panel y de la API cuando el slug no tiene esa forma. */
export const MENSAJE_DEL_SLUG_QUE_NO_SIRVE_DE_SUBDOMINIO =
  "Usá solo minúsculas sin tildes, números y guiones, hasta 63 caracteres y sin guion al principio ni al final: es la dirección del sitio.";
