import type { PayloadRequest } from "payload";
import type { Suscripcion } from "../../payload-types";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";

/**
 * Lo que el alta lee de las suscripciones de su cliente (diseño del alta con vista previa, sección 9; D52, D64). Lo comparten `pagar.ts`
 * y `estado.ts`: la consulta de la suscripción viva vive acá una sola vez. Solo lee, con la petición que llega (dentro de `conElAlta`,
 * en su transacción).
 */

/** La suscripción viva del cliente (la que no terminó), o `null`. A lo sumo hay una por cliente (índice único parcial de la base). */
export async function suscripcionViva(req: PayloadRequest, clientaId: number): Promise<Suscripcion | null> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0] ?? null;
}

/**
 * Cuántos intentos de pago se hicieron para ese cliente (D52): una suscripción o un débito nuevos es un intento, un pedido no. Se
 * cuentan desde lo guardado, así que un pedido repetido o dos a la vez que el 5 resuelve en la misma suscripción cuentan una sola vez:
 * cada suscripción del cliente (también las descartadas) suma sus débitos, o uno si es por transferencia y todavía no tiene ninguno.
 */
export async function intentosHechos(req: PayloadRequest, clientaId: number): Promise<number> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { clienta: { equals: clientaId } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs.reduce((total, suscripcion) => total + Math.max(1, suscripcion.debitos?.length ?? 0), 0);
}
