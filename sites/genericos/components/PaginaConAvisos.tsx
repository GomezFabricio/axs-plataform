import type { ContenidoDeSitio } from "@axs/cms-client";
import { AvisosDeVistaPrevia } from "@axs/secciones/basicos";
import { PaginaGenerica } from "./PaginaGenerica";

/** Hay algo que mostrar arriba: avisos de lo que impediría publicar o advertencias que no lo impiden. */
function tieneAvisos(sitio: ContenidoDeSitio): boolean {
  return (sitio.avisos?.length ?? 0) > 0 || (sitio.advertencias?.length ?? 0) > 0;
}

// Copiado de `sites/influencers/sabrina/components/PaginaConAvisos.tsx` (DP16, D50), sin el `paddingTop`.

/**
 * La página con la franja de avisos arriba si el contenido los trae (solo la vista previa los trae). La dibuja la página del
 * sitio, en lo publicado y en el borrador de la pestaña (y, con la tarea 9b, la vista al costado del editor): no pueden diferir.
 * La cabecera genérica va en el flujo y no es fija: la franja no necesita bajarse para no quedar tapada, como en Sabrina.
 */
export function PaginaConAvisos({ sitio }: { sitio: ContenidoDeSitio }) {
  return (
    <>
      {tieneAvisos(sitio) ? <AvisosDeVistaPrevia avisos={sitio.avisos ?? []} advertencias={sitio.advertencias ?? []} /> : null}
      <PaginaGenerica sitio={sitio} />
    </>
  );
}
