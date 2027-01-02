import type { ClaveDeEstadoDelAlta } from "@axs/cms-client/claves";

/**
 * Las transiciones válidas del estado de un alta (diseño del alta con vista previa, sección 6, DP2). Es dominio puro: no lee la
 * base ni el reloj por su cuenta. La colección la usa como guarda (un cambio de estado que no está acá se rechaza, también para el
 * sistema) y los servicios la usan para armar la entrada del historial con `cambiarEstado`.
 *
 * El camino de un alta genérica es `vistaPrevia`, `pagando` y `pagada`; sale por `vencida` (la limpieza, sección 13) o
 * `descartada` (Axs, a mano). De `vistaPrevia` también se llega directo a `pagada`: si el proceso murió después de pedir el débito
 * y antes de guardar `pagando`, el pago que entra igual la tiene que encontrar pagada. `pagada`, `vencida` y `descartada` son
 * finales: lo pagado no se desanda y lo vencido o descartado ya perdió su cliente y su sitio. Una consulta (plan a medida) pasa de
 * `consulta` a `contactada` cuando Axs le escribe, y `descartada` es el único estado que comparten las dos.
 */
export const TRANSICIONES_DEL_ALTA: Readonly<Record<ClaveDeEstadoDelAlta, readonly ClaveDeEstadoDelAlta[]>> = {
  vistaPrevia: ["pagando", "pagada", "vencida", "descartada"],
  pagando: ["pagada", "vencida", "descartada"],
  pagada: [],
  vencida: [],
  descartada: [],
  consulta: ["contactada", "descartada"],
  contactada: ["descartada"],
};

/** Una entrada del `historial` del alta: cuándo, de qué estado a cuál, por qué y quién. */
export interface EntradaDelHistorialDelAlta {
  /** El instante, en ISO 8601. */
  en: string;
  de: ClaveDeEstadoDelAlta;
  a: ClaveDeEstadoDelAlta;
  porque: string;
  quien: string;
}

/** ¿Está `de` a `a` entre las transiciones válidas? */
export function esTransicionValida(de: ClaveDeEstadoDelAlta, a: ClaveDeEstadoDelAlta): boolean {
  return TRANSICIONES_DEL_ALTA[de].includes(a);
}

/** Lo que dice el error de una transición que no está. La colección usa el mismo texto. */
export function mensajeDeLaTransicionInvalida(de: ClaveDeEstadoDelAlta, a: ClaveDeEstadoDelAlta): string {
  return `Un alta en «${de}» no pasa a «${a}».`;
}

/**
 * El estado nuevo de un alta y la entrada que el servicio agrega a su `historial`. Lanza, sin devolver nada, ante una transición que
 * no está en `TRANSICIONES_DEL_ALTA`. No cambia el alta que recibe. `ahora` es el instante de la entrada: los servicios pasan el
 * del reloj de los cobros; sin él, el de la máquina.
 */
export function cambiarEstado(
  alta: { estado: ClaveDeEstadoDelAlta },
  a: ClaveDeEstadoDelAlta,
  porque: string,
  quien: string,
  ahora: Date = new Date(),
): { estado: ClaveDeEstadoDelAlta; entradaDelHistorial: EntradaDelHistorialDelAlta } {
  if (!esTransicionValida(alta.estado, a)) throw new Error(mensajeDeLaTransicionInvalida(alta.estado, a));
  return { estado: a, entradaDelHistorial: { en: ahora.toISOString(), de: alta.estado, a, porque, quien } };
}

/**
 * La entrada del `historial` de algo que pasó **sin cambiar de estado** (un alta que vuelve a pedir el pago, una limpieza que no la
 * venció): `de` y `a` son el estado de hoy. Con la misma forma que la de `cambiarEstado`, así ningún servicio arma una entrada a mano.
 * No cambia el alta que recibe. `ahora` es el instante de la entrada; sin él, el de la máquina.
 */
export function anotarEnElHistorial(
  alta: { estado: ClaveDeEstadoDelAlta },
  porque: string,
  quien: string,
  ahora: Date = new Date(),
): EntradaDelHistorialDelAlta {
  return { en: ahora.toISOString(), de: alta.estado, a: alta.estado, porque, quien };
}

/** Quién queda en el `historial` cuando lo hace el sistema (la limpieza, el oyente de los pagos, un reintento automático). */
export const QUIEN_EL_SISTEMA = "sistema";

/**
 * Quién queda en el `historial` cuando lo hace una persona del panel: dice que fue una persona del panel y su número, no su nombre ni su
 * correo (el historial no lleva datos personales). El número alcanza para saber a quién preguntarle.
 */
export function quienDelPanel(persona: { id: number }): string {
  return `persona del panel (${persona.id})`;
}
