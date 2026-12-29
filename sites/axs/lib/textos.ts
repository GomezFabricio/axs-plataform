/**
 * Todo texto que escribe el sitio de Axs: ningún `.tsx` escribe uno (un test lo exige). Los del recorrido del alta son del código
 * (D29, D57: cambian con el formulario, no con el negocio) y van en `alta`; los de los correos y las condiciones son parámetros del
 * CMS. Voseo, sin raya larga. El proyecto 7 suma acá los de sus páginas.
 */
export const TEXTOS_DEL_SITIO = {
  marca: "Axs",
  /** Para quien navega con teclado: salta la cabecera. */
  saltarAlContenido: "Saltar al contenido",
  /** El enlace que lleva la cabecera y el pie, siempre (Resolución 424/2020, D56 y D61). */
  arrepentimiento: "Botón de arrepentimiento",
  /** La etiqueta del marcador de la marca en la cabecera, para quien no ve el logotipo. */
  irAlInicio: "Axs, ir al inicio",
  /** El pie: el enlace a las condiciones del alta (D56). */
  condiciones: "Condiciones del alta",
  /** La etiqueta de la lista de enlaces fijos del pie. */
  enlacesLegales: "Enlaces legales",
  noEncontrado: "Esta página no existe.",
  /** Los textos del recorrido del alta: las tareas 14, 16 y 17 los suman. */
  alta: {},
} as const;
