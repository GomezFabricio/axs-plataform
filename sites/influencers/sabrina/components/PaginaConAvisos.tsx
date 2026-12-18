import type { ContenidoDeSitio } from "@axs/cms-client";
import { AvisosDeVistaPrevia } from "@axs/secciones/basicos";
import { PaginaDelSitio } from "./PaginaDelSitio";

/**
 * La página con la franja de avisos arriba si el contenido los trae (solo la vista previa los trae). La dibujan la
 * página del sitio (lo publicado y el borrador de la pestaña) y la vista al costado del editor: no pueden diferir.
 */
export function PaginaConAvisos({ sitio }: { sitio: ContenidoDeSitio }) {
  return (
    <>
      {/* La cabecera es fija: la franja baja lo que ella ocupa para no quedar tapada. */}
      {sitio.avisos !== undefined && sitio.avisos.length > 0 ? (
        <div style={{ paddingTop: "6rem" }}>
          <AvisosDeVistaPrevia avisos={sitio.avisos} />
        </div>
      ) : null}
      <PaginaDelSitio sitio={sitio} />
    </>
  );
}
