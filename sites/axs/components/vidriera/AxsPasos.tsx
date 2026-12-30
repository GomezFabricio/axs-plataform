import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeComoTrabajo } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { AIRE_DE_SECCION, COLUMNAS_DE_LA_GRILLA, CONTENEDOR, DEBAJO_DE_LA_INTRO, ENTRADA, GRILLA, REVELAR, TITULO_DE_SECCION } from "./clases";

/** Hasta cuántos pasos van en columnas, en una sola fila. Con más, cada paso es una fila. */
const MAXIMO_EN_COLUMNAS = 4;

/** El ancho de cada paso cuando van en columnas: las 12 de la grilla repartidas parejas (escritas enteras, para Tailwind). */
const ANCHO_POR_CANTIDAD: Record<number, string> = { 1: "col-span-full", 2: "col-span-6", 3: "col-span-4", 4: "col-span-3" };

/** El número de un paso: chico, en el texto tenue, al tamaño del texto (D103); no el numerito grande en el acento del catálogo. */
const NUMERO = "block text-[0.9375rem] leading-none font-semibold text-[var(--texto-tenue)] tabular-nums";

const TITULO_DEL_PASO = "m-0 font-[family-name:var(--fuente-titulos)] text-[1.375rem] leading-[1.2] font-[650] tracking-[-0.015em] text-balance text-[var(--texto)]";

const DESCRIPCION_DEL_PASO = "m-0 max-w-[38ch] text-pretty text-[var(--texto-secundario)]";

/**
 * Cómo se arma, variante `pasos` (D96, D103, la maqueta aprobada): el copete en una línea discreta (sin mayúsculas espaciadas), el título
 * como el de toda sección y los pasos en una lista ordenada, cada uno con su número del CMS chico arriba de su título: los pasos son una
 * secuencia de verdad y el número la dice.
 *
 * La disposición sigue a la cantidad, así ninguna fila queda a medias (D103): de 1 a 4 pasos, columnas parejas en una sola fila (las 12
 * de la grilla repartidas), con un filete arriba de todo y otro fino en el hueco entre columnas; con 5 o más, cada paso es una fila completa
 * con su filete, el título a la izquierda y la descripción en la columna angosta. Hasta 760 px, uno debajo del otro, cada uno con su filete.
 * El componente del catálogo no cambia.
 */
export function AxsPasos({ seccion }: PropiedadesDeSeccion<SeccionDeComoTrabajo>) {
  const ancla = anclaDe(seccion.tipo);
  const enColumnas = seccion.pasos.length <= MAXIMO_EN_COLUMNAS;
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <p className="m-0 mb-3 text-[0.9375rem] font-medium text-[var(--texto-secundario)]">{seccion.copete}</p>
        <h2 id={`${ancla}-titulo`} className={TITULO_DE_SECCION}>
          {seccion.titulo}
        </h2>
        <ol
          data-disposicion={enColumnas ? "columnas" : "filas"}
          className={`${DEBAJO_DE_LA_INTRO} m-0 list-none p-0 ${
            // Las filas se tocan por sus filetes: sin el hueco entre filas de `GRILLA`, que un `gap-y-0` sumado no le gana (D108).
            enColumnas ? `${GRILLA} max-[760px]:gap-y-0 border-t border-[var(--borde)] max-[760px]:border-t-0` : `${COLUMNAS_DE_LA_GRILLA} border-b border-[var(--borde)]`
          }`}
        >
          {seccion.pasos.map((paso, indice) =>
            enColumnas ? (
              <li
                key={indice}
                className={`${ANCHO_POR_CANTIDAD[seccion.pasos.length]} relative pt-7 before:absolute before:inset-y-0 before:left-[calc(var(--hueco)/-2)] before:border-l before:border-[var(--borde)] first:before:hidden max-[760px]:col-span-full max-[760px]:border-t max-[760px]:border-[var(--borde)] max-[760px]:py-6 max-[760px]:before:hidden`}
              >
                <Reveal className={REVELAR} {...ENTRADA}>
                  <span aria-hidden="true" data-numero="" className={NUMERO}>
                    {paso.numero}
                  </span>
                  <h3 className={`${TITULO_DEL_PASO} mt-3`}>{paso.titulo}</h3>
                  <p className={`${DESCRIPCION_DEL_PASO} mt-2.5`}>{paso.descripcion}</p>
                </Reveal>
              </li>
            ) : (
              <li key={indice} className="col-span-full grid grid-cols-subgrid border-t border-[var(--borde)] py-6">
                {/* Una sola entrada para el título y la descripción, que siguen en sus columnas por la subgrilla (D114). */}
                <Reveal className={`${REVELAR} col-span-full grid grid-cols-subgrid`} {...ENTRADA}>
                  <div className="col-span-7 max-[1080px]:col-span-full">
                    <span aria-hidden="true" data-numero="" className={NUMERO}>
                      {paso.numero}
                    </span>
                    <h3 className={`${TITULO_DEL_PASO} mt-3`}>{paso.titulo}</h3>
                  </div>
                  <p className={`${DESCRIPCION_DEL_PASO} col-start-9 col-span-4 self-end max-[1080px]:col-span-full max-[1080px]:col-start-1 max-[1080px]:mt-2.5`}>
                    {paso.descripcion}
                  </p>
                </Reveal>
              </li>
            ),
          )}
        </ol>
      </div>
    </section>
  );
}
