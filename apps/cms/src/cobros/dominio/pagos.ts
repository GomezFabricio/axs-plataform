import type { Periodicidad } from "@axs/cms-client/claves";
import type { Pesos } from "./dinero";
import type { DiasDeCobro, EstadoDeCobro, MedioDeSuscripcion } from "./estados";
import { finDelDiaArgentino, sumarDias, sumarPeriodo } from "./periodos";

/**
 * Qué le hace un pago a una suscripción (diseño, sección 9, «Aplicar»). Es una función pura: devuelve los efectos y quien la
 * llama (un servicio, con su candado y su transacción) los escribe. Se usa para los cobros que pagan un período; el diseño y
 * los extras no extienden nada y no pasan por acá.
 */

/** Lo que el sistema encontró y no debe resolver solo: la bandeja «Para revisar» de Axs (sección 6, `revisiones-de-cobros`). */
export const TIPOS_DE_REVISION = [
  "cobroDuplicado",
  "montoDistinto",
  "contracargo",
  "reembolsoPedido",
  "debitoCanceladoPorMercadoPago",
  "avisoQueFalla",
  "contenidoParaBorrar",
  "pagoSinCobro",
  "extraPagado",
  "cancelacionQueNoEntra",
] as const;
export type TipoDeRevision = (typeof TIPOS_DE_REVISION)[number];

/**
 * De dónde viene el pago. Solo un pago de `debitoVigente` anota días adelantados (D41); uno de `debitoNoVigente` nunca extiende
 * (D47).
 */
export type OrigenDelPago = "debitoVigente" | "debitoNoVigente" | "cobroUnico" | "transferencia";

export interface CobroConocido {
  estado: EstadoDeCobro;
  aprobadoEn: Date | null;
}

export interface PagoRecibido {
  estado: EstadoDeCobro;
  /** La fecha del pago. En una transferencia es `informadaEn`, no el día en que Axs la confirma (D39). */
  fecha: Date;
  monto: Pesos;
  origen: OrigenDelPago;
}

export interface SuscripcionParaUnPago {
  pagadoHasta: Date | null;
  periodicidad: Periodicidad;
  montoEsperado: Pesos;
  medio: MedioDeSuscripcion;
  /** Ya terminó (`estaTerminada`): un pago nunca la revive (D40, D43). */
  terminada: boolean;
}

export interface EfectosDeUnPago {
  estadoDelCobro: EstadoDeCobro;
  /** Se escribe una vez, la primera vez que el cobro pasa a aprobado; después se conserva. */
  aprobadoEn: Date | null;
  /** El `pagadoHasta` nuevo, o nulo si el pago no extiende nada. */
  nuevoPagadoHasta: Date | null;
  /** Desde dónde corre el período que se extendió (el `periodoDesde` del cobro); nulo si no extiende. */
  periodoDesde: Date | null;
  /** Días del período siguiente que un cobro automático pagó por adelantado (D41). */
  diasAdelantados: number;
  revisiones: TipoDeRevision[];
  /** Falso cuando el aviso no trae nada nuevo y no hay nada que escribir. */
  cambio: boolean;
}

const MS_DE_UN_DIA = 24 * 3_600_000;

const ESTADOS_QUE_ABREN_UNA_REVISION: Readonly<Partial<Record<EstadoDeCobro, TipoDeRevision>>> = {
  reembolsado: "reembolsoPedido",
  contracargo: "contracargo",
  enDisputa: "contracargo",
};

function comprobarInstante(instante: Date, nombre: string): void {
  if (Number.isNaN(instante.getTime())) throw new RangeError(`${nombre} no es una fecha.`);
}

/**
 * Desde dónde corre el período nuevo (D15): desde el `pagadoHasta` anterior si el pago cae dentro de la gracia (el sitio
 * anduvo, se cobra), y desde la fecha del pago si cae después (pausado no anduvo, no se cobra). El primer pago corre desde su
 * fecha.
 */
function desdeDondeExtiende(pagadoHasta: Date | null, fecha: Date, dias: DiasDeCobro): Date {
  if (pagadoHasta === null) return fecha;
  const finDeLaGracia = finDelDiaArgentino(sumarDias(pagadoHasta, dias.diasDeGracia));
  return fecha.getTime() <= finDeLaGracia.getTime() ? pagadoHasta : fecha;
}

/**
 * Los efectos de un pago sobre su cobro y su suscripción.
 *
 * - El período se extiende **una sola vez por cobro**: la primera vez que pasa a aprobado (`antes.aprobadoEn` nulo).
 * - Solo extiende un pago del débito vigente de una suscripción que no terminó. Sobre una terminada pide `reembolsoPedido`;
 *   de un débito no vigente, `cobroDuplicado` (D40, D43, D47).
 * - Un reembolso, contracargo o disputa después de aprobado no recorta el período: pide una revisión (D13).
 * - Un monto distinto del esperado se aplica igual (el dinero entró) y pide `montoDistinto`.
 * - Una fecha de pago posterior a `ahora` se toma como `ahora`: un reloj adelantado no regala días.
 */
export function aplicarPago(
  antes: CobroConocido | null,
  pago: PagoRecibido,
  suscripcion: SuscripcionParaUnPago,
  ahora: Date,
  dias: DiasDeCobro,
): EfectosDeUnPago {
  comprobarInstante(ahora, "Ahora");
  comprobarInstante(pago.fecha, "La fecha del pago");

  const fecha = pago.fecha.getTime() > ahora.getTime() ? ahora : pago.fecha;
  const aprobadoAntes = antes?.aprobadoEn ?? null;
  const primeraAprobacion = pago.estado === "aprobado" && aprobadoAntes === null;
  const aprobadoEn = aprobadoAntes ?? (primeraAprobacion ? fecha : null);
  const cambioDeEstado = antes === null || antes.estado !== pago.estado;

  let nuevoPagadoHasta: Date | null = null;
  let periodoDesde: Date | null = null;
  let diasAdelantados = 0;
  const revisiones: TipoDeRevision[] = [];

  if (primeraAprobacion) {
    if (suscripcion.terminada) {
      revisiones.push("reembolsoPedido");
    } else if (pago.origen === "debitoNoVigente") {
      revisiones.push("cobroDuplicado");
    } else {
      periodoDesde = desdeDondeExtiende(suscripcion.pagadoHasta, fecha, dias);
      nuevoPagadoHasta = sumarPeriodo(periodoDesde, suscripcion.periodicidad);
      if (pago.origen === "debitoVigente" && suscripcion.pagadoHasta !== null && fecha.getTime() < suscripcion.pagadoHasta.getTime()) {
        diasAdelantados = Math.floor((suscripcion.pagadoHasta.getTime() - fecha.getTime()) / MS_DE_UN_DIA);
      }
      if (pago.monto !== suscripcion.montoEsperado) revisiones.push("montoDistinto");
    }
  } else if (cambioDeEstado && (aprobadoAntes !== null || pago.estado === "contracargo" || pago.estado === "enDisputa")) {
    // Un contracargo o una disputa abren su revisión aunque el cobro nunca se haya visto aprobado (el aviso del aprobado pudo no
    // llegar): Axs tiene que saberlo y pagar su costo. Un reembolso visto primero no: el dinero ya volvió.
    const revision = ESTADOS_QUE_ABREN_UNA_REVISION[pago.estado];
    if (revision !== undefined) revisiones.push(revision);
  }

  const aprobadoEnCambio = aprobadoEn?.getTime() !== antes?.aprobadoEn?.getTime();
  return {
    estadoDelCobro: pago.estado,
    aprobadoEn,
    nuevoPagadoHasta,
    periodoDesde,
    diasAdelantados,
    revisiones,
    cambio: cambioDeEstado || aprobadoEnCambio || nuevoPagadoHasta !== null || revisiones.length > 0,
  };
}

/**
 * Lo que puede seguir a cada estado en un mismo pago del proveedor. Un pago pendiente termina aprobado o rechazado; uno aprobado puede
 * pasar a disputa, reembolso o contracargo, y una disputa vuelve a aprobado o termina en reembolso o contracargo. Un rechazo, un
 * reembolso, un contracargo o un anulado no cambian más.
 */
const LO_QUE_SIGUE: Readonly<Record<EstadoDeCobro, readonly EstadoDeCobro[]>> = Object.freeze({
  pendiente: ["aprobado", "rechazado", "reembolsado", "contracargo", "enDisputa", "anulado"],
  aprobado: ["enDisputa", "reembolsado", "contracargo"],
  enDisputa: ["aprobado", "reembolsado", "contracargo"],
  rechazado: [],
  reembolsado: [],
  contracargo: [],
  anulado: [],
});

/**
 * ¿Es esta lectura del proveedor más vieja que lo que el cobro ya tiene? La consulta al proveedor corre fuera del candado (D49): un
 * aviso pudo leer `approved`, el pago se reembolsó, otro aviso leyó `refunded`, tomó el candado primero y lo aplicó. El primero no
 * puede entrar después como una primera aprobación y extender sobre un cobro reembolsado.
 *
 * - **El mismo pago** (`idDelPago` igual): es vieja si su estado no puede seguir al que el cobro tiene (`LO_QUE_SIGUE`).
 * - **Otro intento** del mismo cobro del débito (D48): sobre un cobro ya aprobado no se aplica nunca, diga lo que diga (el proveedor no
 *   vuelve a intentar un cobro que entró, y el id del pago aprobado no se reemplaza: nota a D48). Otro intento sobre un cobro sin
 *   aprobar es el reintento del proveedor y se aplica.
 *
 * Una lectura vieja no se aplica: el cobro queda como estaba.
 */
export function esUnaLecturaVieja(
  antes: { estado: EstadoDeCobro; idDelPago: string | null; aprobadoEn: Date | null } | null,
  pago: { id: string; estado: EstadoDeCobro },
): boolean {
  if (antes === null || antes.idDelPago === null) return false;
  if (antes.idDelPago === pago.id) return pago.estado !== antes.estado && !LO_QUE_SIGUE[antes.estado].includes(pago.estado);
  return antes.aprobadoEn !== null;
}
