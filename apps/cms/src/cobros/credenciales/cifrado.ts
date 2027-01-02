import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * El cifrado de las credenciales de Mercado Pago de Axs guardadas en la base (D92, regla 1): AES-256-GCM con `node:crypto`, sin
 * ninguna dependencia. Cada valor lleva su IV de 12 bytes al azar y la etiqueta de autenticación de 16 junto a los datos, en un solo
 * texto: `v1.<iv>.<etiqueta>.<datos>`, cada parte en base64url. El nombre de la credencial va como dato adicional autenticado: el
 * cifrado del token no se descifra en el lugar de la clave de los avisos.
 *
 * La clave vive solo en el entorno del servidor (`CLAVE_DE_CIFRADO_DE_CREDENCIALES`, base64 de 32 bytes exactos), nunca en la base: la
 * base sola, o una copia, no alcanza para leer las credenciales. Ningún error de este módulo lleva el valor ni el cifrado.
 */

export const VARIABLE_DE_LA_CLAVE_DE_CIFRADO = "CLAVE_DE_CIFRADO_DE_CREDENCIALES";

export const MENSAJE_SIN_CLAVE_DE_CIFRADO = "Falta configurar la clave de cifrado del servidor: sin ella no se pueden guardar las credenciales.";

const ALGORITMO = "aes-256-gcm";
const VERSION = "v1";
const BYTES_DE_LA_CLAVE = 32;
const BYTES_DEL_IV = 12;
const BYTES_DE_LA_ETIQUETA = 16;
/** El base64 estándar, con relleno: lo que no cumple esto no es una clave, aunque `Buffer` lo leería salteando lo que sobra. */
const UN_BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const UN_BASE64URL = /^[A-Za-z0-9_-]+$/;

/** Descifrar no pudo: el cifrado no tiene forma, la clave es otra o alguien lo cambió. El mensaje nunca dice el valor. */
export class ErrorDeDescifrado extends Error {
  constructor() {
    super("No se pudo descifrar la credencial guardada.");
    this.name = "ErrorDeDescifrado";
  }
}

/** La clave de cifrado del entorno, o `null` si falta, está en blanco, no es base64 o no tiene 32 bytes exactos. */
export function claveDeCifrado(entorno: Readonly<Record<string, string | undefined>>): Buffer | null {
  const texto = entorno[VARIABLE_DE_LA_CLAVE_DE_CIFRADO]?.trim() ?? "";
  if (texto === "" || !UN_BASE64.test(texto)) return null;
  const clave = Buffer.from(texto, "base64");
  // El largo y la vuelta: un base64 que no es el canónico de esos bytes (relleno de más, bits sobrantes) tampoco es la clave.
  if (clave.length !== BYTES_DE_LA_CLAVE || clave.toString("base64") !== texto) return null;
  return clave;
}

function exigirLargoDeLaClave(clave: Buffer): void {
  if (clave.length !== BYTES_DE_LA_CLAVE) throw new RangeError("La clave de cifrado tiene que tener 32 bytes.");
}

/** Cifra `valor` con `clave`, atado a `contexto` (el nombre de la credencial). Cada llamada usa un IV nuevo. */
export function cifrar(valor: string, clave: Buffer, contexto: string): string {
  exigirLargoDeLaClave(clave);
  const iv = randomBytes(BYTES_DEL_IV);
  const cifrador = createCipheriv(ALGORITMO, clave, iv, { authTagLength: BYTES_DE_LA_ETIQUETA });
  cifrador.setAAD(Buffer.from(contexto, "utf8"));
  const datos = Buffer.concat([cifrador.update(valor, "utf8"), cifrador.final()]);
  const etiqueta = cifrador.getAuthTag();
  return [VERSION, iv.toString("base64url"), etiqueta.toString("base64url"), datos.toString("base64url")].join(".");
}

/** Descifra lo que dejó `cifrar` con la misma clave y el mismo contexto. Cualquier otra cosa lanza `ErrorDeDescifrado`. */
export function descifrar(cifrado: string, clave: Buffer, contexto: string): string {
  const partes = cifrado.split(".");
  if (partes.length !== 4 || partes[0] !== VERSION || clave.length !== BYTES_DE_LA_CLAVE) throw new ErrorDeDescifrado();
  const [, ivTexto, etiquetaTexto, datosTexto] = partes as [string, string, string, string];
  if (![ivTexto, etiquetaTexto, datosTexto].every((parte) => UN_BASE64URL.test(parte))) throw new ErrorDeDescifrado();
  const iv = Buffer.from(ivTexto, "base64url");
  const etiqueta = Buffer.from(etiquetaTexto, "base64url");
  if (iv.length !== BYTES_DEL_IV || etiqueta.length !== BYTES_DE_LA_ETIQUETA) throw new ErrorDeDescifrado();
  try {
    const descifrador = createDecipheriv(ALGORITMO, clave, iv, { authTagLength: BYTES_DE_LA_ETIQUETA });
    descifrador.setAAD(Buffer.from(contexto, "utf8"));
    descifrador.setAuthTag(etiqueta);
    return Buffer.concat([descifrador.update(Buffer.from(datosTexto, "base64url")), descifrador.final()]).toString("utf8");
  } catch {
    // El de `node:crypto` no lleva el valor, pero tampoco dice nada útil: el motivo es siempre el mismo para quien lo lee.
    throw new ErrorDeDescifrado();
  }
}
