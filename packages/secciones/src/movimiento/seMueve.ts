"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import type { ClaveEstilo } from "@axs/cms-client";
import { ESTILO_POR_OMISION, seMueveSegun } from "./seMueveSegun";

/**
 * La única función que pregunta si algo se mueve (diseño, sección 7). Dos cosas la responden:
 * el estilo de animación que eligió la clienta (`sin-animacion` se comporta como quien pidió menos movimiento) y lo
 * que le pide el dispositivo. Ninguna otra parte del paquete ni de un sitio le pregunta al dispositivo: toda
 * sección, y todo componente de un sitio, usa `useSeMueve`. La CSS hace lo mismo con
 * `@media (prefers-reduced-motion: reduce)` y `[data-movimiento="sin-animacion"]` (cada sitio dice sus reglas).
 */

/**
 * La consulta del pedido de menos movimiento. Se exporta para lo que la decide sin JavaScript (el `<source media>` del cuadro quieto
 * del giro): así la consulta se escribe en un solo lugar, y nadie más le pregunta al dispositivo desde JavaScript.
 */
export const MENOS_MOVIMIENTO = "(prefers-reduced-motion: reduce)";

/**
 * La consulta de quien no pidió menos movimiento: la usa la CSS que solo anima entonces (la entrada de la portada con giro), así toda
 * animación vive dentro de ella y no hay nada que cancelar con menos movimiento. Se escribe acá por lo mismo que `MENOS_MOVIMIENTO`.
 */
export const CON_MOVIMIENTO = "(prefers-reduced-motion: no-preference)";

export const ContextoDeMovimiento = createContext<ClaveEstilo>(ESTILO_POR_OMISION);

/** La lista de la consulta, una sola para todos los que preguntan (se crea al primer uso: en el servidor no hay `window`). */
let listaDelDispositivo: MediaQueryList | undefined;

function lista(): MediaQueryList {
  listaDelDispositivo ??= window.matchMedia(MENOS_MOVIMIENTO);
  return listaDelDispositivo;
}

function suscribirse(aviso: () => void): () => void {
  const consulta = lista();
  consulta.addEventListener("change", aviso);
  return () => consulta.removeEventListener("change", aviso);
}

/**
 * Lo que pide el dispositivo. En el servidor y en la primera pasada del cliente vale «no pide menos», así la
 * hidratación no choca con el HTML del servidor; después de hidratar se corrige y sigue los cambios. Con
 * `suave` y un dispositivo que pide menos, esa primera pasada dice «se mueve»: Lenis se monta y se desmonta una
 * vez y cada `Reveal` cambia su elemento animado por uno quieto.
 */
function useDispositivoPideMenos(): boolean {
  return useSyncExternalStore(
    suscribirse,
    () => lista().matches,
    () => false,
  );
}

/** Falso con el estilo `sin-animacion` o si el dispositivo pide menos movimiento. */
export function useSeMueve(): boolean {
  const estilo = useContext(ContextoDeMovimiento);
  return seMueveSegun(estilo, useDispositivoPideMenos());
}
