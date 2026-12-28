"use client";

import { useEffect } from "react";

/** El alto de la cabecera si todavía no tiene medida (el DOM de los tests no mide): el de la maqueta en escritorio. */
const ALTO_SI_NO_HAY_CABECERA = 76;

/**
 * Marca `<html>` con `data-sobre-estudio` mientras la cabecera pasa por encima de una sección con `data-estudio` (la portada con giro
 * y la pasarela de giros, D7 del rediseño de los sitios). Con eso la hoja de la cabecera y la del sitio (el botón flotante) toman el
 * color del estudio: el cambio es de color, sin movimiento. No dibuja nada.
 *
 * Lo dice un `IntersectionObserver`, nunca el evento de scroll. Su caja es una línea de 1 px pegada debajo de la cabecera: la cabecera
 * toma el color de lo que tiene justo debajo. La maqueta v5 miraba la franja entera de la cabecera (un margen de -1 px arriba), y así,
 * después de un salto del menú a «Los perfumes» (la sección clara que sigue a la pasarela, que queda a la altura de la cabecera), la
 * cabecera seguía oscura sobre la página clara mientras tapaba los últimos 76 px de la banda (D24 del rediseño). Mientras alguna banda
 * cruce la línea, la marca sigue. Con otro tamaño de pantalla la línea se vuelve a medir (la cabecera cambia de alto en el celular).
 * `firma` cambia cuando cambian las secciones de la página (la vista al costado del editor): ahí se vuelven a buscar las bandas.
 */
export function MarcaSobreElEstudio({ firma }: { firma: string }): null {
  useEffect(() => {
    const raiz = document.documentElement;
    const bandas = [...document.querySelectorAll("[data-estudio]")];
    if (bandas.length === 0 || typeof IntersectionObserver === "undefined") {
      raiz.removeAttribute("data-sobre-estudio");
      return;
    }
    const cabecera = document.querySelector("[data-cabecera-decants]");
    const debajo = new Set<Element>();
    let observador: IntersectionObserver | null = null;

    const marcar = () => {
      if (debajo.size > 0) raiz.setAttribute("data-sobre-estudio", "");
      else raiz.removeAttribute("data-sobre-estudio");
    };
    const mirar = () => {
      observador?.disconnect();
      debajo.clear();
      const alto = Math.round(cabecera?.getBoundingClientRect().height || ALTO_SI_NO_HAY_CABECERA);
      const resto = Math.max(0, window.innerHeight - alto - 1);
      observador = new IntersectionObserver(
        (entradas) => {
          for (const entrada of entradas) {
            if (entrada.isIntersecting) debajo.add(entrada.target);
            else debajo.delete(entrada.target);
          }
          marcar();
        },
        { rootMargin: `-${alto}px 0px -${resto}px 0px` },
      );
      for (const banda of bandas) observador.observe(banda);
    };

    mirar();
    window.addEventListener("resize", mirar);
    return () => {
      window.removeEventListener("resize", mirar);
      observador?.disconnect();
      raiz.removeAttribute("data-sobre-estudio");
    };
  }, [firma]);

  return null;
}
