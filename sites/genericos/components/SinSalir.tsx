"use client";

import { useEffect } from "react";

/**
 * Los enlaces del borrador del alta no sacan a la persona de la página (diseño del alta con vista previa, sección 8, D15). El botón de
 * WhatsApp de un sitio recién armado lleva a un número de ejemplo y un enlace externo dentro del marco no carga: el clic en todo enlace
 * que no sea un ancla de esta misma página se cancela, también el clic del medio y el que abriría otra pestaña. Las anclas (`#contacto`)
 * siguen andando. No cambia ninguna sección de la biblioteca ni se ve: la barrera de verdad es el `sandbox` del marco del sitio de Axs
 * (D59); esto evita que un clic deje el marco en blanco.
 */

/** Si el enlace lleva a un punto de esta misma página: la misma dirección sin mirar el `#`, con un `#` (aunque vacío). */
function esUnAnclaDeEstaPagina(href: string): boolean {
  let destino: URL;
  try {
    destino = new URL(href, window.location.href);
  } catch {
    return false;
  }
  const actual = window.location;
  const mismaPagina = destino.origin === actual.origin && destino.pathname === actual.pathname && destino.search === actual.search;
  return mismaPagina && (destino.hash !== "" || href.includes("#"));
}

function cancelarSiSale(evento: MouseEvent): void {
  if (!(evento.target instanceof Element)) return;
  const enlace = evento.target.closest("a[href]");
  if (enlace === null) return;
  const abreOtraPestana = enlace.getAttribute("target") !== null && enlace.getAttribute("target") !== "_self";
  if (!abreOtraPestana && esUnAnclaDeEstaPagina(enlace.getAttribute("href") ?? "")) return;
  evento.preventDefault();
}

export function SinSalir(): null {
  useEffect(() => {
    // En la fase de captura y sobre el documento: antes que cualquier manejador de las secciones.
    document.addEventListener("click", cancelarSiSale, true);
    document.addEventListener("auxclick", cancelarSiSale, true);
    return () => {
      document.removeEventListener("click", cancelarSiSale, true);
      document.removeEventListener("auxclick", cancelarSiSale, true);
    };
  }, []);
  return null;
}
