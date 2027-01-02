import { randomBytes } from "node:crypto";

/**
 * Todo monto es un número entero de pesos: ningún precio de Axs tiene centavos y la coma flotante no sirve para dinero (D23).
 * Un descuento que da decimales se redondea hacia abajo al peso, a favor de la clienta.
 */
export type Pesos = number & { readonly __pesos: true };

/** Un monto en pesos: lanza si no es un entero no negativo que un número pueda guardar sin perder un peso. */
export function pesos(n: number): Pesos {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`Un monto en pesos es un entero no negativo, no ${n}.`);
  return n as Pesos;
}

/**
 * El `porcentaje` por ciento del monto, redondeado hacia abajo al peso. Para un precio con descuento se pasa lo que se paga:
 * `porcentajeHaciaAbajo(precio, 100 - descuento)`. La cuenta es de enteros (monto × porcentaje y el resto de dividir por 100),
 * sin pasar por una división decimal.
 */
export function porcentajeHaciaAbajo(monto: Pesos, porcentaje: number): Pesos {
  if (!Number.isInteger(porcentaje) || porcentaje < 0 || porcentaje > 100) {
    throw new RangeError(`Un porcentaje es un entero de 0 a 100, no ${porcentaje}.`);
  }
  const producto = monto * porcentaje;
  return pesos((producto - (producto % 100)) / 100);
}

const ALFABETO_BASE_32 = "abcdefghijklmnopqrstuvwxyz234567";
const BYTES_DE_UNA_REFERENCIA = 15;

/**
 * Una referencia nueva (DP4): 15 bytes al azar en base 32 sin relleno y en minúsculas, 24 caracteres. Es larga y al azar para que
 * nadie pueda adivinar la de otra clienta: la pantalla de vuelta del checkout se abre con ella y no pide sesión.
 */
export function nuevaReferencia(): string {
  let referencia = "";
  let acumulado = 0;
  let bits = 0;
  for (const byte of randomBytes(BYTES_DE_UNA_REFERENCIA)) {
    acumulado = (acumulado << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      referencia += ALFABETO_BASE_32[(acumulado >>> (bits - 5)) & 31];
      bits -= 5;
    }
    acumulado &= (1 << bits) - 1;
  }
  return referencia;
}
