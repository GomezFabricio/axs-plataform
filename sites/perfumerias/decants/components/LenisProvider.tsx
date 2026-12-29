"use client";

// Copiado de `sites/perfumerias/casa-benitez/components/LenisProvider.tsx` (D18, D36), que es la de `sites/influencers/sabrina/components/LenisProvider.tsx`
// con dos diferencias: el salto deja arriba solo el `scroll-margin-top` de la sección (el alto de la cabecera pegada, `app/globals.css`),
// que Lenis ya lee, y solo suaviza los saltos a una sección (D24 del rediseño de los sitios).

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
    // un corte seco. El aire de arriba es el `scroll-margin-top` de la sección (`:where(section[id])` en app/globals.css: el alto de
    // la cabecera, que va pegada arriba y la taparía), que Lenis 1.3 ya descuenta al ir a un elemento: no se le pasa otro.
    function onClick(evento: MouseEvent) {
      // Un clic que ya atendió otro (la tarjeta de la vitrina abre su ficha y lo previene) no es un salto, y uno con Ctrl, Cmd, Mayús o
      // Alt, o con otro botón, es del navegador (abrir en otra pestaña o ventana), como en la ficha de la vitrina.
      if (evento.defaultPrevented) return;
      if (evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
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
      // Sin destino, o con un destino que no es una sección (la ficha de un perfume, `#perfume/<ancla>`, que abre el catálogo al cambiar
      // la dirección): el camino del navegador.
      if (!destino || destino.tagName !== "SECTION") return;
      evento.preventDefault();
      lenis.scrollTo(destino);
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
