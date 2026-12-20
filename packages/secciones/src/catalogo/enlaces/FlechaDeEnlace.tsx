"use client";

import { Icono } from "../../basicos/Icono";
import { useSeMueve } from "../../movimiento/seMueve";

/**
 * La flecha `arrow-up-right` del final de cada enlace (diseño, sección 8.3). Es lo único de los enlaces que pide el
 * navegador: le pregunta a `useSeMueve` si la página se mueve y, solo en ese caso, se marca con `data-mueve`, que es lo que
 * la hoja de `partes.tsx` busca para correrla 2 px al pasar el puntero. Con `sin-animacion` o con menos movimiento pedido
 * queda quieta, igual que el resto de la página.
 */
export function FlechaDeEnlace({ color }: { color: string }) {
  const seMueve = useSeMueve();
  return (
    <span className="axs-enlace-flecha" data-mueve={seMueve ? "" : undefined}>
      <Icono nombre="arrow-up-right" size={20} peso="regular" color={color} />
    </span>
  );
}
