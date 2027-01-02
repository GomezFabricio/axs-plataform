/**
 * Los textos que el sitio escribe porque no hay CMS del cual leerlos, como `TEXTOS_DE_LA_APLICACION` de la aplicación genérica
 * (D24 del proyecto 4): el 404, que se dibuja sin pedirle nada al CMS (puede ser lo que no responde). Ningún `.tsx` escribe un texto:
 * lo lee de acá. Los de la vista previa que venció siguen en `textosDeLaVistaPrevia.ts`, copiados de Sabrina.
 */
export const TEXTOS_DEL_SITIO = {
  noEncontrado: "No encontramos esta página.",
  /** Los dos de `app/global-error.tsx`, si falla el layout raíz: la excepción de D104 de marca personal, iguales en los sitios a medida. */
  errorGlobal: "No pudimos mostrar esta página.",
  volverAIntentar: "Volver a intentar",
} as const;
