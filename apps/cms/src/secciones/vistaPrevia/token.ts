import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * El token de la vista previa (DP14, sección 10 del diseño): deja ver el borrador de un sitio sin darle a quien lo
 * lleva una sesión. Es `base64url(JSON {sitio, persona, vence})`, un punto y la firma HMAC-SHA256 de esos datos.
 *
 * El token solo dice qué sitio, de quién y hasta cuándo. No dice qué puede ver esa persona: eso se decide cada
 * vez que se usa (el endpoint vuelve a mirar sus permisos), así quien pierde el permiso pierde también la vista
 * previa que ya había abierto.
 *
 * La clave de la firma se deriva del secreto con la etiqueta `"vista-previa"`: un valor firmado con el secreto
 * a secas, o con cualquier otra etiqueta, no vale como token de vista previa.
 */

/** Vida de un token para abrir la vista previa en una pestaña. */
export const VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS = 10;

/** Vida de un token de la vista al costado del editor (DP26), que viaja dentro del panel. La usa la tarea 16b. */
export const VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS = 120;

export interface DatosDelToken {
  /** El id del documento de `sitios`. */
  sitio: number;
  /** El id de la persona a quien se le firmó. */
  persona: number;
  /** Cuándo vence, en milisegundos desde 1970. */
  vence: number;
}

const ETIQUETA_DE_LA_CLAVE = "vista-previa";
const MILISEGUNDOS_POR_MINUTO = 60_000;

/**
 * El largo máximo de un token que se lee. Uno firmado de verdad mide unos 120 caracteres: lo que pasa de acá no
 * es un token y no vale la pena decodificarlo.
 */
const LARGO_MAXIMO_DEL_TOKEN = 512;

function claveDe(secreto: string): Buffer {
  return createHmac("sha256", secreto).update(ETIQUETA_DE_LA_CLAVE).digest();
}

function firmaDe(datos: string, secreto: string): Buffer {
  return createHmac("sha256", claveDe(secreto)).update(datos).digest();
}

function esIdEntero(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0;
}

/** Firma un token para esa persona y ese sitio, que vence `vidaEnMinutos` después de `ahora`. */
export function firmarTokenDeVistaPrevia(
  datos: { sitio: number; persona: number },
  secreto: string,
  ahora: Date,
  vidaEnMinutos: number = VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS,
): string {
  if (secreto === "") throw new Error("No se puede firmar un token de vista previa sin secreto.");
  const cuerpo: DatosDelToken = {
    sitio: datos.sitio,
    persona: datos.persona,
    vence: ahora.getTime() + vidaEnMinutos * MILISEGUNDOS_POR_MINUTO,
  };
  const codificado = Buffer.from(JSON.stringify(cuerpo)).toString("base64url");
  return `${codificado}.${firmaDe(codificado, secreto).toString("base64url")}`;
}

/**
 * Lo que dice un token, o `null` si está mal formado, la firma no coincide (otros datos, otro secreto) o ya
 * venció. Nunca lanza: lo que no se puede leer no es un token.
 */
export function leerTokenDeVistaPrevia(token: string, secreto: string, ahora: Date): DatosDelToken | null {
  if (secreto === "" || token.length > LARGO_MAXIMO_DEL_TOKEN) return null;
  const partes = token.split(".");
  if (partes.length !== 2) return null;
  const [codificado, firma] = partes as [string, string];

  const esperada = firmaDe(codificado, secreto);
  const recibida = Buffer.from(firma, "base64url");
  // `timingSafeEqual` exige el mismo largo; una firma de otro largo no coincide.
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) return null;

  let datos: unknown;
  try {
    datos = JSON.parse(Buffer.from(codificado, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) return null;
  const { sitio, persona, vence } = datos as Record<string, unknown>;
  if (!esIdEntero(sitio) || !esIdEntero(persona) || typeof vence !== "number" || !Number.isFinite(vence)) return null;
  if (ahora.getTime() >= vence) return null;
  return { sitio, persona, vence };
}
