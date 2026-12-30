import type { Ejemplo } from "@axs/cms-client";
import { EnlaceConFlecha } from "./EnlaceConFlecha";
import { FotoDeLaVidriera } from "./FotoDeLaVidriera";

/**
 * Los ejemplos de lo que hace Axs (sección 14 del diseño, D10): una lista de capturas, cada una con su leyenda debajo, nunca encima (sin
 * pastillas sobre fotos). La leyenda dice el nombre del sitio y, si es inventado, su aclaración; la aclaración de un ejemplo real no se
 * dibuja aunque venga. El enlace al sitio de muestra va debajo, solo si está: un ejemplo sin enlace no deja uno vacío.
 *
 * La foto la dibuja `FotoDeLaVidriera`: la silueta sin foto (la vista previa) y nada si la foto es de otro cliente (llega con la
 * dirección vacía), con la leyenda igual. Las capturas van en una grilla de pistas de 220 px o más con `auto-fit`, que junta las que sobran:
 * un ejemplo solo ocupa la columna entera (el contenido de partida trae uno por rubro) y dos o tres se la reparten, como los ejemplos del a
 * medida de la maqueta, con la leyenda siempre debajo.
 *
 * Cada captura pide lo que ocupa según cuántos se reparten la columna (`tamanoDeCadaEjemplo`, D114): la lista va en la columna ancha de
 * la página del rubro (7 de 12, unos 56vw) y en esa columna entran hasta tres pistas de 220 px.
 */
export function Ejemplos({
  ejemplos,
  aclaracionAlLado = () => false,
}: {
  ejemplos: readonly Ejemplo[];
  /** Los ejemplos cuya aclaración ya está dicha en otro lugar de la página (la página del rubro, D101): esos no la repiten. */
  aclaracionAlLado?: (ejemplo: Ejemplo) => boolean;
}) {
  const tamano = tamanoDeCadaEjemplo(ejemplos.length);
  return (
    <ul data-ejemplos="" className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-x-6 gap-y-10 p-0">
      {ejemplos.map((ejemplo, indice) => (
        <li key={indice} className="m-0">
          <figure className="m-0">
            <FotoDeLaVidriera medio={ejemplo.imagen} sizes={tamano} forma="paisaje" redondeo="rounded-[var(--radio-sm)]" />
            <figcaption className="mt-3 text-[0.9375rem] leading-[1.45] text-pretty text-[var(--texto-tenue)]">
              <span className="block font-semibold text-[var(--texto)]">{ejemplo.nombre}</span>
              {ejemplo.inventado && ejemplo.aclaracion && !aclaracionAlLado(ejemplo) ? <span className="mt-0.5 block">{ejemplo.aclaracion}</span> : null}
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

/** Cuántos ejemplos entran en una fila de la columna: tres pistas de 220 px con sus huecos, tanto en la columna ancha como hasta 1080 px. */
const POR_FILA = 3;

/**
 * El `sizes` de cada captura de la lista: hasta 760 px van una debajo de la otra (la columna no deja dos pistas de 220 px); hasta 1080 px la
 * columna es el ancho entero y se la reparten los de una fila; después, la columna ancha (56vw) repartida igual.
 */
export function tamanoDeCadaEjemplo(cantidad: number): string {
  const enLaFila = Math.min(Math.max(cantidad, 1), POR_FILA);
  return `(max-width: 760px) 100vw, (max-width: 1080px) ${Math.ceil(100 / enLaFila)}vw, ${Math.ceil(56 / enLaFila)}vw`;
}
