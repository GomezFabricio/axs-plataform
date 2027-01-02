import type { ContenidoDeSitio } from "@axs/cms-client";
import { AvisosDeVistaPrevia } from "@axs/secciones/basicos";
import { PaginaDelSitio } from "./PaginaDelSitio";

// Copiado de `sites/influencers/sabrina/components/PaginaConAvisos.tsx` (D36), sin el `paddingTop`, como el de la aplicación genérica.

/**
 * La página con la franja de avisos arriba si el contenido los trae (solo la vista previa los trae). La dibujan la página del sitio
 * (lo publicado y el borrador de la pestaña) y la vista al costado del editor: no pueden diferir. La cabecera genérica va en el flujo
 * y no es fija: la franja no necesita bajarse para no quedar tapada.
 */
export function PaginaConAvisos({ sitio }: { sitio: ContenidoDeSitio }) {
  return (
    <>
      {sitio.avisos !== undefined && sitio.avisos.length > 0 ? <AvisosDeVistaPrevia avisos={sitio.avisos} /> : null}
      <PaginaDelSitio sitio={sitio} />
    </>
  );
}
