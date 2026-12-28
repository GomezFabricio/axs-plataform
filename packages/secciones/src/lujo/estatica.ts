/**
 * Cuándo una sección de lujo se dibuja en su versión estática (diseño del molde de perfumerías, sección 8.1, y DP6). Pura y sin
 * React: el componente le da lo que sabe del navegador y le suma la espera del primer video (`ESPERA_DEL_PRIMER_VIDEO`), que esta
 * función no puede saber.
 */

export interface EntradaDeLaVersionEstatica {
  /** Lo que dice `useSeMueve`: falso con menos movimiento o con el estilo `sin-animacion`. */
  seMueve: boolean;
  /** `navigator.connection.saveData`; falso si el navegador no lo dice. */
  ahorroDeDatos: boolean;
  /** `navigator.connection.effectiveType` (`slow-2g`, `2g`, `3g`, `4g`), o nulo si el navegador no lo dice (Safari, Firefox). */
  tipoDeConexion: string | null;
  /** Si el manifiesto tiene el material de todas las diapositivas. */
  hayMaterial: boolean;
}

/** Las conexiones con las que el video no llega a tiempo: la versión estática. */
export const CONEXIONES_LENTAS: readonly string[] = ["slow-2g", "2g", "3g"];

/** Lo que espera el componente a que el primer video pueda reproducirse antes de quedarse con la versión estática. */
export const ESPERA_DEL_PRIMER_VIDEO = 4000;

/**
 * En la pista de la pasarela de giros, lo que un tramo tiene que quedar activo antes de que su video reciba la fuente (M2 de la tarea 9,
 * medido en Chromium en la tarea 17): al saltar con el índice, los tramos que pasan de largo quedan activos de 65 a 200 ms, y sin esta
 * espera cada uno pedía su video entero.
 */
export const ESPERA_DE_LA_FUENTE_EN_LA_PISTA = 400;

/**
 * Lo más que dura el movimiento que arranca solo, sin que nadie lo pida (WCAG 2.2.2, D64): pasado eso, la pasarela queda quieta en
 * el póster. Lo que dispara la persona con los controles no cuenta.
 */
export const LIMITE_DEL_MOVIMIENTO_SOLO = 5000;

/**
 * Sí con menos movimiento, con ahorro de datos, con una conexión lenta o sin material. Sin saber la conexión, no: decide la espera
 * del primer video.
 */
export function debeSerEstatica({ seMueve, ahorroDeDatos, tipoDeConexion, hayMaterial }: EntradaDeLaVersionEstatica): boolean {
  if (!seMueve || ahorroDeDatos || !hayMaterial) return true;
  return tipoDeConexion !== null && CONEXIONES_LENTAS.includes(tipoDeConexion);
}
