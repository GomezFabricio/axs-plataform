import type { ContenidoDeSitio } from "@axs/cms-client";
import { AvisosDeVistaPrevia } from "@axs/secciones/basicos";
import { PaginaDelSitio } from "./PaginaDelSitio";

// Copiado de `sites/perfumerias/casa-benitez/components/PaginaConAvisos.tsx` (D18, D36).

/**
 * La página con la franja de avisos arriba si el contenido los trae (solo la vista previa los trae). La dibujan la página del sitio
 * (lo publicado y el borrador de la pestaña) y la vista al costado del editor: no pueden diferir. La franja va en el flujo, arriba
 * de la cabecera; la cabecera queda pegada arriba recién cuando la franja sale de la pantalla, así no la tapa.
 */
export function PaginaConAvisos({ sitio }: { sitio: ContenidoDeSitio }) {
  return (
    <>
      {sitio.avisos !== undefined && sitio.avisos.length > 0 ? <AvisosDeVistaPrevia avisos={sitio.avisos} /> : null}
      <PaginaDelSitio sitio={sitio} />
    </>
  );
}
