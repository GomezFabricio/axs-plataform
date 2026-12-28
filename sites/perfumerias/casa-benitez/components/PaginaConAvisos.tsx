import type { ContenidoDeSitio } from "@axs/cms-client";
import { AvisosDeVistaPrevia } from "@axs/secciones/basicos";
import { PaginaDelSitio } from "./PaginaDelSitio";

/** Hay algo que mostrar arriba: avisos de lo que impediría publicar o advertencias que no lo impiden. */
function tieneAvisos(sitio: ContenidoDeSitio): boolean {
  return (sitio.avisos?.length ?? 0) > 0 || (sitio.advertencias?.length ?? 0) > 0;
}

// Copiado de `sites/influencers/sabrina/components/PaginaConAvisos.tsx` (D36), sin el `paddingTop`, como el de la aplicación genérica.

/**
 * La página con la franja de avisos arriba si el contenido los trae (solo la vista previa los trae). La dibujan la página del sitio
 * (lo publicado y el borrador de la pestaña) y la vista al costado del editor: no pueden diferir. La cabecera genérica va en el flujo
 * y no es fija: la franja no necesita bajarse para no quedar tapada.
 */
export function PaginaConAvisos({ sitio }: { sitio: ContenidoDeSitio }) {
  return (
    <>
      {tieneAvisos(sitio) ? <AvisosDeVistaPrevia avisos={sitio.avisos ?? []} advertencias={sitio.advertencias ?? []} /> : null}
      <PaginaDelSitio sitio={sitio} />
    </>
  );
}
