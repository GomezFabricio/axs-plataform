"use client";

import { useEffect, useRef, useState } from "react";

/** El comienzo de la dirección de una ficha: `#perfume/<ancla>` (DP9 del rediseño de los sitios). */
export const PREFIJO_DE_LA_FICHA = "#perfume/";

/**
 * El ancla que nombra una dirección (`location.hash`), o nulo si no es la de una ficha. Una dirección mal escrita («%E0%A4%A», que
 * `decodeURIComponent` no lee) no es de ninguna ficha: no lanza.
 */
function anclaDeLaDireccion(hash: string): string | null {
  if (!hash.startsWith(PREFIJO_DE_LA_FICHA)) return null;
  try {
    return decodeURIComponent(hash.slice(PREFIJO_DE_LA_FICHA.length));
  } catch {
    return "";
  }
}

/** El id del perfume que tiene esa ancla, o nulo. */
function idDelAncla(anclas: ReadonlyMap<number, string>, ancla: string): number | null {
  for (const [id, suya] of anclas) if (suya === ancla) return id;
  return null;
}

/** La dirección sin la ficha: la misma página, sin sumar una entrada al historial. */
function limpiarLaDireccion(): void {
  if (location.hash.startsWith(PREFIJO_DE_LA_FICHA)) history.replaceState(history.state, "", `${location.pathname}${location.search}`);
}

/**
 * A dónde vuelve el foco al cerrar la ficha: lo que lo tenía al abrirla, si es algo a lo que volver; si no, el último enlace a esa
 * ficha que se tocó (el «Ver la ficha» de la pasarela: Chromium suelta el foco al seguir un enlace a un elemento que no se ve, y Safari
 * no enfoca un enlace al tocarlo); y si tampoco, la tarjeta de ese perfume en la vitrina, si se está viendo (al entrar por la dirección
 * no hay nada enfocado).
 */
function origenDeLaFicha(id: number, ancla: string, tocado: HTMLAnchorElement | null): HTMLElement | null {
  const enfocado = document.activeElement;
  if (enfocado instanceof HTMLElement && enfocado !== document.body && !enfocado.closest("dialog")) return enfocado;
  if (tocado?.isConnected && tocado.getAttribute("href") === `${PREFIJO_DE_LA_FICHA}${ancla}`) return tocado;
  return document.querySelector<HTMLElement>(`[data-vitrina] a[data-abre-la-ficha="${id}"]`);
}

/** El enlace a una ficha que recibió el clic (o Enter, que también es un clic), o nulo. */
function enlaceAUnaFicha(objetivo: EventTarget | null): HTMLAnchorElement | null {
  if (!(objetivo instanceof Element)) return null;
  const enlace = objetivo.closest(`a[href^="${PREFIJO_DE_LA_FICHA}"]`);
  return enlace instanceof HTMLAnchorElement ? enlace : null;
}

/**
 * La ficha abierta de la vitrina y su dirección (DP9 y L3 del rediseño de los sitios): qué perfume está abierto, y abrirla y cerrarla
 * escribiendo y limpiando `#perfume/<ancla>`. `anclas` son las de los perfumes de la sección, por id, tal como las manda el CMS
 * (`producto.ancla`, G4): ninguna se calcula acá.
 *
 * - **Abrir** (`abrir`, la tarjeta) escribe la dirección con `history.replaceState`: no suma una entrada al historial, así «atrás» no
 *   pasa por cada ficha que se miró.
 * - **La dirección abre la ficha**: al montarse (se entró por un enlace compartido) y con cada `hashchange` (el enlace «Ver la ficha»
 *   de la pasarela de giros, DP15, o la dirección escrita a mano). Vale para todos los perfumes de la sección, también el que esconde
 *   un filtro o el que «Ver más» todavía no dibujó.
 * - **Una dirección de ficha sin perfume** (uno inactivo, que el CMS no manda, o un ancla inventada) no abre nada, no lanza y se limpia.
 *   Una dirección que no es de una ficha (`#preguntas`) no se toca.
 * - **Atrás cierra la ficha**: si la dirección deja de nombrar un perfume (la entrada que sumó el enlace de la pasarela), se cierra.
 * - **Cerrar** (`cerrar`) limpia la dirección, también con `replaceState`.
 * - **El foco** vuelve, al cerrarse, a lo que lo tenía al abrirla, o al enlace que la abrió (la tarjeta o el «Ver la ficha» de la
 *   pasarela), o a la tarjeta de ese perfume (`origenDeLaFicha`). Se devuelve cuando la ficha ya está cerrada (el efecto corre después del de quien cierra el `<dialog>`):
 *   mientras está abierta como modal, el resto de la página no puede recibir el foco.
 */
export function usarFichaPorDireccion(anclas: ReadonlyMap<number, string>): { abierta: number | null; abrir(id: number): void; cerrar(): void } {
  const [abierta, setAbierta] = useState<number | null>(null);
  const origen = useRef<HTMLElement | null>(null);
  const tocado = useRef<HTMLAnchorElement | null>(null);
  const anterior = useRef<number | null>(null);
  // Lo que leen los oyentes de la dirección, que se suscriben una sola vez: las anclas y la ficha abierta de este dibujo.
  const lasAnclas = useRef(anclas);
  lasAnclas.current = anclas;
  const abiertaAhora = useRef(abierta);
  abiertaAhora.current = abierta;

  useEffect(() => {
    function desdeLaDireccion() {
      const ancla = anclaDeLaDireccion(location.hash);
      if (ancla === null) {
        setAbierta(null);
        return;
      }
      const id = idDelAncla(lasAnclas.current, ancla);
      if (id === null) {
        limpiarLaDireccion();
        setAbierta(null);
        return;
      }
      if (abiertaAhora.current === null) origen.current = origenDeLaFicha(id, ancla, tocado.current);
      setAbierta(id);
    }
    function alTocar(evento: MouseEvent) {
      tocado.current = enlaceAUnaFicha(evento.target);
    }
    desdeLaDireccion();
    window.addEventListener("hashchange", desdeLaDireccion);
    // En la captura: se anota antes de que el enlace cambie la dirección, aunque algo lo detenga después.
    document.addEventListener("click", alTocar, true);
    return () => {
      window.removeEventListener("hashchange", desdeLaDireccion);
      document.removeEventListener("click", alTocar, true);
    };
  }, []);

  useEffect(() => {
    const habia = anterior.current;
    anterior.current = abierta;
    if (abierta !== null || habia === null) return;
    const destino = origen.current;
    origen.current = null;
    if (destino?.isConnected) destino.focus();
  }, [abierta]);

  return {
    abierta,
    abrir(id) {
      const ancla = anclas.get(id);
      if (ancla === undefined) return;
      if (abierta === null) origen.current = origenDeLaFicha(id, ancla, tocado.current);
      setAbierta(id);
      history.replaceState(history.state, "", `${PREFIJO_DE_LA_FICHA}${ancla}`);
    },
    cerrar() {
      setAbierta(null);
      limpiarLaDireccion();
    },
  };
}
