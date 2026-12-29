"use client";

import { useSyncExternalStore } from "react";

/**
 * La pausa de los giros (DP7 del rediseño de los sitios): una sola para toda la página. Los giros no se detienen solos (van en bucle
 * mientras se ven) y por eso tienen un control para pausarlos (WCAG 2.2.2); como la portada y la pasarela son secciones separadas, la
 * pausa vive en este módulo y no en una de ellas: «Pausar el giro» en una para también los de la otra, y ninguno arranca solo hasta
 * «Seguir el giro». Dura lo que dura la página: no se guarda entre visitas.
 *
 * Con menos movimiento, «Ver el giro» pone en bucle el giro que la persona pidió aunque estuvieran en pausa, pero solo ese: los demás
 * siguen pausados (la ronda de la tarea 7, menor 3). Por eso un giro puede tener nombre (`idDelGiro`, el mismo en su video y en su
 * control): el pedido lo deja fuera de la pausa (`verSoloEsteGiro`) hasta el próximo «Pausar el giro» o «Seguir el giro», que vuelven a
 * valer para todos.
 */

let enPausa = false;
/** Los giros que la persona pidió con «Ver el giro» después de la pausa: andan aunque los demás sigan pausados. */
let pedidosEnLaPausa: ReadonlySet<string> = new Set();
const oyentes = new Set<() => void>();

function cambiar(valor: boolean): void {
  if (enPausa === valor && pedidosEnLaPausa.size === 0) return;
  enPausa = valor;
  pedidosEnLaPausa = new Set();
  avisar();
}

function avisar(): void {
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

/**
 * «Ver el giro» de un giro con nombre: si los giros están en pausa, ese anda y los demás siguen pausados. Sin pausa no cambia nada (ya
 * anda todo lo que le toca).
 */
export function verSoloEsteGiro(idDelGiro: string): void {
  if (!enPausa || pedidosEnLaPausa.has(idDelGiro)) return;
  pedidosEnLaPausa = new Set([...pedidosEnLaPausa, idDelGiro]);
  avisar();
}

/**
 * Si este giro está en pausa: la persona pausó los giros y no pidió este después con «Ver el giro». Sin nombre, la pausa de todos. En el
 * servidor y al hidratar, no: el HTML del servidor dice «Pausar el giro».
 */
export function useGirosEnPausa(idDelGiro?: string): boolean {
  return useSyncExternalStore(
    suscribirse,
    () => enPausa && !(idDelGiro !== undefined && pedidosEnLaPausa.has(idDelGiro)),
    () => false,
  );
}
