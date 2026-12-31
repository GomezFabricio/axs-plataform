"use client";

import { useEffect, useRef, useState } from "react";

/**
 * El comienzo de la dirección de una ficha de perfume: `#perfume/<ancla>` (DP9 del rediseño de los sitios). La vitrina usa el que trae
 * la sección (`prefijoDeLaFicha`: `#producto/` en un comercio, diseño del molde de comercios 5.2); esta constante queda para la
 * pasarela de giros, que es de lujo y solo de decants.
 */
export const PREFIJO_DE_LA_FICHA = "#perfume/";

/**
 * El ancla que nombra una dirección (`location.hash`), o nulo si no es la de una ficha con ese prefijo. Una dirección mal escrita
 * («%E0%A4%A», que `decodeURIComponent` no lee) no es de ninguna ficha: no lanza.
 */
function anclaDeLaDireccion(hash: string, prefijo: string): string | null {
  if (!hash.startsWith(prefijo)) return null;
  try {
    return decodeURIComponent(hash.slice(prefijo.length));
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
function limpiarLaDireccion(prefijo: string): void {
  if (location.hash.startsWith(prefijo)) history.replaceState(history.state, "", `${location.pathname}${location.search}`);
}

/**
 * A dónde vuelve el foco al cerrar la ficha: lo que lo tenía al abrirla, si es algo a lo que volver; si no, el último enlace a esa
 * ficha que se tocó (el «Ver la ficha» de la pasarela: Chromium suelta el foco al seguir un enlace a un elemento que no se ve, y Safari
 * no enfoca un enlace al tocarlo); y si tampoco, la tarjeta de ese perfume en la vitrina, si se está viendo (al entrar por la dirección
 * no hay nada enfocado).
 */
function origenDeLaFicha(id: number, ancla: string, tocado: HTMLAnchorElement | null, prefijo: string): HTMLElement | null {
  const enfocado = document.activeElement;
  if (enfocado instanceof HTMLElement && enfocado !== document.body && !enfocado.closest("dialog")) return enfocado;
  if (tocado?.isConnected && tocado.getAttribute("href") === `${prefijo}${ancla}`) return tocado;
  return document.querySelector<HTMLElement>(`[data-vitrina] a[data-abre-la-ficha="${id}"]`);
}

/** El enlace a una ficha que recibió el clic (o Enter, que también es un clic), o nulo. */
function enlaceAUnaFicha(objetivo: EventTarget | null, prefijo: string): HTMLAnchorElement | null {
  if (!(objetivo instanceof Element)) return null;
  const enlace = objetivo.closest(`a[href^="${prefijo}"]`);
  return enlace instanceof HTMLAnchorElement ? enlace : null;
}

/**
 * La ficha abierta de la vitrina y su dirección (DP9 y L3 del rediseño de los sitios): qué perfume está abierto, y abrirla y cerrarla
 * escribiendo y limpiando `<prefijo><ancla>` (`#perfume/<ancla>` en perfumes y decants, `#producto/<ancla>` en un comercio: el
 * `prefijoDeLaFicha` de la sección). `anclas` son las de los perfumes de la sección, por id, tal como las manda el CMS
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
 * - **Cerrar** (`cerrar`) limpia la dirección, también con `replaceState`; si la ficha la abrió un cambio de dirección que sumó una
 *   entrada (el enlace de la pasarela), vuelve atrás (`history.back()`), así no queda una entrada muerta. Abierta al entrar por un
 *   enlace compartido, no: atrás saldría del sitio.
 * - **El foco** vuelve, al cerrarse, a lo que lo tenía al abrirla, o al enlace que la abrió (la tarjeta o el «Ver la ficha» de la
 *   pasarela), o a la tarjeta de ese perfume (`origenDeLaFicha`), sin mover la página (`preventScroll`). Se devuelve cuando la ficha ya está cerrada (el efecto corre después del de quien cierra el `<dialog>`):
 *   mientras está abierta como modal, el resto de la página no puede recibir el foco.
 */
export function usarFichaPorDireccion(anclas: ReadonlyMap<number, string>, prefijo: string): { abierta: number | null; abrir(id: number): void; cerrar(): void } {
  const [abierta, setAbierta] = useState<number | null>(null);
  const origen = useRef<HTMLElement | null>(null);
  const tocado = useRef<HTMLAnchorElement | null>(null);
  // Si la ficha abierta la trajo un cambio de dirección que sumó una entrada al historial (el enlace de la pasarela): cerrarla vuelve
  // atrás en lugar de reescribir esa entrada, que quedaría muerta (m1 de la revisión).
  const conEntradaPropia = useRef(false);
  // Mientras «atrás» no llegó (`history.back()` es asíncrono), la dirección no se toca.
  const yendoAtras = useRef(false);
  const anterior = useRef<number | null>(null);
  // Lo que leen los oyentes de la dirección, que se suscriben una sola vez: las anclas y la ficha abierta de este dibujo.
  const lasAnclas = useRef(anclas);
  lasAnclas.current = anclas;
  const elPrefijo = useRef(prefijo);
  elPrefijo.current = prefijo;
  const abiertaAhora = useRef(abierta);
  abiertaAhora.current = abierta;

  useEffect(() => {
    function desdeLaDireccion(alCambiar: boolean) {
      yendoAtras.current = false;
      const ancla = anclaDeLaDireccion(location.hash, elPrefijo.current);
      if (ancla === null) {
        conEntradaPropia.current = false;
        setAbierta(null);
        return;
      }
      const id = idDelAncla(lasAnclas.current, ancla);
      if (id === null) {
        conEntradaPropia.current = false;
        limpiarLaDireccion(elPrefijo.current);
        setAbierta(null);
        return;
      }
      if (abiertaAhora.current === null) {
        origen.current = origenDeLaFicha(id, ancla, tocado.current, elPrefijo.current);
        // Al entrar por un enlace compartido no hay a dónde volver dentro del sitio: atrás saldría de él.
        conEntradaPropia.current = alCambiar;
      }
      setAbierta(id);
    }
    const alCambiarLaDireccion = () => desdeLaDireccion(true);
    function alTocar(evento: MouseEvent) {
      tocado.current = enlaceAUnaFicha(evento.target, elPrefijo.current);
    }
    desdeLaDireccion(false);
    window.addEventListener("hashchange", alCambiarLaDireccion);
    // En la captura: se anota antes de que el enlace cambie la dirección, aunque algo lo detenga después.
    document.addEventListener("click", alTocar, true);
    return () => {
      window.removeEventListener("hashchange", alCambiarLaDireccion);
      document.removeEventListener("click", alTocar, true);
    };
  }, []);

  useEffect(() => {
    const habia = anterior.current;
    anterior.current = abierta;
    if (abierta !== null || habia === null) return;
    const destino = origen.current;
    origen.current = null;
    // Sin mover la página: queda donde estaba cuando se abrió la ficha.
    if (destino?.isConnected) destino.focus({ preventScroll: true });
  }, [abierta]);

  return {
    abierta,
    abrir(id) {
      const ancla = anclas.get(id);
      if (ancla === undefined) return;
      if (abierta === null) {
        origen.current = origenDeLaFicha(id, ancla, tocado.current, prefijo);
        conEntradaPropia.current = false;
      }
      setAbierta(id);
      history.replaceState(history.state, "", `${prefijo}${ancla}`);
    },
    cerrar() {
      // Quien cierra el `<dialog>` puede avisar dos veces (su camino y el evento `close`): se vuelve atrás una sola vez, y solo si la
      // dirección todavía es la de la ficha (con «atrás» del navegador ya no lo es).
      const volverAtras = conEntradaPropia.current && location.hash.startsWith(prefijo);
      conEntradaPropia.current = false;
      setAbierta(null);
      if (yendoAtras.current) return;
      if (volverAtras) {
        yendoAtras.current = true;
        history.back();
      } else limpiarLaDireccion(prefijo);
    },
  };
}
