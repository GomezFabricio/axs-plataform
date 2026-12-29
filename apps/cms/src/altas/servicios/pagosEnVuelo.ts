import type { MedioDePagoDelAlta } from "@axs/cms-client/claves";
import type { Periodicidad } from "@axs/cms-client/claves";
import { normalizarCodigoDeCupon } from "../../cobros/servicios/listaVigente";

/**
 * Un solo inicio de pago en vuelo por alta (diseño del alta con vista previa, sección 9; D52, D64). El tope de 3 intentos se mira en el
 * paso 1 contra lo ya guardado, y lo guardado recién cambia en el paso 2, cuando el 5 crea la suscripción o el débito: dos «Pagar» de forma
 * distinta a la vez verían los dos «2 intentos» y empezarían un cuarto pago. Esta reserva lo cierra dentro de un proceso: mientras un pedido
 * está entre el paso 1 y el 3, **uno igual** (mismo medio, período y cupón) es el mismo y no empieza nada nuevo, y **uno distinto** responde
 * `Ya hay un pago en curso`.
 *
 * **Reservar es un solo paso síncrono** (mirar y marcar, sin ningún `await` en el medio), como `pruebasGastadas.ts`. Quien la toma la
 * suelta al terminar, también ante un error; vence sola pasado `MS_DE_UN_PAGO_EN_VUELO` por si algo quedó colgado, y está acotada a
 * `MAXIMO_DE_ALTAS_CON_UN_PAGO_EN_VUELO` altas. Vive solo en memoria y en `globalThis` (Next arma cada ruta con su copia de los módulos,
 * D86): entre dos procesos no hay reserva, y ahí el tope se pasa solo hasta lo que deja el límite de 5 «Pagar» por hora por clave.
 */

/** Cuánto se acuerda de un pago en vuelo: más que lo que tarda Mercado Pago en contestar. */
export const MS_DE_UN_PAGO_EN_VUELO = 5 * 60_000;

/** Cuántas altas pueden tener un pago en vuelo a la vez en este proceso. Con el máximo, una alta nueva espera. */
export const MAXIMO_DE_ALTAS_CON_UN_PAGO_EN_VUELO = 1000;

const CLAVE_DE_LOS_PAGOS_EN_VUELO = Symbol.for("axs.altas.pagosEnVuelo");

interface PagoEnVuelo {
  huella: string;
  token: symbol;
  /** Hasta cuándo vale, en milisegundos. */
  hasta: number;
}

/** Lo que tiene quien la tomó: la suelta con esto, y solo esto la suelta. */
export interface ReservaDeUnPago {
  altaId: number;
  token: symbol;
}

export type ResultadoDeReservar = { estado: "tomada"; reserva: ReservaDeUnPago } | { estado: "identica" } | { estado: "otra" };

function enVuelo(ahora: Date): Map<number, PagoEnVuelo> {
  const global = globalThis as { [CLAVE_DE_LOS_PAGOS_EN_VUELO]?: Map<number, PagoEnVuelo> };
  const mapa = (global[CLAVE_DE_LOS_PAGOS_EN_VUELO] ??= new Map());
  for (const [altaId, pago] of mapa) if (pago.hasta <= ahora.getTime()) mapa.delete(altaId);
  return mapa;
}

/** Lo que hace igual a dos pedidos de pago: el medio, el período y el cupón (sin mirar mayúsculas ni espacios). El correo no cuenta. */
export function huellaDelPedidoDePago(pedido: { medio: MedioDePagoDelAlta; periodicidad: Periodicidad; codigoDeCupon?: string | undefined }): string {
  return `${pedido.medio}|${pedido.periodicidad}|${normalizarCodigoDeCupon(pedido.codigoDeCupon ?? "")}`;
}

/** Toma el pago en vuelo de esa alta si nadie lo tiene; si lo tiene un pedido igual, `identica`; si uno distinto (o no hay lugar), `otra`. */
export function reservarElPago(altaId: number, huella: string, ahora: Date): ResultadoDeReservar {
  const mapa = enVuelo(ahora);
  const actual = mapa.get(altaId);
  if (actual !== undefined) return actual.huella === huella ? { estado: "identica" } : { estado: "otra" };
  if (mapa.size >= MAXIMO_DE_ALTAS_CON_UN_PAGO_EN_VUELO) return { estado: "otra" };
  const token = Symbol("pago en vuelo");
  mapa.set(altaId, { huella, token, hasta: ahora.getTime() + MS_DE_UN_PAGO_EN_VUELO });
  return { estado: "tomada", reserva: { altaId, token } };
}

/** Suelta la reserva que se tomó. No toca la de otro pedido (una que venció y otro tomó), ni falla si ya estaba suelta. */
export function soltarElPago(reserva: ReservaDeUnPago): void {
  const global = globalThis as { [CLAVE_DE_LOS_PAGOS_EN_VUELO]?: Map<number, PagoEnVuelo> };
  const mapa = global[CLAVE_DE_LOS_PAGOS_EN_VUELO];
  if (mapa?.get(reserva.altaId)?.token === reserva.token) mapa.delete(reserva.altaId);
}
