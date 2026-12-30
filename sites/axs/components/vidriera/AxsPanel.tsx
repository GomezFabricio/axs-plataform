import type { CSSProperties } from "react";
import { anclaDe } from "@axs/cms-client/claves";
import type { CapturaDelPanel, SeccionDeAxsPanel } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { AIRE_DE_SECCION, COLUMNA_ANGOSTA, CONTENEDOR, DEBAJO_DE_LA_INTRO, ENTRADA, GRILLA, INTRO_DE_SECCION, REVELAR, TITULO_DE_SECCION } from "./clases";
import { FotoDeLaVidriera } from "./FotoDeLaVidriera";

/** Lo que pide la grande cuando ella sola da su alto: su proporción, y en el celular su mitad izquierda, alta, para que se lea. */
const GRANDE_CON_SU_PROPORCION = "aspect-(--proporcion) max-[760px]:aspect-[2/3]";

/** La leyenda de una captura: lo que muestra. */
const LEYENDA = "mt-4";

/**
 * El panel, variante `celulares` (sección 8.3, D47, D63, D97, D104): lo que la clienta hace sola, con capturas del panel. La primera va
 * grande y las otras más chicas, para no caer en las tarjetas iguales en fila (anti-IA, sección 4). Cada captura lleva debajo lo que
 * muestra. Las capturas pueden ser recortes de la computadora: la clave de la variante no cambia (D63).
 *
 * La disposición sigue a la cantidad de chicas, así toda combinación que el panel deja se ve pareja (D104):
 * - ninguna: la grande sola, con su proporción, a 8 columnas;
 * - una: la grande con su proporción y la chica en la columna angosta, llenando el mismo alto;
 * - dos: las dos chicas en la columna angosta, en 16:9, dan el alto de la fila y la grande lo llena recortada desde arriba a la izquierda
 *   (pierde menos del 10 % de su ancho); las dos columnas empiezan y terminan a la misma altura;
 * - tres o más: la grande con su proporción y su leyenda al costado, en la columna angosta, y debajo las chicas en una fila de columnas
 *   parejas, todas en 16:10. Una columna angosta con tres chicas la obligaría a mostrar menos de la mitad.
 * Hasta 1080 px van una debajo de la otra, cada una con su proporción, y en el celular la grande se recorta a su mitad izquierda, alta.
 */
export function AxsPanel({ seccion }: PropiedadesDeSeccion<SeccionDeAxsPanel>) {
  const ancla = anclaDe(seccion.tipo);
  const [grande, ...chicas] = seccion.capturas;
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <h2 id={`${ancla}-titulo`} className={TITULO_DE_SECCION}>
          {seccion.titulo}
        </h2>
        <p className={INTRO_DE_SECCION}>{seccion.texto}</p>
        {grande === undefined ? null : chicas.length >= 3 ? (
          <GrandeArribaYChicasEnFila grande={grande} chicas={chicas} />
        ) : (
          <GrandeYChicasAlCostado grande={grande} chicas={chicas} />
        )}
      </div>
    </section>
  );
}

const TAMANO_DE_LA_GRANDE = "(max-width: 760px) 240vw, (max-width: 1080px) 100vw, 62vw";

/** De ninguna a dos chicas: la grande a 8 columnas y las chicas en la columna angosta, las dos columnas a la misma altura. */
function GrandeYChicasAlCostado({ grande, chicas }: { grande: CapturaDelPanel; chicas: readonly CapturaDelPanel[] }) {
  // Con dos chicas, ellas dan el alto de la fila; con una o ninguna, la grande.
  const lasChicasDanElAlto = chicas.length === 2;
  return (
    <div className={`${DEBAJO_DE_LA_INTRO} ${GRILLA} items-stretch`}>
      <Reveal as="figure" className={`${REVELAR} col-span-8 m-0 flex flex-col max-[1080px]:col-span-full`} {...ENTRADA}>
        <Foto
          captura={grande}
          sizes={TAMANO_DE_LA_GRANDE}
          marco={lasChicasDanElAlto ? "min-h-0 flex-1 max-[1080px]:flex-none max-[1080px]:aspect-(--proporcion) max-[760px]:aspect-[2/3]" : GRANDE_CON_SU_PROPORCION}
          grande
        />
        <Leyenda captura={grande} clases={LEYENDA} />
      </Reveal>
      {chicas.length === 0 ? null : (
        <div className={`${COLUMNA_ANGOSTA} grid gap-10 max-[1080px]:grid-cols-2 max-[760px]:grid-cols-1`}>
          {chicas.map((captura, indice) => (
            <Reveal key={indice} as="figure" className={`${REVELAR} m-0 flex flex-col`} {...ENTRADA}>
              <Foto
                captura={captura}
                sizes="(max-width: 760px) 100vw, (max-width: 1080px) 50vw, 30vw"
                marco={lasChicasDanElAlto ? "aspect-[16/9]" : "min-h-0 flex-1 max-[1080px]:flex-none max-[1080px]:aspect-[16/9]"}
                foco="object-left"
              />
              <Leyenda captura={captura} clases={LEYENDA} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}

/** Tres chicas o más: la grande con su proporción y su leyenda al costado, y las chicas en una fila de columnas parejas debajo. */
function GrandeArribaYChicasEnFila({ grande, chicas }: { grande: CapturaDelPanel; chicas: readonly CapturaDelPanel[] }) {
  return (
    <div className={`${DEBAJO_DE_LA_INTRO} ${GRILLA}`}>
      <Reveal as="figure" className={`${REVELAR} col-span-full m-0 grid grid-cols-subgrid gap-y-4`} {...ENTRADA}>
        <Foto captura={grande} sizes={TAMANO_DE_LA_GRANDE} marco={`col-span-8 max-[1080px]:col-span-full ${GRANDE_CON_SU_PROPORCION}`} grande />
        <Leyenda captura={grande} clases="col-start-9 col-span-4 self-end max-[1080px]:col-span-full max-[1080px]:col-start-1" />
      </Reveal>
      <div
        className="col-span-full grid grid-cols-[repeat(var(--columnas),minmax(0,1fr))] gap-x-[var(--hueco)] gap-y-10 max-[760px]:grid-cols-1"
        style={{ "--columnas": chicas.length } as CSSProperties}
      >
        {chicas.map((captura, indice) => (
          <Reveal key={indice} as="figure" className={`${REVELAR} m-0`} {...ENTRADA}>
            <Foto captura={captura} sizes={`(max-width: 760px) 100vw, ${Math.ceil(100 / chicas.length)}vw`} marco="aspect-[16/10]" foco="object-left-top" />
            <Leyenda captura={captura} clases={LEYENDA} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}

function Foto({
  captura,
  sizes,
  marco,
  foco = "object-left-top",
  grande = false,
}: {
  captura: CapturaDelPanel;
  sizes: string;
  marco: string;
  foco?: string;
  grande?: boolean;
}) {
  return (
    <FotoDeLaVidriera
      medio={captura.imagen}
      sizes={sizes}
      forma="paisaje"
      redondeo={grande ? "rounded-[var(--radio-lg)]" : "rounded-[var(--radio-sm)]"}
      recorte={{ marco, foco }}
    />
  );
}

function Leyenda({ captura, clases }: { captura: CapturaDelPanel; clases: string }) {
  return (
    <figcaption className={clases}>
      <b className="block text-lg font-[650] tracking-[-0.01em] text-[var(--texto)]">{captura.titulo}</b>
      <span className="mt-1 block max-w-[44ch] text-[var(--texto-secundario)]">{captura.texto}</span>
    </figcaption>
  );
}
