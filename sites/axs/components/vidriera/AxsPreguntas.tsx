import type { ReactNode } from "react";
import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeFaq } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { AIRE_DE_SECCION, COLUMNA_ANCHA, COLUMNAS_DE_LA_GRILLA, CONTENEDOR, DEBAJO_DE_LA_INTRO, TITULO_DE_SECCION } from "./clases";

/**
 * Las preguntas frecuentes de la vidriera (D96, la maqueta aprobada): el título como el de toda sección y la lista sobre la grilla de 12,
 * de la columna 1 a la 8 (`COLUMNA_ANCHA`), con un filete arriba y uno debajo de cada pregunta. La maqueta la cortaba a 860 px, que no cae
 * sobre ninguna línea de la grilla: la ancha (872 px a 1440) es lo más cerca y termina donde termina todo lo ancho de la página (D121). Las dos variantes del molde
 * se ven igual de cerradas; cambia cómo se leen las respuestas. Componentes del servidor: nada espera al JavaScript. Los del catálogo
 * (con su columna centrada y sus títulos en peso 500) no cambian.
 */
function Preguntas({ seccion, children }: { seccion: SeccionDeFaq; children: ReactNode }) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <h2 id={`${ancla}-titulo`} className={TITULO_DE_SECCION}>
          {seccion.titulo}
        </h2>
        <div className={`${COLUMNAS_DE_LA_GRILLA} ${DEBAJO_DE_LA_INTRO}`}>
          <div className={`${COLUMNA_ANCHA} border-t border-[var(--borde)]`}>{children}</div>
        </div>
      </div>
    </section>
  );
}

const RESPUESTA = "m-0 max-w-[60ch] text-pretty text-[var(--texto-secundario)]";

/**
 * `acordeon`: cada pregunta es un `<details>` nativo, que se abre con el mouse, el teclado y sin JavaScript, y deja la respuesta en el HTML
 * (la encuentra la búsqueda del navegador). La marca es el «+» de la maqueta, al final de la fila contra el borde derecho de la lista, y al
 * abrirse gira hasta quedar en «×» (solo `transform`, y quieta con menos movimiento; D114). Sin animar el alto: la regla de la casa es
 * animar solo `transform` y `opacity`.
 */
export function AxsPreguntas({ seccion }: PropiedadesDeSeccion<SeccionDeFaq>) {
  return (
    <Preguntas seccion={seccion}>
      {seccion.items.map((item, indice) => (
        <details key={indice} className="group border-b border-[var(--borde)]">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-3.5 text-lg leading-snug font-semibold tracking-[-0.01em] text-[var(--texto)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--acento-texto)] [&::-webkit-details-marker]:hidden">
            <span>{item.pregunta}</span>
            <i
              aria-hidden="true"
              className="ph-light ph-plus shrink-0 text-xl text-[var(--texto-tenue)] group-open:rotate-45 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out"
            />
          </summary>
          <p className={`${RESPUESTA} pr-11 pb-[22px]`}>{item.respuesta}</p>
        </details>
      ))}
    </Preguntas>
  );
}

/** `abierta`: todas las respuestas a la vista, para leerlas de una pasada; cada pregunta es un título (`h3`) con su respuesta debajo. */
export function AxsPreguntasAbiertas({ seccion }: PropiedadesDeSeccion<SeccionDeFaq>) {
  return (
    <Preguntas seccion={seccion}>
      {seccion.items.map((item, indice) => (
        <div key={indice} className="border-b border-[var(--borde)] py-5">
          <h3 className="m-0 text-lg leading-snug font-semibold tracking-[-0.01em] text-balance text-[var(--texto)]">{item.pregunta}</h3>
          <p className={`${RESPUESTA} mt-2`}>{item.respuesta}</p>
        </div>
      ))}
    </Preguntas>
  );
}
