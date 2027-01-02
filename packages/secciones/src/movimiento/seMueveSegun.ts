import type { ClaveEstilo } from "@axs/cms-client";

/**
 * La decisión de si algo se mueve, sin React y sin `"use client"`: un componente de servidor puede importarla y
 * llamarla. `useSeMueve` (`seMueve.ts`, de cliente) le da el pedido del dispositivo.
 */

/** El estilo con el que se mueve todo. Es el de hoy y el que vale cuando no hay proveedor. */
export const ESTILO_POR_OMISION: ClaveEstilo = "suave";

/** El estilo que se comporta como quien pidió menos movimiento. */
export const ESTILO_ESTATICO: ClaveEstilo = "sin-animacion";

/** Si algo se mueve con ese estilo y ese pedido del dispositivo. Pura: es lo que `useSeMueve` decide. */
export function seMueveSegun(estilo: ClaveEstilo, dispositivoPideMenos: boolean): boolean {
  return estilo !== ESTILO_ESTATICO && !dispositivoPideMenos;
}
