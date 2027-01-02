import { ETIQUETA_DE_LA_VISTA_PREVIA, firmarConEtiqueta, leerFirmado } from "./firma";

/**
 * El token de la vista del alta (diseño del alta con vista previa, sección 8; DP3, DP4, D59 y D72). Le da a la aplicación genérica la
 * forma de pedirle al CMS el borrador de un alta sin darle a nadie una sesión: es `base64url({ alta, sitio, clave, vence })`, un punto y
 * su firma con la etiqueta `alta-vista-previa` (`firma.ts`). La del token de la vista previa del panel (`secciones/vistaPrevia/token.ts`)
 * es otra, así que uno no vale como el otro.
 *
 * El token solo dice qué alta, qué sitio y con qué clave se sacó: lo que se puede ver lo decide el CMS cada vez que lo usa (el alta
 * sigue vigente, el sitio es el suyo, el host es el de su cliente). `clave` son los primeros 8 caracteres de la huella de la clave del
 * enlace: después de «Enlace nuevo» la huella cambia y un token sacado con la clave anterior deja de valer en el momento (D59).
 */

/** Cuánto vale un token de la vista del alta (DP4). La pantalla pide un resumen nuevo, con un token nuevo, antes de que venza. */
export const VIDA_DEL_TOKEN_DEL_ALTA_EN_MINUTOS = 30;

/** Cuántos caracteres de la huella de la clave lleva el token (D59). */
export const LARGO_DE_LA_CLAVE_DEL_TOKEN = 8;

/**
 * Pasados cuántos minutos desde su creación, pedir el resumen con una prueba de trabajo nueva, o cambiar la paleta, cuenta como volver
 * a abrir una vista previa (D46 y D60, DP4).
 */
export const MINUTOS_PARA_CONTAR_COMO_REABIERTA = 10;

/** Cuántas veces «Pagar» puede pedir una suscripción o un débito nuevos para la misma alta (diseño, sección 9, D52). */
export const INTENTOS_DE_PAGO_MAXIMOS = 3;

/** Cuánto espera la vuelta de un alta pagada por su correo de accesos antes de decir que se demoró (diseño, sección 9, D59). */
export const MINUTOS_DE_UN_ENVIO_COLGADO = 10;

/**
 * Cuántas veces el sistema entrega los accesos de una alta (diseño, sección 10, D44, D79): la entrega y sus reintentos de `altas:avanzar`.
 * Sin tope, un correo que nunca sale (sin adaptador, un servidor caído) cambiaría la provisoria de la persona en cada corrida para
 * siempre. Pasado el tope queda a la vista de Axs en «Pagadas» y lo resuelve «Reenviar accesos», que no lo cuenta.
 */
export const INTENTOS_DE_ACCESOS_MAXIMOS = 5;

/** Un token firmado de verdad mide unos 150 caracteres: lo que pasa de acá no es uno y no vale la pena decodificarlo. */
const LARGO_MAXIMO_DEL_TOKEN = 512;
const MILISEGUNDOS_POR_MINUTO = 60_000;
/** Los primeros caracteres de una huella: en minúsculas y hexadecimales, como las saca `huellaConEtiqueta`. */
const FORMA_DE_LA_CLAVE_DEL_TOKEN = new RegExp(`^[0-9a-f]{${LARGO_DE_LA_CLAVE_DEL_TOKEN}}$`);

export interface DatosDelTokenDelAlta {
  /** El id del documento de `altas`. */
  alta: number;
  /** El id del documento de `sitios`. */
  sitio: number;
  /** Los primeros 8 caracteres de la huella de la clave con la que se sacó. */
  clave: string;
  /** Cuándo vence, en milisegundos desde 1970. */
  vence: number;
}

function esIdEntero(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0;
}

/** Lo que lleva el token de una huella de la clave: sus primeros 8 caracteres. */
export function claveDelToken(huellaDeLaClave: string): string {
  return huellaDeLaClave.slice(0, LARGO_DE_LA_CLAVE_DEL_TOKEN);
}

/** Firma un token para esa alta y ese sitio, que vence `VIDA_DEL_TOKEN_DEL_ALTA_EN_MINUTOS` después de `ahora`. Lanza ante datos que el token no puede llevar. */
export function firmarTokenDelAlta(datos: Pick<DatosDelTokenDelAlta, "alta" | "sitio" | "clave">, secreto: string, ahora: Date): string {
  if (!esIdEntero(datos.alta) || !esIdEntero(datos.sitio) || !FORMA_DE_LA_CLAVE_DEL_TOKEN.test(datos.clave)) {
    throw new Error("El token de la vista del alta lleva ids enteros positivos y la clave de 8 caracteres hexadecimales.");
  }
  const cuerpo: DatosDelTokenDelAlta = {
    alta: datos.alta,
    sitio: datos.sitio,
    clave: datos.clave,
    vence: ahora.getTime() + VIDA_DEL_TOKEN_DEL_ALTA_EN_MINUTOS * MILISEGUNDOS_POR_MINUTO,
  };
  return firmarConEtiqueta(JSON.stringify(cuerpo), secreto, ETIQUETA_DE_LA_VISTA_PREVIA);
}

/**
 * Lo que dice un token, o `null` si está mal formado, la firma no coincide (otros datos, otro secreto, otra etiqueta, por ejemplo el
 * token de la vista previa del panel), le falta o le sobra algo de lo que tiene que llevar o ya venció. Nunca lanza: lo que no se puede
 * leer no es un token. Solo devuelve los cuatro campos, aunque el firmado traiga más.
 */
export function leerTokenDelAlta(token: string, secreto: string, ahora: Date): DatosDelTokenDelAlta | null {
  const texto = leerFirmado(token, secreto, ETIQUETA_DE_LA_VISTA_PREVIA, LARGO_MAXIMO_DEL_TOKEN);
  if (texto === null) return null;
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return null;
  }
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) return null;
  const { alta, sitio, clave, vence } = datos as Record<string, unknown>;
  if (!esIdEntero(alta) || !esIdEntero(sitio) || typeof clave !== "string" || !FORMA_DE_LA_CLAVE_DEL_TOKEN.test(clave)) return null;
  if (typeof vence !== "number" || !Number.isFinite(vence) || ahora.getTime() >= vence) return null;
  return { alta, sitio, clave, vence };
}
