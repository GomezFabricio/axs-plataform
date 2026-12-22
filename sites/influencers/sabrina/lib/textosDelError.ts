/**
 * Los dos textos de `app/global-error.tsx`, lo que se ve si falla el layout raíz: no hay CMS del cual leerlos (puede ser lo que
 * falló). Son la excepción de D104 de marca personal, iguales en los tres sitios. Ningún `.tsx` escribe un texto: los lee de acá.
 */
export const TEXTOS_DEL_ERROR = {
  errorGlobal: "No pudimos mostrar esta página.",
  volverAIntentar: "Volver a intentar",
} as const;
