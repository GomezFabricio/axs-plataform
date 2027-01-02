"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { useSeMueve } from "@axs/secciones/basicos";

/**
 * Smooth scroll con Lenis. Framer Motion (useScroll) lee el scroll nativo que
 * Lenis maneja, asi que el hero crossfade y los reveals quedan sincronizados.
 * Si no se mueve nada (el estilo sin-animacion o un dispositivo que pidio menos movimiento), Lenis
 * no se monta: scroll nativo y listo.
 */
export function LenisProvider({ children }: { children: React.ReactNode }) {
  const seMueve = useSeMueve();

  useEffect(() => {
    if (!seMueve) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });

    let id = 0;
    function raf(tiempo: number) {
      lenis.raf(tiempo);
      id = requestAnimationFrame(raf);
    }
    id = requestAnimationFrame(raf);

    // Lenis no intercepta anchors por su cuenta: lo hacemos a mano para que los
    // saltos (#top, #pilares, #contacto) sean scroll suave y no un corte seco.
    // El offset compensa el header fixed para que la seccion no quede tapada.
    function alturaHeader() {
      const header = document.querySelector("header");
      return header ? header.getBoundingClientRect().height + 12 : 0;
    }
    function onClick(evento: MouseEvent) {
      const ancla = (evento.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
        'a[href^="#"]',
      );
      if (!ancla) return;
      const href = ancla.getAttribute("href");
      if (!href || href === "#") return;
      const idDestino = href.slice(1);
      if (idDestino === "top") {
        evento.preventDefault();
        lenis.scrollTo(0);
        return;
      }
      const destino = document.getElementById(idDestino);
      if (!destino) return; // anchor sin destino: dejar comportamiento nativo
      evento.preventDefault();
      lenis.scrollTo(destino, { offset: -alturaHeader() });
      // El foco va a la sección (WCAG 2.4.3, S7 de la revisión final): sin esto, el siguiente Tab seguía desde el enlace. Sin volver a
      // mover la página (eso lo hace Lenis), y el ancla queda en la dirección, como en un salto nativo.
      if (!destino.hasAttribute("tabindex")) destino.setAttribute("tabindex", "-1");
      destino.focus({ preventScroll: true });
      history.pushState(null, "", href);
    }
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      cancelAnimationFrame(id);
      lenis.destroy();
    };
  }, [seMueve]);

  return <>{children}</>;
}
