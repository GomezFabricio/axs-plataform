/**
 * El ritmo con que `/alta/listo/<referencia>` le pregunta al CMS cómo va el pago (diseño, sección 9; D59). Es de la pantalla y de nadie más:
 * el CMS limita `GET /api/altas/estado/<referencia>` a 60 por minuto por dirección, y cada persona pregunta desde su navegador, con su dirección.
 *
 * - Cada 3 segundos durante los dos primeros minutos, que es cuando Mercado Pago confirma casi siempre; después cada 15.
 * - Tras un fallo (la red, un 500, un 429), nunca antes de 15 segundos: no se castiga a un CMS que ya está en problemas. Un 429 que dice cuánto
 *   esperar (`Retry-After`) se respeta si pide más.
 * - A la media hora deja de preguntar sola. Quien siga mirando la pantalla lo pide con «Revisar de nuevo», que empieza el ritmo otra vez.
 *   Una transferencia puede tardar un día hábil: una pestaña olvidada no pregunta para siempre.
 */

export const ESPERA_AL_PRINCIPIO_MS = 3_000;
export const ESPERA_DESPUES_MS = 15_000;
/** Cuánto dura el ritmo de 3 segundos, contado desde la primera pregunta. */
export const DURACION_DEL_RITMO_RAPIDO_MS = 2 * 60_000;
/** Después de un fallo, lo menos que se espera para volver a preguntar. */
export const ESPERA_TRAS_UN_FALLO_MS = 15_000;
/** Cuánto se pregunta sola la pantalla antes de ofrecer «Revisar de nuevo». */
export const MAXIMO_DE_ESPERA_MS = 30 * 60_000;

/** La forma de la referencia de un alta (`nuevaReferencia()` del CMS): 24 letras minúsculas y dígitos del 2 al 7 en base32. */
export const FORMA_DE_LA_REFERENCIA = /^[a-z2-7]{24}$/;

/** Cuánto esperar para la próxima pregunta, según cuánto hace que se empezó a preguntar. */
export function esperaHastaLaProxima(transcurridoMs: number): number {
  return transcurridoMs < DURACION_DEL_RITMO_RAPIDO_MS ? ESPERA_AL_PRINCIPIO_MS : ESPERA_DESPUES_MS;
}

/** Lo que se espera tras un fallo: lo habitual de ese momento, pero no menos de `ESPERA_TRAS_UN_FALLO_MS`, ni menos de lo que pidió el CMS. */
export function esperaTrasUnFallo(transcurridoMs: number, reintentarEnSegundos?: number): number {
  return Math.max(esperaHastaLaProxima(transcurridoMs), ESPERA_TRAS_UN_FALLO_MS, (reintentarEnSegundos ?? 0) * 1_000);
}
