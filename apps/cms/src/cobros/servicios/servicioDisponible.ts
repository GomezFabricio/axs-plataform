import { createLocalReq } from "payload";
import type { Payload } from "payload";
import { calcularEstado, servicioDisponibleEn } from "../dominio/estados";
import type { SuscripcionParaEstado } from "../dominio/estados";
import { diasDeCobros } from "../../globals/Parametros";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import type { Suscripcion } from "../../payload-types";

/**
 * Si el sitio de una clienta sale al público (diseño de suscripciones y cobros, sección 7, D33): verdadero cuando su suscripción viva
 * está `activa` o `enGracia`. Una clienta sin suscripción no sale.
 *
 * El estado se calcula con `calcularEstado` y el reloj: no se lee el `estado` guardado, que solo es tan nuevo como la última vez que
 * corrió `cobros:avanzar`. Un día que pasó cuenta aunque nadie lo haya escrito. Se lee como sistema (el público no tiene sesión).
 *
 * La suscripción viva es la que no terminó (`dadaDeBaja` y `borrada` guardadas ya no cuentan, y no vuelven: el estado calculado de
 * una suscripción terminada no se reactiva). A lo sumo hay una por clienta (índice único parcial de la base).
 */
export async function servicioDisponible(payload: Payload, clientaId: number, ahora: Date = new Date()): Promise<boolean> {
  const { docs } = await payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const suscripcion = docs[0];
  if (!suscripcion) return false;

  const req = await createLocalReq({}, payload);
  const dias = await diasDeCobros(req);
  const paraElEstado = aSuscripcionParaEstado(suscripcion, false);
  const estado = calcularEstado(paraElEstado, ahora, dias);
  if (servicioDisponibleEn(estado)) return true;
  // Una transferencia informada y sin confirmar sostiene la gracia (D39). Se pregunta solo cuando hace falta, para no leer los cobros
  // en cada visita a un sitio que está en el aire.
  if (!(await hayUnaTransferenciaEnEspera(payload, suscripcion.id))) return false;
  return servicioDisponibleEn(calcularEstado(aSuscripcionParaEstado(suscripcion, true), ahora, dias));
}

function fecha(valor: string | null | undefined): Date | null {
  return typeof valor === "string" ? new Date(valor) : null;
}

/** De la suscripción guardada a lo que necesita `calcularEstado`. La usan también los servicios que aplican un pago. */
export function aSuscripcionParaEstado(suscripcion: Suscripcion, transferenciaEnEspera: boolean): SuscripcionParaEstado {
  return {
    medio: suscripcion.medio,
    pagadoHasta: fecha(suscripcion.pagadoHasta),
    inicioDelServicio: fecha(suscripcion.inicioDelServicio),
    bajaPedidaEn: fecha(suscripcion.bajaPedidaEn),
    terminadaEn: fecha(suscripcion.terminadaEn),
    borrada: suscripcion.estado === "borrada",
    transferenciaEnEspera,
  };
}

/** Hay un cobro de la suscripción con la transferencia informada que Axs todavía no confirmó ni rechazó (el cobro sigue `pendiente`). */
async function hayUnaTransferenciaEnEspera(payload: Payload, suscripcionId: number): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: "cobros",
    where: {
      and: [
        { suscripcion: { equals: suscripcionId } },
        { estado: { equals: "pendiente" } },
        { "transferencia.informadaEn": { exists: true } },
      ],
    },
    overrideAccess: true,
  });
  return totalDocs > 0;
}
