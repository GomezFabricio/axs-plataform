"use client";

import { useEffect } from "react";

/** El alto de la cabecera si no hay ni medida ni hoja (el DOM de los tests no mide): el de la maqueta en escritorio. */
const ALTO_SI_NO_HAY_CABECERA = 76;

/** El alto mínimo de la cabecera que pone la hoja del sitio (`app/globals.css`): 76 px y, en el celular, 64. */
function altoDeLaHoja(raiz: HTMLElement): number {
  return Number.parseFloat(getComputedStyle(raiz).getPropertyValue("--alto-minimo-de-cabecera"));
}

/**
 * Lo que la cabecera le dice a la página mientras se baja. No dibuja nada.
 *
 * - **El alto de la cabecera.** La hoja da 76 px y 64 en el celular (`--alto-minimo-de-cabecera`), y con eso descuentan su alto la
 *   portada con giro, el escenario pegado de la pasarela, el título de las preguntas abiertas y los saltos a una sección
 *   (`--alto-de-cabecera`). Pero la cabecera crece con su contenido (un descriptor que parte en dos líneas a 360 px, un nombre de 30
 *   caracteres): un `ResizeObserver` la mide y, si mide más que la hoja, escribe su alto en `--alto-de-cabecera` de `<html>`, redondeado
 *   para arriba; si mide lo de la hoja, lo quita. En el caso común no escribe nada. Sin JavaScript quedan los valores de la hoja.
 * - **Sobre el estudio.** Marca `<html>` con `data-sobre-estudio` mientras la cabecera pasa por encima de una sección con
 *   `data-estudio` (la portada con giro y la pasarela de giros, D7 del rediseño de los sitios). Con eso la hoja de la cabecera y la del
 *   sitio (el botón flotante) toman el color del estudio: el cambio es de color, sin movimiento. Lo dice un `IntersectionObserver`,
 *   nunca el evento de scroll, sobre una línea de 1 px pegada debajo de la cabecera: la cabecera toma el color de lo que tiene justo
 *   debajo. La maqueta v5 miraba la franja entera de la cabecera (un margen de -1 px arriba), y así, después de un salto del menú a «Los
 *   perfumes» (la sección clara que sigue a la pasarela), la cabecera seguía oscura sobre la página clara (D24 del rediseño). Mientras
 *   alguna banda cruce la línea, la marca sigue. La raíz es el documento: con la raíz implícita, el navegador no aplica el margen dentro
 *   de un marco de otro origen, como la vista al costado del editor. La línea se vuelve a armar cuando cambia el alto de la cabecera o
 *   el tamaño de la pantalla.
 *
 * `firma` cambia cuando cambian las secciones de la página (la vista al costado del editor): ahí se vuelven a buscar las bandas.
 */
export function MarcaSobreElEstudio({ firma }: { firma: string }): null {
  useEffect(() => {
    const raiz = document.documentElement;
    const cabecera = document.querySelector<HTMLElement>("[data-cabecera-decants]");
    const bandas = [...document.querySelectorAll("[data-estudio]")];
    const debajo = new Set<Element>();
    let observador: IntersectionObserver | null = null;
    const deLaHoja = altoDeLaHoja(raiz);
    let alto = Math.ceil(cabecera?.getBoundingClientRect().height || (Number.isFinite(deLaHoja) ? deLaHoja : ALTO_SI_NO_HAY_CABECERA));

    const marcar = () => {
      if (debajo.size > 0) raiz.setAttribute("data-sobre-estudio", "");
      else raiz.removeAttribute("data-sobre-estudio");
    };
    const mirar = () => {
      observador?.disconnect();
      debajo.clear();
      if (bandas.length === 0 || typeof IntersectionObserver === "undefined") {
        marcar();
        return;
      }
      const resto = Math.max(0, window.innerHeight - alto - 1);
      observador = new IntersectionObserver(
        (entradas) => {
          for (const entrada of entradas) {
            if (entrada.isIntersecting) debajo.add(entrada.target);
            else debajo.delete(entrada.target);
          }
          marcar();
        },
        { root: document, rootMargin: `-${alto}px 0px -${resto}px 0px` },
      );
      for (const banda of bandas) observador.observe(banda);
    };
    /** La cabecera mide `medido` px: escribe el alto si pasa el de la hoja y, si cambió, vuelve a armar la línea. */
    const medir = (medido: number) => {
      const nuevo = Math.ceil(medido);
      const hoja = altoDeLaHoja(raiz);
      if (!Number.isFinite(hoja) || nuevo <= hoja) raiz.style.removeProperty("--alto-de-cabecera");
      else raiz.style.setProperty("--alto-de-cabecera", `${nuevo}px`);
      if (nuevo !== alto) {
        alto = nuevo;
        mirar();
      }
    };

    const medidor =
      cabecera === null || typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(([entrada]) => {
            if (entrada !== undefined) medir(entrada.borderBoxSize?.[0]?.blockSize ?? entrada.target.getBoundingClientRect().height);
          });
    if (medidor !== null && cabecera !== null) medidor.observe(cabecera);
    // Con otro tamaño de pantalla cambian la línea y, en el celular, el alto de la hoja aunque la cabecera mida lo mismo.
    const alCambiarLaPantalla = () => {
      if (medidor !== null && cabecera !== null) medir(cabecera.getBoundingClientRect().height);
      mirar();
    };

    mirar();
    window.addEventListener("resize", alCambiarLaPantalla);
    return () => {
      window.removeEventListener("resize", alCambiarLaPantalla);
      medidor?.disconnect();
      observador?.disconnect();
      raiz.removeAttribute("data-sobre-estudio");
      raiz.style.removeProperty("--alto-de-cabecera");
    };
  }, [firma]);

  return null;
}
