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
