"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import type { ClaveEstilo } from "@axs/cms-client";

/**
 * La única función que pregunta si algo se mueve (diseño, sección 7). Dos cosas la responden:
 * el estilo de animación que eligió la clienta (`sin-animacion` se comporta como quien pidió menos movimiento) y lo
 * que le pide el dispositivo. Ninguna otra parte del paquete ni de un sitio le pregunta al dispositivo: toda
 * sección, y todo componente de un sitio, usa `useSeMueve`. La CSS hace lo mismo con
 * `@media (prefers-reduced-motion: reduce)` y `[data-movimiento="sin-animacion"]` (cada sitio dice sus reglas).
 */

const MENOS_MOVIMIENTO = "(prefers-reduced-motion: reduce)";

/** El estilo con el que se mueve todo. Es el de hoy y el que vale cuando no hay proveedor. */
const ESTILO_POR_OMISION: ClaveEstilo = "suave";

/** El estilo que se comporta como quien pidió menos movimiento. */
const ESTILO_ESTATICO: ClaveEstilo = "sin-animacion";

export const ContextoDeMovimiento = createContext<ClaveEstilo>(ESTILO_POR_OMISION);

/** Si algo se mueve con ese estilo y ese pedido del dispositivo. Pura: es lo que `useSeMueve` decide. */
export function seMueveSegun(estilo: ClaveEstilo, dispositivoPideMenos: boolean): boolean {
  return estilo !== ESTILO_ESTATICO && !dispositivoPideMenos;
}

function suscribirse(aviso: () => void): () => void {
  const consulta = window.matchMedia(MENOS_MOVIMIENTO);
  consulta.addEventListener("change", aviso);
  return () => consulta.removeEventListener("change", aviso);
}

/**
 * Lo que pide el dispositivo. En el servidor y en la primera pasada del cliente vale «no pide menos», así la
 * hidratación no choca con el HTML del servidor; después de hidratar se corrige y sigue los cambios.
 */
function useDispositivoPideMenos(): boolean {
  return useSyncExternalStore(
    suscribirse,
    () => window.matchMedia(MENOS_MOVIMIENTO).matches,
    () => false,
  );
}

/** Falso con el estilo `sin-animacion` o si el dispositivo pide menos movimiento. */
export function useSeMueve(): boolean {
  const estilo = useContext(ContextoDeMovimiento);
  return seMueveSegun(estilo, useDispositivoPideMenos());
}
