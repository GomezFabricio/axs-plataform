import { anclaDe } from "@axs/cms-client/claves";
import type { CapturaDelPanel, SeccionDeAxsPanel } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { AIRE_DE_SECCION, COLUMNA_ANGOSTA, CONTENEDOR, DEBAJO_DE_LA_INTRO, ENTRADA, GRILLA, INTRO_DE_SECCION, REVELAR, TITULO_DE_SECCION } from "./clases";
import { FotoDeLaVidriera } from "./FotoDeLaVidriera";

/**
 * El panel, variante `celulares` (sección 8.3, D47, D63, D97): lo que la clienta hace sola, con capturas del panel. La primera va grande,
 * a 8 columnas de la grilla; las otras, más chicas, en la columna angosta de la derecha, para no caer en las tarjetas iguales en fila
 * (anti-IA, sección 4). Cada captura lleva debajo lo que muestra. Las capturas pueden ser recortes de la computadora: la clave de la
 * variante no cambia (D63).
 *
 * Las dos columnas empiezan y terminan a la misma altura (D97): las chicas, todas con la misma proporción y sin correrse hacia abajo, dan
 * el alto de la fila, y la grande lo llena recortada desde arriba a la izquierda. Con una sola chica es al revés: la grande guarda su
 * proporción y la chica llena el alto. Hasta 1080 px van una debajo de la otra, cada una con su proporción, y en el celular la grande se
 * recorta a su mitad izquierda, alta, porque entera sus textos no se leen.
 */
export function AxsPanel({ seccion }: PropiedadesDeSeccion<SeccionDeAxsPanel>) {
  const ancla = anclaDe(seccion.tipo);
  const [grande, ...chicas] = seccion.capturas;
  // Con dos chicas o más, ellas dan el alto de la fila; con una, la grande.
  const lasChicasDanElAlto = chicas.length > 1;
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <h2 id={`${ancla}-titulo`} className={TITULO_DE_SECCION}>
          {seccion.titulo}
        </h2>
        <p className={INTRO_DE_SECCION}>{seccion.texto}</p>
        {grande === undefined ? null : (
          <div className={`${DEBAJO_DE_LA_INTRO} ${GRILLA} items-stretch`}>
            <Reveal as="figure" className={`${REVELAR} col-span-8 m-0 flex flex-col max-[1080px]:col-span-full`} {...ENTRADA}>
              <Captura
                captura={grande}
                sizes="(max-width: 760px) 240vw, (max-width: 1080px) 100vw, 62vw"
                marco={`${lasChicasDanElAlto ? "min-h-0 flex-1 max-[1080px]:flex-none" : "aspect-(--proporcion)"} max-[1080px]:aspect-(--proporcion) max-[760px]:aspect-[2/3]`}
                grande
              />
            </Reveal>
            {chicas.length === 0 ? null : (
              <div className={`${COLUMNA_ANGOSTA} grid gap-10 max-[1080px]:grid-cols-2 max-[760px]:grid-cols-1`}>
                {chicas.map((captura, indice) => (
                  <Reveal key={indice} as="figure" className={`${REVELAR} m-0 flex flex-col`} {...ENTRADA}>
                    <Captura
                      captura={captura}
                      sizes="(max-width: 760px) 100vw, (max-width: 1080px) 50vw, 30vw"
                      marco={lasChicasDanElAlto ? "aspect-[4/3]" : "min-h-0 flex-1 max-[1080px]:flex-none max-[1080px]:aspect-[4/3]"}
                    />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function Captura({ captura, sizes, marco, grande = false }: { captura: CapturaDelPanel; sizes: string; marco: string; grande?: boolean }) {
  return (
    <>
      <FotoDeLaVidriera
        medio={captura.imagen}
        sizes={sizes}
        forma="paisaje"
        redondeo={grande ? "rounded-[var(--radio-lg)]" : "rounded-[var(--radio-sm)]"}
        recorte={{ marco, foco: "object-left-top" }}
      />
      <figcaption className="mt-4">
        <b className="block text-lg font-[650] tracking-[-0.01em] text-[var(--texto)]">{captura.titulo}</b>
        <span className="mt-1 block max-w-[44ch] text-[var(--texto-secundario)]">{captura.texto}</span>
      </figcaption>
    </>
  );
}
