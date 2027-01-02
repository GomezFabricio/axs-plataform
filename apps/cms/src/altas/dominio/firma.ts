import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Firmas y huellas del alta (DP3, D72). Un solo módulo para todo lo que el alta firma o resume con el secreto: el desafío
 * anti-bots, el token de la vista y las huellas de la clave y de la dirección. Cada uso tiene su etiqueta, y la clave de la
 * firma se deriva del secreto con ella: lo firmado con una etiqueta no vale con otra, ni como token de la vista previa del
 * panel (`secciones/vistaPrevia/token.ts`, que usa la suya y no se toca).
 *
 * Lo firmado es `base64url(datos)`, un punto y `base64url(HMAC-SHA256(datos codificados))`.
 */

/** La huella de la clave del alta (`huellaDeLaClave`). */
export const ETIQUETA_DE_LA_CLAVE = "alta-clave";
/** La huella de la dirección de la persona. */
export const ETIQUETA_DE_LA_DIRECCION = "alta-direccion";
/** El desafío anti-bots. */
export const ETIQUETA_DEL_DESAFIO = "alta-desafio";
/** El token de la vista del alta. */
export const ETIQUETA_DE_LA_VISTA_PREVIA = "alta-vista-previa";

function claveDe(secreto: string, etiqueta: string): Buffer {
  return createHmac("sha256", secreto).update(etiqueta).digest();
}

function firmaDe(codificado: string, secreto: string, etiqueta: string): Buffer {
  return createHmac("sha256", claveDe(secreto, etiqueta)).update(codificado).digest();
}

/** Firma `datos` con el secreto y la etiqueta. Lanza sin secreto: firmar con una clave vacía no protege nada. */
export function firmarConEtiqueta(datos: string, secreto: string, etiqueta: string): string {
  if (secreto === "") throw new Error("No se puede firmar sin secreto.");
  const codificado = Buffer.from(datos, "utf8").toString("base64url");
  return `${codificado}.${firmaDe(codificado, secreto, etiqueta).toString("base64url")}`;
}

/** La huella de `valor`: HMAC-SHA256 con la clave de la etiqueta, en hexadecimal. Lanza sin secreto. */
export function huellaConEtiqueta(valor: string, secreto: string, etiqueta: string): string {
  if (secreto === "") throw new Error("No se puede sacar una huella sin secreto.");
  return createHmac("sha256", claveDe(secreto, etiqueta)).update(valor).digest("hex");
}

/** El alfabeto de base64url: lo único que puede haber a cada lado del punto (los datos pueden estar vacíos; la firma, no). */
const TRAMO_DE_LOS_DATOS = /^[A-Za-z0-9_-]*$/;
const TRAMO_DE_LA_FIRMA = /^[A-Za-z0-9_-]+$/;

/**
 * Los datos de un texto firmado con `firmarConEtiqueta`, o `null` si es más largo que `largoMaximo`, no tiene la forma, la
 * firma no coincide (otros datos, otro secreto, otra etiqueta) o no hay secreto. Nunca lanza: lo que no se puede leer no está
 * firmado. Compara con `timingSafeEqual`.
 */
export function leerFirmado(texto: string, secreto: string, etiqueta: string, largoMaximo: number): string | null {
  if (secreto === "" || texto.length > largoMaximo) return null;
  const partes = texto.split(".");
  if (partes.length !== 2) return null;
  const [codificado, firma] = partes as [string, string];
  // `Buffer.from(..., "base64url")` ignora los caracteres que no son del alfabeto: sin esta forma, `datos!` valdría como `datos`.
  if (!TRAMO_DE_LOS_DATOS.test(codificado) || !TRAMO_DE_LA_FIRMA.test(firma)) return null;

  const esperada = firmaDe(codificado, secreto, etiqueta);
  const recibida = Buffer.from(firma, "base64url");
  // `timingSafeEqual` exige el mismo largo; una firma de otro largo no coincide.
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) return null;
  // El último carácter de una firma de 32 bytes lleva 2 bits que sobran y `Buffer` los ignora: cuatro textos darían los mismos
  // bytes y un desafío tendría cuatro huellas. Solo vale la ortografía canónica. (Los datos no tienen este problema: la firma
  // se calcula sobre su texto exacto, así que cambiarles un carácter la invalida.)
  if (recibida.toString("base64url") !== firma) return null;
  return Buffer.from(codificado, "base64url").toString("utf8");
}
