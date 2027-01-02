"use client";

// Copiado de `sites/perfumerias/casa-benitez/components/LenisProvider.tsx` (D18, D36), que es la de `sites/influencers/sabrina/components/LenisProvider.tsx`
// con una diferencia: la cabecera genérica va en el flujo de la página y no tapa nada, así que el salto deja el mismo aire que
// `scroll-margin-top` en `app/globals.css`.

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

    // Lenis no intercepta anchors por su cuenta: lo hacemos a mano para que los saltos a una sección sean scroll suave y no
    // un corte seco, con el aire de arriba de `:where(section[id])` en app/globals.css (1.5rem).
    function aireDeArriba() {
      return parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.5;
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
      lenis.scrollTo(destino, { offset: -aireDeArriba() });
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
