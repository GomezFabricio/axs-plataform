import { debeSerEstatica } from "../estatica";
import type { DatosDelNavegador } from "../navegador";
import { rutaDelMaterial, type MaterialDeGiro } from "../tipos";

/**
 * Qué archivo del giro baja cada navegador y cuándo (DP7 del rediseño de los sitios). Pura salvo `puedeReproducirWebm`, que le pregunta
 * al navegador.
 */

/** Desde este ancho de pantalla, el giro de 1080; debajo, el de 720. */
export const ANCHO_DEL_GIRO_GRANDE = 900;

/** El ancho que ocupa el giro, para que el navegador elija el tamaño del cuadro quieto: la mitad de la pantalla o la pantalla entera. */
export const TAMANOS_DEL_GIRO = `(max-width: ${ANCHO_DEL_GIRO_GRANDE - 1}px) 100vw, 46vw`;

/** El video recibe su fuente recién a una pantalla de distancia: lo dice un `IntersectionObserver` con este margen. */
export const MARGEN_DE_LA_FUENTE = "100% 0px";

/** Las medidas del giro grande (3:4): el `width` y el `height` del cuadro y del video, que reservan su lugar antes de que lleguen. */
export const MEDIDAS_DEL_GIRO = { ancho: 1080, alto: 1440 } as const;

/** El archivo del bucle para una pantalla: 720 debajo de 900 px de ancho y 1080 desde ahí; WebM si el navegador lo reproduce, si no MP4. */
export function fuenteDelGiro(material: MaterialDeGiro, { ancho, puedeWebm }: { ancho: number; puedeWebm: boolean }): string {
  const tamano = ancho < ANCHO_DEL_GIRO_GRANDE ? material.bucle.chico : material.bucle.grande;
  return rutaDelMaterial(puedeWebm ? tamano.webm : tamano.mp4);
}

/** Si el navegador reproduce WebM con VP9 (el formato del giro): Chrome, Firefox y Edge sí; Safari viejo, no. */
export function puedeReproducirWebm(): boolean {
  return document.createElement("video").canPlayType('video/webm; codecs="vp9"') !== "";
}

/**
 * Si la conexión no da para el giro: con ahorro de datos o una conexión lenta (`debeSerEstatica`, ADR-007 punto 4), y también antes de
 * hidratar (`useNavegador` todavía no sabe nada), así el servidor y la primera pasada del cliente coinciden.
 */
export function conexionSinGiro(navegador: DatosDelNavegador | null): boolean {
  if (navegador === null) return true;
  return debeSerEstatica({ seMueve: true, ahorroDeDatos: navegador.ahorroDeDatos, tipoDeConexion: navegador.tipoDeConexion, hayMaterial: true });
}
