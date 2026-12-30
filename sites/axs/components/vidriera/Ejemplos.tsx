import type { Ejemplo } from "@axs/cms-client";
import { EnlaceConFlecha } from "./EnlaceConFlecha";
import { FotoDeLaVidriera } from "./FotoDeLaVidriera";

/**
 * Los ejemplos de lo que hace Axs (sección 14 del diseño, D10): una lista de capturas, cada una con su leyenda debajo, nunca encima (sin
 * pastillas sobre fotos). La leyenda dice el nombre del sitio y, si es inventado, su aclaración; la aclaración de un ejemplo real no se
 * dibuja aunque venga. El enlace al sitio de muestra va debajo, solo si está: un ejemplo sin enlace no deja uno vacío.
 *
 * La foto la dibuja `FotoDeLaVidriera`: la silueta sin foto (la vista previa) y nada si la foto es de otro cliente (llega con la
 * dirección vacía), con la leyenda igual. Las capturas van en una grilla que pone tantas como entran (de 260 px o más), así uno, dos o tres
 * ejemplos se ven bien sin otra regla.
 */
export function Ejemplos({ ejemplos, tamano = "(max-width: 640px) 100vw, (max-width: 1080px) 46vw, 25vw" }: { ejemplos: readonly Ejemplo[]; tamano?: string }) {
  return (
    <ul data-ejemplos="" className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-x-6 gap-y-10 p-0">
      {ejemplos.map((ejemplo, indice) => (
        <li key={indice} className="m-0">
          <figure className="m-0">
            <FotoDeLaVidriera medio={ejemplo.imagen} sizes={tamano} forma="paisaje" redondeo="rounded-[var(--radio-sm)]" />
            <figcaption className="mt-3 text-[0.9375rem] leading-[1.45] text-pretty text-[var(--texto-tenue)]">
              <span className="block font-semibold text-[var(--texto)]">{ejemplo.nombre}</span>
              {ejemplo.inventado && ejemplo.aclaracion ? <span className="mt-0.5 block">{ejemplo.aclaracion}</span> : null}
            </figcaption>
          </figure>
          {ejemplo.enlace === null ? null : (
            <div className="mt-1">
              <EnlaceConFlecha texto={ejemplo.enlace.texto} href={ejemplo.enlace.url} prefetch={false} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
