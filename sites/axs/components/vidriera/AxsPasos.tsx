import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeComoTrabajo } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { AIRE_DE_SECCION, CONTENEDOR, DEBAJO_DE_LA_INTRO, ENTRADA, GRILLA, REVELAR, TITULO_DE_SECCION } from "./clases";

/**
 * Cómo se arma, variante `pasos` (D96, la maqueta aprobada): el título como el de toda sección y los pasos en una lista ordenada de tres
 * columnas iguales (4 de las 12 de la grilla), separadas por filetes finos en el hueco (ninguno delante del primero de cada fila) y con uno
 * arriba de todo. Sin los numeritos del
 * catálogo (anti-IA, sección 4): el orden lo dice la lista. El número y el copete del CMS no se dibujan; el componente del catálogo no
 * cambia. Hasta 760 px, uno debajo del otro, cada uno con su filete arriba.
 */
export function AxsPasos({ seccion }: PropiedadesDeSeccion<SeccionDeComoTrabajo>) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <h2 id={`${ancla}-titulo`} className={TITULO_DE_SECCION}>
          {seccion.titulo}
        </h2>
        <ol className={`${DEBAJO_DE_LA_INTRO} ${GRILLA} m-0 list-none border-t border-[var(--borde)] p-0 max-[760px]:gap-y-0 max-[760px]:border-t-0`}>
          {seccion.pasos.map((paso, indice) => (
            <li
              key={indice}
              className="relative col-span-4 pt-7 before:absolute before:inset-y-0 before:left-[calc(var(--hueco)/-2)] before:border-l before:border-[var(--borde)] nth-[3n+1]:before:hidden max-[760px]:col-span-full max-[760px]:border-t max-[760px]:border-[var(--borde)] max-[760px]:py-6 max-[760px]:before:hidden"
            >
              <Reveal className={REVELAR} {...ENTRADA}>
                <h3 className="m-0 font-[family-name:var(--fuente-titulos)] text-[1.375rem] leading-[1.2] font-[650] tracking-[-0.015em] text-balance text-[var(--texto)]">
                  {paso.titulo}
                </h3>
                <p className="mt-2.5 mb-0 max-w-[38ch] text-pretty text-[var(--texto-secundario)]">{paso.descripcion}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
