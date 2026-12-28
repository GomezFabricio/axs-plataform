import { finDelDiaArgentino, sumarDias } from "./periodos";

/**
 * Los estados de una suscripción y de un cobro, y cómo se calcula el de la suscripción (diseño, sección 7). Todo es puro: nada
 * lee el reloj ni la base, el instante de «ahora» llega por parámetro. El estado no sale de lo que diga Mercado Pago de su
 * débito: sale de hasta cuándo está pagado el servicio y de qué día es (en el calendario de Argentina, D50).
 */

export const ESTADOS_DE_SUSCRIPCION = ["pendiente", "activa", "enGracia", "pausada", "vencida", "dadaDeBaja", "borrada"] as const;
export type EstadoDeSuscripcion = (typeof ESTADOS_DE_SUSCRIPCION)[number];

export const ESTADOS_DE_COBRO = ["pendiente", "aprobado", "rechazado", "reembolsado", "contracargo", "enDisputa", "anulado"] as const;
export type EstadoDeCobro = (typeof ESTADOS_DE_COBRO)[number];

/**
 * Los estados de cada débito de una suscripción (DP3, D47). Solo uno es `vigente`; el que se reemplaza pasa a `cancelando` hasta que
 * Mercado Pago contesta `cancelled`.
 */
export const ESTADOS_DE_DEBITO = ["pedido", "pendiente", "autorizado", "pausado", "cancelando", "cancelado"] as const;
export type EstadoDeDebito = (typeof ESTADOS_DE_DEBITO)[number];

export type MedioDeSuscripcion = "automatico" | "transferencia" | "cortesia";

/** De lo que dice Mercado Pago (`status`) a los estados de un cobro (DP3). */
const ESTADO_DE_COBRO_DE_MERCADO_PAGO: Readonly<Record<string, EstadoDeCobro>> = Object.freeze({
  approved: "aprobado",
  pending: "pendiente",
  in_process: "pendiente",
  authorized: "pendiente",
  rejected: "rechazado",
  cancelled: "rechazado",
  refunded: "reembolsado",
  charged_back: "contracargo",
  in_mediation: "enDisputa",
});

/** Un estado que no se conoce es `pendiente`: no extiende nada y la conciliación lo vuelve a mirar. */
export function estadoDeMercadoPago(status: string): EstadoDeCobro {
  // `hasOwn`: un `status` como «constructor» no debe leer una propiedad heredada del objeto.
  return Object.hasOwn(ESTADO_DE_COBRO_DE_MERCADO_PAGO, status) ? ESTADO_DE_COBRO_DE_MERCADO_PAGO[status]! : "pendiente";
}

/** Los días de los parámetros de cobros que mueven los estados y los plazos. */
export interface DiasDeCobro {
  diasDeGracia: number;
  diasDeConservacion: number;
  diasDeArrepentimiento: number;
}

/** Lo que `calcularEstado` necesita de una suscripción. */
export interface SuscripcionParaEstado {
  medio: MedioDeSuscripcion;
  /** Hasta cuándo está pagado el servicio (un instante); nulo hasta el primer pago. */
  pagadoHasta: Date | null;
  /** Primer pago (plan genérico) o primera publicación (a medida). */
  inicioDelServicio: Date | null;
  bajaPedidaEn: Date | null;
  terminadaEn: Date | null;
  borrada: boolean;
  /** Hay un cobro con la transferencia informada y sin confirmar ni rechazar (D39). */
  transferenciaEnEspera: boolean;
}

function comprobarAhora(ahora: Date): void {
  if (Number.isNaN(ahora.getTime())) throw new RangeError("Ahora no es una fecha.");
}

/** Hay una baja pedida y ya no queda período pagado que servir (sin nada pagado, no queda ninguno). */
function bajaCumplida(s: Pick<SuscripcionParaEstado, "bajaPedidaEn" | "pagadoHasta">, ahora: Date): boolean {
  if (s.bajaPedidaEn === null) return false;
  return s.pagadoHasta === null || ahora.getTime() > s.pagadoHasta.getTime();
}

/**
 * El estado de la suscripción en `ahora`, con la tabla de la sección 7 del diseño y en ese orden. Los días son de Argentina:
 * la gracia y la conservación terminan a las 23:59:59,999 de Argentina del día que cuentan (`finDelDiaArgentino`), así que un
 * servicio pagado hasta las 21:30 no gana un día por caer en otro día en UTC.
 */
export function calcularEstado(s: SuscripcionParaEstado, ahora: Date, dias: DiasDeCobro): EstadoDeSuscripcion {
  comprobarAhora(ahora);
  const instante = ahora.getTime();

  if (s.borrada) return "borrada";
  if (s.terminadaEn !== null && instante >= s.terminadaEn.getTime()) return "dadaDeBaja";
  if (bajaCumplida(s, ahora)) return "dadaDeBaja";
  if (s.medio === "cortesia") return "activa";

  // Si nunca pagó, la cuenta corre desde el inicio del servicio.
  const hasta = s.pagadoHasta ?? s.inicioDelServicio;
  if (hasta === null) return "pendiente";

  if (instante <= hasta.getTime()) return "activa";
  if (instante <= finDeLaGracia(hasta, dias).getTime()) return "enGracia";
  if (s.transferenciaEnEspera) return "enGracia";
  if (instante <= finDeLaConservacion(hasta, dias).getTime()) return "pausada";
  return "vencida";
}

/** El último instante de la gracia de un período que terminó en `hasta`: el fin del día de Argentina, `diasDeGracia` días después. */
export function finDeLaGracia(hasta: Date, dias: Pick<DiasDeCobro, "diasDeGracia">): Date {
  return finDelDiaArgentino(sumarDias(hasta, dias.diasDeGracia));
}

/** El último instante en que un sitio pausado conserva su contenido: la gracia y la conservación, en días de Argentina. */
export function finDeLaConservacion(hasta: Date, dias: Pick<DiasDeCobro, "diasDeGracia" | "diasDeConservacion">): Date {
  return finDelDiaArgentino(sumarDias(hasta, dias.diasDeGracia + dias.diasDeConservacion));
}

/** El sitio sale al público en `activa` y en `enGracia`. */
export function servicioDisponibleEn(estado: EstadoDeSuscripcion): boolean {
  return estado === "activa" || estado === "enGracia";
}

/**
 * La suscripción terminó: tiene `terminadaEn` escrito (aunque ese instante no haya llegado: ningún pago extiende, D40) o pidió
 * la baja y su período pagado ya pasó. Una suscripción terminada no revive con un pago (D43).
 */
export function estaTerminada(s: Pick<SuscripcionParaEstado, "terminadaEn" | "bajaPedidaEn" | "pagadoHasta">, ahora: Date): boolean {
  comprobarAhora(ahora);
  return s.terminadaEn !== null || bajaCumplida(s, ahora);
}

/**
 * El servicio ya terminó en `ahora`: la suscripción se borró, llegó su `terminadaEn` (un arrepentimiento, una baja cumplida, un borrado) o
 * pidió la baja y su período pagado ya pasó. A diferencia de `estaTerminada`, una baja pedida con período por delante todavía no terminó:
 * lo que el cliente dejó pendiente (el diseño, un extra) se puede pagar hasta ese momento. Lo mira un cobro único al aprobarse y al
 * ofrecerse (ola final de la revisión de la rama).
 */
export function terminoElServicio(s: Pick<SuscripcionParaEstado, "borrada" | "terminadaEn" | "bajaPedidaEn" | "pagadoHasta">, ahora: Date): boolean {
  comprobarAhora(ahora);
  if (s.borrada) return true;
  if (s.terminadaEn !== null && ahora.getTime() >= s.terminadaEn.getTime()) return true;
  return bajaCumplida(s, ahora);
}

/**
 * Si la suscripción empieza su servicio cuando el sitio se publica (sección 8.2, D20, G6): la del plan a medida que se paga (ni
 * cortesía, que cubre el diseño y no tiene período) y que todavía no empezó. La lee la regla del diseño pagado y `alPublicar`, así las
 * dos dicen lo mismo de cuál es la primera publicación.
 */
export function empiezaAlPublicar(s: { plan: string; medio: MedioDeSuscripcion; inicioDelServicio?: string | null }): boolean {
  return s.plan === "aMedida" && s.medio !== "cortesia" && s.inicioDelServicio == null;
}

/**
 * Una periodicidad pedida que el débito automático no toma (D83): `cobros:avanzar` aplica el plan y deja la periodicidad pedida, con una
 * revisión `montoDistinto` para Axs, y la vuelve a abrir cada día mientras siga pedida. La usan la resolución del panel (que la cancela)
 * y la colección de revisiones (que por la API no deja resolverla, D89 ronda 1).
 */
export function tienePeriodicidadQueNoSeAplica(s: {
  medio: MedioDeSuscripcion;
  periodicidad: string;
  cambioPendiente?: { periodicidad?: string | null } | null;
}): boolean {
  const pedida = s.cambioPendiente?.periodicidad;
  return s.medio === "automatico" && pedida != null && pedida !== s.periodicidad;
}

/**
 * La regla de «Borrar el contenido» sobre el estado calculado (sección 14, D42): `vencida`, o `dadaDeBaja` con `seBorraDesde` guardado y
 * ya llegado. La usan el servicio (`borrarContenido`) y la ficha de Axs, que ofrece el botón con la misma regla.
 */
export function sePuedeBorrarElContenido(estado: EstadoDeSuscripcion, seBorraDesde: Date | null, ahora: Date): boolean {
  if (estado === "vencida") return true;
  return estado === "dadaDeBaja" && seBorraDesde !== null && seBorraDesde.getTime() <= ahora.getTime();
}
