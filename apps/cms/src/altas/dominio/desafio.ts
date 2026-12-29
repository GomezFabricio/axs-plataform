import { createHash, randomBytes } from "node:crypto";
import { bitsEnCeroAlComienzo, textoDeLaPrueba } from "@axs/cms-client/claves";
import { ETIQUETA_DEL_DESAFIO, firmarConEtiqueta, leerFirmado } from "./firma";

/**
 * El desafío anti-bots del alta (diseño, sección 7, D11, D46): una prueba de trabajo sin terceros. El servidor emite un desafío
 * firmado; el navegador busca, mientras la persona contesta, un número tal que `SHA-256(desafio + ":" + numero)` empiece con
 * tantos bits en cero como diga el desafío (`resolverDesafio` de `@axs/cms-client/claves`). El servidor verifica sin guardar
 * nada: la firma, la ventana de tiempo y los bits. Que un desafío valga una sola vez lo decide quien lo gasta, con la huella.
 */

/**
 * La dificultad según la ocupación del tope de vistas previas sin pagar (D46): por debajo de la mitad, 16 bits; por debajo del 80
 * %, 18; de ahí en adelante, 20. Cada fila vale mientras la ocupación sea menor que su `hasta`.
 */
export const DIFICULTADES_DEL_DESAFIO = [
  { hasta: 0.5, bits: 16 },
  { hasta: 0.8, bits: 18 },
  { hasta: Infinity, bits: 20 },
] as const;

/** Antes de esto, el desafío no vale: una persona no contesta cuatro preguntas en menos. */
export const MINIMO_DEL_DESAFIO_MS = 3_000;
/** Pasado esto, el desafío no vale. */
export const MAXIMO_DEL_DESAFIO_MS = 2 * 60 * 60_000;
/** Un desafío firmado mide unos 130 caracteres: lo que pasa de acá no es uno y no vale la pena decodificarlo. */
export const LARGO_MAXIMO_DEL_DESAFIO = 600;

const BYTES_DE_LA_SAL = 16;
const LARGO_MAXIMO_DE_LA_SAL = 64;
const MAXIMO_DE_BITS = 32;
/** Un número canónico: sin ceros a la izquierda, signo ni exponente, de hasta 15 cifras. Una sola forma de escribir cada solución. */
const FORMA_DE_LA_SOLUCION = /^(0|[1-9][0-9]{0,14})$/;

/** Los bits de la prueba de trabajo para una ocupación del tope (de 0 a 1). Lo que no es un número da la más alta. */
export function dificultadPara(ocupacion: number): number {
  for (const { hasta, bits } of DIFICULTADES_DEL_DESAFIO) if (ocupacion < hasta) return bits;
  return DIFICULTADES_DEL_DESAFIO[DIFICULTADES_DEL_DESAFIO.length - 1]!.bits;
}

function esDificultadValida(bits: unknown): bits is number {
  return typeof bits === "number" && Number.isInteger(bits) && bits >= 1 && bits <= MAXIMO_DE_BITS;
}

/**
 * Un desafío nuevo: `base64url({ sal, emitido, bits })`, un punto y su firma con la etiqueta del desafío. La dificultad va
 * firmada adentro: nadie la baja. `azar` es de los tests.
 */
export function emitirDesafio(secreto: string, dificultad: number, ahora: Date, azar: (largo: number) => Uint8Array = randomBytes): string {
  if (!esDificultadValida(dificultad)) throw new Error(`La dificultad del desafío tiene que ser un entero de 1 a ${MAXIMO_DE_BITS}.`);
  const sal = Buffer.from(azar(BYTES_DE_LA_SAL)).toString("base64url");
  return firmarConEtiqueta(JSON.stringify({ sal, emitido: ahora.getTime(), bits: dificultad }), secreto, ETIQUETA_DEL_DESAFIO);
}

/** Los datos de un desafío firmado y bien formado, o `null`. */
function leerDesafio(desafio: string, secreto: string): { emitido: number; bits: number } | null {
  const texto = leerFirmado(desafio, secreto, ETIQUETA_DEL_DESAFIO, LARGO_MAXIMO_DEL_DESAFIO);
  if (texto === null) return null;
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return null;
  }
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) return null;
  const { sal, emitido, bits } = datos as Record<string, unknown>;
  if (typeof sal !== "string" || sal === "" || sal.length > LARGO_MAXIMO_DE_LA_SAL) return null;
  if (typeof emitido !== "number" || !Number.isFinite(emitido) || !esDificultadValida(bits)) return null;
  return { emitido, bits };
}

/** La huella de un desafío: su SHA-256 en hexadecimal. Quien lo gasta la guarda con índice único (`crearAlta`). */
export function huellaDelDesafio(desafio: string): string {
  return createHash("sha256").update(desafio).digest("hex");
}

/**
 * ¿Resuelve `solucion` este desafío? Exige la firma, que hayan pasado entre 3 segundos y 2 horas desde que se emitió y los bits en
 * cero que dice el desafío. La huella es el SHA-256 del desafío en hexadecimal: quien lo gasta la guarda con índice único.
 * Nunca lanza: lo que no se puede leer no resuelve nada.
 */
export function verificarSolucion(desafio: string, solucion: string, secreto: string, ahora: Date): { ok: true; huella: string } | { ok: false } {
  const datos = leerDesafio(desafio, secreto);
  if (datos === null || !FORMA_DE_LA_SOLUCION.test(solucion)) return { ok: false };
  const edad = ahora.getTime() - datos.emitido;
  // Con una hora que no es un número, `edad` es `NaN` y ninguna de las dos comparaciones se cumple.
  if (!(edad >= MINIMO_DEL_DESAFIO_MS && edad <= MAXIMO_DEL_DESAFIO_MS)) return { ok: false };
  const resumen = createHash("sha256").update(textoDeLaPrueba(desafio, solucion)).digest();
  if (bitsEnCeroAlComienzo(resumen) < datos.bits) return { ok: false };
  return { ok: true, huella: huellaDelDesafio(desafio) };
}
