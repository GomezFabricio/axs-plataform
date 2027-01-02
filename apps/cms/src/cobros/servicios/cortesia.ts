import { esMoldeGenerico } from "@axs/cms-client";
import type { ClaveDePlan } from "@axs/cms-client/claves";
import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import type { Suscripcion } from "../../payload-types";
import { nuevaReferencia } from "../dominio/dinero";
import { ACTOR_DE_SISTEMA, esActorDeSistema, peticionDelSistema } from "../../permisos/actorDeSistema";
import { exigir } from "../../permisos/acceso";
import { ReglaIncumplida } from "../../permisos/errores";

/**
 * La cortesía (diseño de suscripciones y cobros, sección 8.6, D18): una suscripción que no cobra y está siempre `activa`, para
 * Sabrina, los sitios de muestra y las demos. La da solo quien tiene `cobros.administrar` o el actor de sistema, con un motivo.
 *
 * La escribe como sistema por la colección, así corren el motivo obligatorio y la regla de una sola suscripción viva, y deja su
 * entrada en el historial.
 */

export const MOTIVO_MINIMO_DE_LA_CORTESIA = 5;
export const MOTIVO_MAXIMO_DE_LA_CORTESIA = 200;

const MENSAJE_DEL_MOTIVO = `Una cortesía lleva su motivo, de ${MOTIVO_MINIMO_DE_LA_CORTESIA} a ${MOTIVO_MAXIMO_DE_LA_CORTESIA} caracteres.`;

/** El plan de la cortesía cuando el sitio del cliente es genérico, o cuando todavía no tiene sitio (G6 del preflight, D66). */
export async function planDeLaClienta(req: PayloadRequest, clientaId: number): Promise<ClaveDePlan> {
  const { docs } = await req.payload.find({
    collection: "sitios",
    where: { clienta: { equals: clientaId } },
    limit: 1,
    depth: 0,
    select: { molde: true },
    overrideAccess: true,
    req,
  });
  const sitio = docs[0];
  return sitio === undefined || esMoldeGenerico(sitio.molde) ? "generico" : "aMedida";
}

/** El motivo de una cortesía sin los espacios de las puntas, si tiene de 5 a 200 caracteres; si no, el mensaje del motivo. */
export function motivoDeLaCortesia(motivo: string): string {
  const limpio = motivo.trim();
  if (limpio.length < MOTIVO_MINIMO_DE_LA_CORTESIA || limpio.length > MOTIVO_MAXIMO_DE_LA_CORTESIA) throw new ReglaIncumplida(MENSAJE_DEL_MOTIVO);
  return limpio;
}

function quienDa(req: PayloadRequest): string {
  return esActorDeSistema(req.user) ? "sistema" : `usuario ${(req.user as { id?: unknown } | null)?.id ?? "desconocido"}`;
}

/**
 * Le da una cortesía a una clienta. Exige `cobros.administrar`, o que quien opera sea el actor de sistema (una persona de un cliente
 * no da cortesía, ni siquiera la suya: 403). El motivo, de 5 a 200 caracteres sin contar los espacios de las puntas, queda en
 * `motivoDeCortesia` y en el historial. La cortesía cubre el diseño (sección 8.6) y no cobra: `monto` y `montoSinCupon` valen 0.
 *
 * `plan` sale del molde del sitio del cliente (genérico si no lo tiene); quien da la cortesía antes de que exista el sitio, como la
 * carga inicial, lo pasa. Si la clienta ya tiene una suscripción viva, la colección responde `Este cliente ya tiene una suscripción.`
 */
export async function darCortesia(
  req: PayloadRequest,
  clientaId: number,
  motivo: string,
  opciones: { plan?: ClaveDePlan } = {},
): Promise<Suscripcion> {
  if (!esActorDeSistema(req.user)) await exigir(req, "cobros.administrar");
  const limpio = motivoDeLaCortesia(motivo);

  const plan = opciones.plan ?? (await planDeLaClienta(req, clientaId));
  return req.payload.create({
    collection: "suscripciones",
    data: datosDeUnaCortesia(clientaId, plan, limpio, quienDa(req), new Date()),
    overrideAccess: true,
    req: peticionDelSistema(req),
  });
}

/** La fila de una cortesía nueva: activa, mensual, sin cobro, con su motivo en el campo y en el historial. */
export function datosDeUnaCortesia(clientaId: number, plan: ClaveDePlan, motivo: string, quien: string, ahora: Date) {
  return {
    clienta: clientaId,
    plan,
    periodicidad: "mensual" as const,
    medio: "cortesia" as const,
    estado: "activa" as const,
    monto: 0,
    montoSinCupon: 0,
    referencia: nuevaReferencia(),
    motivoDeCortesia: motivo,
    historial: [{ en: ahora.toISOString(), a: "activa" as const, porque: motivo, quien }],
  };
}

/**
 * La cortesía de una clienta que una carga (la inicial, los sitios de muestra, las demos) acaba de crear o de encontrar: si ya tiene
 * una suscripción viva (una cortesía de la migración o una paga), no hace nada y la devuelve; si no, se la da como sistema. Repetir la
 * carga no duplica nada.
 */
export async function asegurarCortesia(
  payload: Payload,
  clientaId: number,
  motivo: string,
  opciones: { plan?: ClaveDePlan } = {},
): Promise<Suscripcion> {
  const { docs } = await payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const viva = docs[0];
  if (viva) return viva;
  const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  return darCortesia(req, clientaId, motivo, opciones);
}
