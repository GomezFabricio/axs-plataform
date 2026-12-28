"use client";

import { useSyncExternalStore } from "react";

/**
 * La pausa de los giros (DP7 del rediseño de los sitios): una sola para toda la página. Los giros no se detienen solos (van en bucle
 * mientras se ven) y por eso tienen un control para pausarlos (WCAG 2.2.2); como la portada y la pasarela son secciones separadas, la
 * pausa vive en este módulo y no en una de ellas: «Pausar el giro» en una para también los de la otra, y ninguno arranca solo hasta
 * «Seguir el giro». Dura lo que dura la página: no se guarda entre visitas.
 */

let enPausa = false;
const oyentes = new Set<() => void>();

function cambiar(valor: boolean): void {
  if (enPausa === valor) return;
  enPausa = valor;
  for (const oyente of [...oyentes]) oyente();
}

function suscribirse(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

/** Pausa todos los giros de la página, los que se ven y los que van a montarse. */
export function pausarLosGiros(): void {
  cambiar(true);
}

/** Saca la pausa: cada giro vuelve a andar si le toca (activo, en pantalla y con movimiento). */
export function seguirLosGiros(): void {
  cambiar(false);
}

/** Si la persona pausó los giros. En el servidor y al hidratar, no: el HTML del servidor dice «Pausar el giro». */
export function useGirosEnPausa(): boolean {
  return useSyncExternalStore(
    suscribirse,
    () => enPausa,
    () => false,
  );
}
