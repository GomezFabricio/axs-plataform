import type { ContenidoDeSitio } from "@axs/cms-client";
import { AvisosDeVistaPrevia } from "@axs/secciones/basicos";
import { PaginaDelSitio } from "./PaginaDelSitio";

/** Hay algo que mostrar arriba: avisos de lo que impediría publicar o advertencias que no lo impiden. */
function tieneAvisos(sitio: ContenidoDeSitio): boolean {
  return (sitio.avisos?.length ?? 0) > 0 || (sitio.advertencias?.length ?? 0) > 0;
}

/**
 * La página con la franja de avisos arriba si el contenido los trae (solo la vista previa los trae). La dibujan la
 * página del sitio (lo publicado y el borrador de la pestaña) y la vista al costado del editor: no pueden diferir.
 */
export function PaginaConAvisos({ sitio }: { sitio: ContenidoDeSitio }) {
  return (
    <>
      {/* La cabecera es fija: la franja baja lo que ella ocupa para no quedar tapada. */}
      {tieneAvisos(sitio) ? (
        <div style={{ paddingTop: "6rem" }}>
          <AvisosDeVistaPrevia avisos={sitio.avisos ?? []} advertencias={sitio.advertencias ?? []} />
        </div>
      ) : null}
      <PaginaDelSitio sitio={sitio} />
    </>
  );
}
