/**
 * Las variables CSS que las secciones del paquete usan y que no son de la paleta: las pone el sitio (o su molde).
 * La paleta las pone `variablesDePaleta`; estas no, porque no las elige la clienta: son el carácter del sitio.
 * `README.md` dice qué más tiene que traer un sitio. Un test del paquete exige que todo `var(--x)` de `catalogo/` y
 * `basicos/` sea de la paleta o esté acá, y cada sitio comprueba que define las suyas.
 */
export const TOKENS_QUE_PONE_EL_SITIO = ["--fuente-titulos", "--fuente-texto", "--radio-sm", "--radio-lg", "--radio-pill"] as const;

export type TokenQuePoneElSitio = (typeof TOKENS_QUE_PONE_EL_SITIO)[number];

/**
 * Qué vale un radio si el sitio no lo define: lo que valen hoy en el sitio de Sabrina. Cada uso lo escribe como
 * respaldo (`var(--radio-sm, 12px)`) para que un sitio que lo olvide no quede con esquinas cuadradas sin aviso.
 * Un test exige que los respaldos de las secciones sean estos valores. Las fuentes no llevan respaldo: sin la
 * variable, el navegador hereda la del documento.
 */
export const RESPALDO_DE_LOS_RADIOS: Readonly<Record<"--radio-sm" | "--radio-lg" | "--radio-pill", string>> = {
  "--radio-sm": "12px",
  "--radio-lg": "20px",
  "--radio-pill": "999px",
};
