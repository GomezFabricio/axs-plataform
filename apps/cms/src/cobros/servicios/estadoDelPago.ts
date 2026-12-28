import type { EstadoDelPago } from "@axs/cms-client";
import type { Payload } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import type { Cobro, Suscripcion } from "../../payload-types";
import { estaTerminada } from "../dominio/estados";
import { aSuscripcionParaEstado } from "./servicioDisponible";

/**
 * El estado de un pago para la pantalla de vuelta del checkout (diseño de suscripciones y cobros, secciones 11 y 19): qué dice lo
 * guardado de la referencia que el pago llevó, que es la de una suscripción o la de un cobro único. Solo uno de cuatro estados, nunca un
 * dato del cliente ni el monto. Lo que diga la dirección de vuelta de Mercado Pago no cuenta: hasta que el aviso entra, es
 * `esperandoPago`.
 */

type Estado = EstadoDelPago["estado"];

const FORMA_DE_LA_REFERENCIA = /^[a-z2-7]{24}$/;

/** Un cobro pendiente que ya venció sin que nadie informara una transferencia: no se puede pagar más. */
function vencio(cobro: Cobro, ahora: Date): boolean {
  return cobro.venceEl != null && Date.parse(cobro.venceEl) < ahora.getTime() && cobro.transferencia?.informadaEn == null;
}

function estadoDeUnCobro(cobro: Cobro, ahora: Date): Estado {
  switch (cobro.estado) {
    case "aprobado":
    case "enDisputa":
      return "pagado";
    case "rechazado":
    case "reembolsado":
    case "contracargo":
      return "rechazado";
    case "anulado":
      return "vencido";
    case "pendiente":
      return vencio(cobro, ahora) ? "vencido" : "esperandoPago";
  }
}

/** Una suscripción pagada (o una cortesía) está pagada; una terminada sin pagar, vencida; si no, lo dice su último cobro. */
async function estadoDeUnaSuscripcion(payload: Payload, s: Suscripcion, ahora: Date): Promise<Estado> {
  if (s.medio === "cortesia" || s.pagadoHasta != null) return "pagado";
  if ((ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA as readonly string[]).includes(s.estado) || estaTerminada(aSuscripcionParaEstado(s, false), ahora)) {
    return "vencido";
  }
  const { docs } = await payload.find({
    collection: "cobros",
    where: { suscripcion: { equals: s.id } },
    sort: "-id",
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const ultimo = docs[0];
  return ultimo === undefined ? "esperandoPago" : estadoDeUnCobro(ultimo, ahora);
}

/** El estado del pago de esa referencia, o nulo si no hay ninguna suscripción ni cobro con ella (o no tiene la forma de una). */
export async function estadoDelPago(payload: Payload, referencia: string, ahora: Date): Promise<Estado | null> {
  if (!FORMA_DE_LA_REFERENCIA.test(referencia)) return null;
  const buscar = { where: { referencia: { equals: referencia } }, limit: 1, depth: 0, overrideAccess: true, pagination: false } as const;
  const suscripcion = (await payload.find({ collection: "suscripciones", ...buscar })).docs[0];
  if (suscripcion !== undefined) return estadoDeUnaSuscripcion(payload, suscripcion, ahora);
  const cobro = (await payload.find({ collection: "cobros", ...buscar })).docs[0];
  return cobro === undefined ? null : estadoDeUnCobro(cobro, ahora);
}
