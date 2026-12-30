"use client";

import { useCallback, useEffect } from "react";
import type { ContenidoDeSitio, PreciosPublicos } from "@axs/cms-client";
import { VistaEnVivo } from "@axs/secciones/vista-previa";
import type { OpcionesDeLaVidriera } from "@/lib/contenido";
import { pedirElContenidoEnVivo } from "@/lib/vistaEnVivo";
import { VistaDelBorrador } from "./VistaDelBorrador";

// Copiado de `sites/perfumerias/decants/components/VistaEnVivoDeDecants.tsx` (D23, D57), con los precios y las opciones del alta que lee el
// servidor, y con los enlaces que no navegan de `sites/genericos/components/SinSalir.tsx` (sección 20 del diseño).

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

/**
 * Cancela el clic en todo enlace que no sea un ancla de esta misma página, también el del medio y el que abriría otra pestaña. Dentro del
 * marco del panel, «Planes» o un botón al alta dejarían el marco en lo publicado o en el alta, y quien edita dejaría de ver lo que escribe.
 * `Link` de Next mira `defaultPrevented` y tampoco navega con su router.
 */
function cancelarSiSale(evento: MouseEvent): void {
  if (!(evento.target instanceof Element)) return;
  const enlace = evento.target.closest("a[href]");
  if (enlace === null) return;
  const abreOtraPestana = enlace.getAttribute("target") !== null && enlace.getAttribute("target") !== "_self";
  if (!abreOtraPestana && esUnAnclaDeEstaPagina(enlace.getAttribute("href") ?? "")) return;
  evento.preventDefault();
}

/**
 * La vista al costado del editor (DP26), en el navegador: arranca con lo guardado (`inicial`, que ya llegó armado del servidor) y, cuando el
 * panel manda lo que se escribe sin guardar, le pide al sitio el contenido armado (y el sitio, al CMS) y lo dibuja con `VistaDelBorrador`,
 * la misma de la pestaña. Solo habla con el origen exacto del panel. Los enlaces internos no navegan.
 */
export function VistaEnVivoDeLaVidriera({
  inicial,
  token,
  origenDelPanel,
  precios,
  opciones,
}: {
  inicial: ContenidoDeSitio;
  token: string;
  origenDelPanel: string;
  precios: PreciosPublicos | null;
  opciones: OpcionesDeLaVidriera | null;
}) {
  const pedirContenido = useCallback((datos: unknown) => pedirElContenidoEnVivo(token, datos), [token]);
  useEffect(() => {
    // En la fase de captura y sobre el documento: antes que cualquier manejador de las secciones y que `Link`.
    document.addEventListener("click", cancelarSiSale, true);
    document.addEventListener("auxclick", cancelarSiSale, true);
    return () => {
      document.removeEventListener("click", cancelarSiSale, true);
      document.removeEventListener("auxclick", cancelarSiSale, true);
    };
  }, []);
  return (
    <VistaEnVivo
      inicial={inicial}
      origenDelPanel={origenDelPanel}
      pedirContenido={pedirContenido}
      dibujar={(contenido) => <VistaDelBorrador contenido={contenido} precios={precios} opciones={opciones} />}
    />
  );
}
