/**
 * Los textos que escribe la aplicación genérica porque no hay CMS del cual leerlos (DP13, D37): el 404, que se dibuja cuando
 * no hay sitio, y los dos de la página que explica que la vista previa venció o no se pudo abrir (la tarea 9), iguales a los del
 * sitio de Sabrina (`lib/textosDeLaVistaPrevia.ts`), y los dos del error de todo el sitio (`app/global-error.tsx`). Ningún `.tsx` escribe un texto: los lee de acá. La página de «sitio no
 * disponible» del proyecto 5 reemplazará al 404.
 */
export const TEXTOS_DE_LA_APLICACION = {
  noEncontrado: "No encontramos este sitio.",
  tituloDeLaVistaPrevia: "La vista previa venció o no se pudo abrir",
  explicacionDeLaVistaPrevia: "Por seguridad, la vista previa dura pocos minutos. Volvé al panel y abrila de nuevo con el botón «Vista previa».",
  /** Los dos de la vista del alta (`/vista-previa/alta`) cuando no se puede mostrar el borrador (el token no vale, o son demasiados pedidos): la persona no tiene panel, y sin decir cuánto dura la vista previa. */
  tituloDeLaVistaDelAlta: "No pudimos mostrar la vista previa",
  explicacionDeLaVistaDelAlta: "Recargá la página para verla de nuevo.",
  /** Los dos de `app/global-error.tsx`, si falla el layout raíz: la excepción de D104 de marca personal, iguales en los tres sitios. */
  errorGlobal: "No pudimos mostrar esta página.",
  volverAIntentar: "Volver a intentar",
} as const;
