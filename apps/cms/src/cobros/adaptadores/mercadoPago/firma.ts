import { createHmac, timingSafeEqual } from "node:crypto";
import type { AvisoCrudo, AvisoVerificado } from "../../puertos";

/**
 * La firma de los avisos de Mercado Pago (diseño de suscripciones y cobros, sección 9, D45 y D60). Es la parte pura: sin red, sin
 * Payload y sin leer el reloj ni el entorno (el secreto y «ahora» llegan por parámetro). La usan `ProveedorMercadoPago.verificarAviso`
 * y `ProveedorFalso.verificarAviso`; la ruta, el guardado y los límites son de la tarea 11.
 *
 * El manifiesto es `id:<data.id en minúsculas>;request-id:<x-request-id>;ts:<ts>;`, quitando la parte que falte (sin `data.id`,
 * sin `id:...;`; sin `x-request-id`, sin `request-id:...;`). La firma es el HMAC-SHA256 en hexadecimal de ese texto con la clave
 * secreta de webhooks (no es el token de acceso) y viene en `x-signature` como `ts=<ts>,v1=<firma>`.
 */

/** Cuánto se puede alejar el `ts` del reloj antes de anotarlo en el log. Solo se anota: no rechaza (D45, DP10). */
export const DIFERENCIA_QUE_SE_ANOTA_MS = 10 * 60_000;

const TOPICO_DESCONOCIDO = "desconocido";

export interface PartesDelManifiesto {
  /** El `data.id` de la consulta, o nulo si el aviso no lo trae. Se pasa a minúsculas acá. */
  dataId: string | null;
  /** El `x-request-id`, o nulo si el aviso no lo trae. */
  idDeLaPeticion: string | null;
  /** El `ts` tal como vino en `x-signature`. */
  ts: string;
}

export function armarManifiesto({ dataId, idDeLaPeticion, ts }: PartesDelManifiesto): string {
  const id = dataId === null || dataId === "" ? "" : `id:${dataId.toLowerCase()};`;
  const peticion = idDeLaPeticion === null || idDeLaPeticion === "" ? "" : `request-id:${idDeLaPeticion};`;
  return `${id}${peticion}ts:${ts};`;
}

/** La firma `v1` de un aviso: HMAC-SHA256 en hexadecimal del manifiesto. */
export function firmarAviso(partes: PartesDelManifiesto, secreto: string): string {
  return createHmac("sha256", secreto).update(armarManifiesto(partes)).digest("hex");
}

/**
 * El `ts` de `x-signature` como instante. La documentación dice milisegundos y su ejemplo está en segundos: se aceptan los dos, por
 * su largo (10 dígitos son segundos; 13, milisegundos). Cualquier otra cosa no es un `ts` que se pueda leer.
 */
export function leerTs(valor: string): Date | null {
  if (/^\d{10}$/.test(valor)) return new Date(Number(valor) * 1000);
  if (/^\d{13}$/.test(valor)) return new Date(Number(valor));
  return null;
}

/** `ts=...,v1=...` en sus dos partes; nulo si falta alguna o está vacía. */
function leerXSignature(valor: string | null): { ts: string; v1: string } | null {
  if (valor === null) return null;
  const partes = new Map<string, string>();
  for (const trozo of valor.split(",")) {
    const igual = trozo.indexOf("=");
    if (igual < 0) continue;
    const clave = trozo.slice(0, igual).trim();
    if (!partes.has(clave)) partes.set(clave, trozo.slice(igual + 1).trim());
  }
  const ts = partes.get("ts");
  const v1 = partes.get("v1");
  return ts === undefined || ts === "" || v1 === undefined || v1 === "" ? null : { ts, v1 };
}

/** Compara dos textos en tiempo constante. Con largos distintos no vale y no se compara. */
function iguales(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, "utf8");
  const bufferB = Buffer.from(b, "utf8");
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

/** El tópico: `type` de la consulta, o `topic` (el formato viejo), o `type` del cuerpo. Es solo una señal para saber qué consultar. */
function leerTopico(aviso: AvisoCrudo): string {
  const deLaConsulta = aviso.consulta.get("type") ?? aviso.consulta.get("topic");
  if (deLaConsulta !== null && deLaConsulta !== "") return deLaConsulta;
  try {
    const cuerpo: unknown = JSON.parse(aviso.cuerpo);
    if (typeof cuerpo === "object" && cuerpo !== null && "type" in cuerpo && typeof cuerpo.type === "string" && cuerpo.type !== "") {
      return cuerpo.type;
    }
  } catch {
    // Un cuerpo que no es JSON no cambia nada: la firma no lo mira.
  }
  return TOPICO_DESCONOCIDO;
}

/**
 * Verifica la firma de un aviso. Devuelve nulo ante cualquier cosa que no valga: sin `x-signature`, sin `ts` o sin `v1`, o con una
 * firma que no coincide (también con otro largo). El `ts` nunca rechaza: se devuelve cuánto se aleja de `ahora`, en milisegundos
 * (nulo si no se pudo leer), para que quien llama lo anote.
 *
 * Lo que se devuelve sale de lo firmado: el `data.id` en minúsculas y el `x-request-id`.
 */
export function verificarFirma(
  aviso: AvisoCrudo,
  secreto: string,
  ahora: Date,
): (AvisoVerificado & { diferenciaDeTs: number | null }) | null {
  const firma = leerXSignature(aviso.cabeceras.get("x-signature"));
  if (firma === null) return null;

  const dataId = aviso.consulta.get("data.id");
  const idDeLaPeticion = aviso.cabeceras.get("x-request-id");
  const esperada = firmarAviso({ dataId, idDeLaPeticion, ts: firma.ts }, secreto);
  if (!iguales(firma.v1, esperada)) return null;

  const instante = leerTs(firma.ts);
  return {
    topico: leerTopico(aviso),
    idDelRecurso: dataId === null || dataId === "" ? null : dataId.toLowerCase(),
    idDeLaPeticion: idDeLaPeticion === null || idDeLaPeticion === "" ? null : idDeLaPeticion,
    cuerpo: aviso.cuerpo,
    diferenciaDeTs: instante === null ? null : Math.abs(ahora.getTime() - instante.getTime()),
    partesFirmadas: { ts: firma.ts, v1: firma.v1 },
  };
}
