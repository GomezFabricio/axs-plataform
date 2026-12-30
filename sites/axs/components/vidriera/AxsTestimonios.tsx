import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeTestimonios, Testimonio } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { AIRE_DE_SECCION, COLUMNA_ANCHA, COLUMNA_ANGOSTA, CONTENEDOR, DEBAJO_DE_LA_INTRO, ENTRADA, GRILLA, REVELAR, TITULO_DE_SECCION } from "./clases";

/** Hasta cuántos testimonios sin destacado van en columnas, en una sola fila. Con más, cada uno es una fila. */
const MAXIMO_EN_COLUMNAS = 3;

/** El ancho de cada testimonio en columnas: las 12 de la grilla repartidas parejas (escritas enteras, para Tailwind). */
const ANCHO_POR_CANTIDAD: Record<number, string> = { 1: "col-span-full", 2: "col-span-6", 3: "col-span-4" };

const PIE = "mt-4 text-[0.9375rem] text-[var(--texto-secundario)]";

/**
 * Los testimonios de la vidriera, variante `destacadoYLista` (D106): el título como el de toda sección y, sobre la grilla, el destacado
 * grande en la columna ancha y los otros en la columna angosta, uno debajo del otro con un filete; sin tarjetas, degradés ni sombras. Si
 * hay más de un destacado, el primero va grande y los demás con los otros: ninguno se pierde. Sin destacado, se reparten en columnas
 * parejas (hasta 3) o, con más, en filas completas, así ninguna fila queda a medias. El componente del catálogo no cambia.
 */
export function AxsTestimonios({ seccion }: PropiedadesDeSeccion<SeccionDeTestimonios>) {
  const ancla = anclaDe(seccion.tipo);
  const indiceDelDestacado = seccion.testimonios.findIndex((testimonio) => testimonio.destacado);
  const destacado = indiceDelDestacado === -1 ? null : seccion.testimonios[indiceDelDestacado]!;
  const otros = seccion.testimonios.filter((_, indice) => indice !== indiceDelDestacado);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <h2 id={`${ancla}-titulo`} className={TITULO_DE_SECCION}>
          {seccion.titulo}
        </h2>
        {seccion.testimonios.length === 0 ? null : destacado === null ? (
          <SinDestacado testimonios={otros} />
        ) : (
          <Reveal className={`${REVELAR} ${DEBAJO_DE_LA_INTRO} ${GRILLA} items-start`} {...ENTRADA}>
            <div className={`${COLUMNA_ANCHA} border-t border-[var(--borde)] pt-7`}>
              <blockquote className="m-0">
                <p className="m-0 max-w-[30ch] font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.2] font-semibold tracking-[-0.02em] text-balance text-[var(--texto)]">
                  {destacado.cita}
                </p>
                <Pie testimonio={destacado} />
              </blockquote>
            </div>
            {otros.length === 0 ? null : (
              <div className={`${COLUMNA_ANGOSTA} grid gap-0`}>
                {otros.map((testimonio, indice) => (
                  <blockquote key={indice} className="m-0 border-t border-[var(--borde)] py-7">
                    <Cita testimonio={testimonio} />
                  </blockquote>
                ))}
              </div>
            )}
          </Reveal>
        )}
      </div>
    </section>
  );
}

function SinDestacado({ testimonios }: { testimonios: readonly Testimonio[] }) {
  const enColumnas = testimonios.length <= MAXIMO_EN_COLUMNAS;
  return (
    <Reveal className={`${REVELAR} ${DEBAJO_DE_LA_INTRO} ${GRILLA} items-start`} {...ENTRADA}>
      {testimonios.map((testimonio, indice) => (
        <div
          key={indice}
          className={`${enColumnas ? ANCHO_POR_CANTIDAD[testimonios.length] : "col-span-full"} border-t border-[var(--borde)] pt-7 max-[760px]:col-span-full`}
        >
          <blockquote className="m-0">
            <Cita testimonio={testimonio} />
          </blockquote>
        </div>
      ))}
    </Reveal>
  );
}

function Cita({ testimonio }: { testimonio: Testimonio }) {
  return (
    <>
      <p className="m-0 max-w-[60ch] text-[1.0625rem] leading-relaxed text-pretty text-[var(--texto)]">{testimonio.cita}</p>
      <Pie testimonio={testimonio} />
    </>
  );
}

function Pie({ testimonio }: { testimonio: Testimonio }) {
  return (
    <footer className={PIE}>
      <b className="font-semibold text-[var(--texto)]">{testimonio.nombre}</b>, {testimonio.rol}
    </footer>
  );
}
