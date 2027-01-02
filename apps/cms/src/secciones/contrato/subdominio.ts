/**
 * La forma de un slug que sirve de subdominio (DP17, D52) vive en `@axs/cms-client/claves`, porque también la exige la
 * aplicación genérica antes de resolver un host (D64). Acá queda el mensaje del panel y de la API.
 */
export { esSlugDeSubdominio } from "@axs/cms-client/claves";

/** El mensaje del panel y de la API cuando el slug no tiene esa forma. */
export const MENSAJE_DEL_SLUG_QUE_NO_SIRVE_DE_SUBDOMINIO =
  "Usá solo minúsculas sin tildes, números y guiones, hasta 63 caracteres y sin guion al principio ni al final: es la dirección del sitio.";
