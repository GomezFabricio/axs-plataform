"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Qué tramo de la pista de giros está activo (DP12 del rediseño de los sitios): el de la centinela que cruza la línea del medio de la
 * pantalla. Cada tramo tiene su centinela, un elemento invisible de la pista que ocupa su parte del recorrido; un `IntersectionObserver`
 * con el margen de `LINEA_DEL_MEDIO` avisa cuál la cruza. Nada escucha el scroll.
 *
 * Mientras ninguna la cruza (la pista todavía no llegó arriba, o ya se fue), queda el último activo; al principio, el primero. Sin
 * `IntersectionObserver`, el primero. Las centinelas son las de `centinelas.current` cuando se monta quien lo usa (la lista de una
 * pasarela no cambia mientras la página está abierta).
 */

/** El margen que deja de la pantalla solo su línea del medio: una centinela «se ve» cuando la cruza. */
export const LINEA_DEL_MEDIO = "-50% 0px -50% 0px";

export function usarTramoActivo(centinelas: RefObject<HTMLElement[]>): number {
  const [activo, setActivo] = useState(0);
  useEffect(() => {
    // La posición en la lista es el número del tramo: se copia como está, sin sacar ningún hueco.
    const elementos = [...centinelas.current];
    if (elementos.length === 0 || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (!entrada.isIntersecting) continue;
          const indice = elementos.indexOf(entrada.target as HTMLElement);
          if (indice !== -1) setActivo(indice);
        }
      },
      { rootMargin: LINEA_DEL_MEDIO },
    );
    for (const elemento of elementos) if (elemento !== undefined) observador.observe(elemento);
    return () => observador.disconnect();
  }, [centinelas]);
  return activo;
}
