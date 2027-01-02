import { createHash } from "node:crypto";
import type { Payload } from "payload";
import { ValidationError } from "payload";
import { BYTES_MAXIMOS_DEL_CUERPO } from "../../collections/cobros/AvisosDePago";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import type { AvisoVerificado } from "../puertos";

/**
 * Guarda un aviso con firma válida en `avisos-de-pago`, con `estado: recibido`, antes de que la ruta le conteste a Mercado Pago
 * (diseño de suscripciones y cobros, secciones 6 y 9; D28). La fila se inserta en su propia transacción: `payload.create` sin una
 * petición compartida abre la suya y la confirma antes de volver, así el 200 sale recién con la fila guardada. Si la base falla,
 * lanza y la ruta responde 500 (Mercado Pago reintenta).
 *
 * `idDeLaPeticion` es único: el mismo aviso repetido no crea otra fila y devuelve `nuevo: false` con el id de la que ya estaba,
 * también si dos llegan a la vez (el segundo choca con la clave única y relee). Sin `x-request-id`, la clave de respaldo de D60 con lo
 * firmado (nota a D75): el SHA-256 de `data.id`, `ts` y `v1`. El cuerpo y el tópico no se firman: reenviar un aviso capturado con otros
 * no deja otra fila.
 *
 * El cuerpo se guarda tal como llegó si es JSON y entra en los 16 KB de la colección; si no, sin cuerpo: la firma no lo mira, nada
 * se decide con él (sección 9) y un aviso bien firmado no se pierde por eso.
 */

export interface AvisoGuardado {
  id: number;
  nuevo: boolean;
}

/**
 * La clave de respaldo de un aviso sin `x-request-id` (D60, nota a D75), hecha solo con lo firmado. El prefijo la separa de un
 * `x-request-id` de verdad. Sin las partes firmadas no hay clave que no se pueda inventar: lanza (los dos proveedores las llenan).
 */
export function claveDeRespaldoDelAviso(aviso: Pick<AvisoVerificado, "idDelRecurso" | "partesFirmadas">): string {
  if (aviso.partesFirmadas === undefined) throw new RangeError("Un aviso sin x-request-id necesita las partes firmadas para guardarse.");
  const firmado = JSON.stringify([aviso.idDelRecurso, aviso.partesFirmadas.ts, aviso.partesFirmadas.v1]);
  return `sha256:${createHash("sha256").update(firmado).digest("hex")}`;
}

function cuerpoQueSeGuarda(texto: string): unknown {
  try {
    const valor: unknown = JSON.parse(texto);
    return Buffer.byteLength(JSON.stringify(valor)) <= BYTES_MAXIMOS_DEL_CUERPO ? valor : null;
  } catch {
    return null;
  }
}

async function idDeLaFila(payload: Payload, idDeLaPeticion: string): Promise<number | null> {
  const { docs } = await payload.find({
    collection: "avisos-de-pago",
    where: { idDeLaPeticion: { equals: idDeLaPeticion } },
    overrideAccess: true,
    depth: 0,
    limit: 1,
    pagination: false,
    select: {},
  });
  return docs[0]?.id ?? null;
}

export async function guardarAviso(payload: Payload, aviso: AvisoVerificado, ahora: Date = new Date()): Promise<AvisoGuardado> {
  const idDeLaPeticion = aviso.idDeLaPeticion ?? claveDeRespaldoDelAviso(aviso);

  const yaEstaba = await idDeLaFila(payload, idDeLaPeticion);
  if (yaEstaba !== null) return { id: yaEstaba, nuevo: false };

  try {
    const creado = await payload.create({
      collection: "avisos-de-pago",
      data: {
        topico: aviso.topico,
        idDelRecurso: aviso.idDelRecurso,
        idDeLaPeticion,
        recibidoEn: ahora.toISOString(),
        estado: "recibido",
        intentos: 0,
        cuerpo: cuerpoQueSeGuarda(aviso.cuerpo) as never,
      },
      // Sin petición compartida: `user` va solo, y la operación abre y confirma su propia transacción.
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
      depth: 0,
    });
    return { id: creado.id, nuevo: true };
  } catch (error) {
    // Dos iguales a la vez: el segundo choca con la clave única (Payload lo devuelve como `ValidationError`). Si la fila ya está,
    // es el mismo aviso; si no, el error era otro y sube.
    if (!(error instanceof ValidationError)) throw error;
    const ganador = await idDeLaFila(payload, idDeLaPeticion);
    if (ganador === null) throw error;
    return { id: ganador, nuevo: false };
  }
}
