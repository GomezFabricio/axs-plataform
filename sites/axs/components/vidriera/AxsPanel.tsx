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
 * - tres (el máximo que deja el esquema): dos filas del mismo alto sobre la grilla (D115). Arriba la grande con su proporción, de la 1 a la
 *   8, y la primera chica en la columna angosta; abajo las otras dos, de la 1 a la 4 y de la 5 a la 8. Las tres chicas miden lo mismo (4
 *   columnas por el alto de la fila) y el corte de la columna 9 es el mismo en las dos filas; la 9 a la 12 de abajo queda de aire. Una
 *   columna angosta con tres chicas obligaría a la grande a mostrar menos de la mitad, tres chicas iguales en una fila son las tres
 *   tarjetas iguales que prohíbe la regla anti-IA (sección 4), y dos a media página quedaban del doble de la de arriba (D114).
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
          <GrandeYTresChicas grande={grande} chicas={chicas} />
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

/** Dónde va cada una de las tres chicas: la primera al lado de la grande, las otras dos debajo de ella. Hasta 1080 px, una debajo de la otra. */
const LUGAR_DE_LA_CHICA = [
  "col-start-9 col-span-4 row-start-1",
  "col-start-1 col-span-4 row-start-2",
  "col-start-5 col-span-4 row-start-2",
] as const;

/**
 * Tres chicas: la grande y la primera arriba, las otras dos debajo, en dos filas de `1fr`. Sin un alto fijo, las dos filas toman el de la
 * más alta, la de la grande con su proporción, y cada chica llena su lugar recortada desde arriba a la izquierda: las tres del mismo tamaño.
 */
function GrandeYTresChicas({ grande, chicas }: { grande: CapturaDelPanel; chicas: readonly CapturaDelPanel[] }) {
  return (
    <div className={`${DEBAJO_DE_LA_INTRO} ${GRILLA} grid-rows-[1fr_1fr] max-[1080px]:grid-rows-none`}>
      <Reveal as="figure" className={`${REVELAR} col-span-8 row-start-1 m-0 flex flex-col max-[1080px]:col-span-full`} {...ENTRADA}>
        <Foto captura={grande} sizes={TAMANO_DE_LA_GRANDE} marco={GRANDE_CON_SU_PROPORCION} grande />
        <Leyenda captura={grande} clases={LEYENDA} />
      </Reveal>
      {chicas.slice(0, LUGAR_DE_LA_CHICA.length).map((captura, indice) => (
        <Reveal
          key={indice}
          as="figure"
          className={`${REVELAR} ${LUGAR_DE_LA_CHICA[indice]} m-0 flex flex-col max-[1080px]:col-span-full max-[1080px]:col-start-1 max-[1080px]:row-auto`}
          {...ENTRADA}
        >
          <Foto
            captura={captura}
            sizes="(max-width: 1080px) 100vw, 30vw"
            marco="min-h-0 flex-1 max-[1080px]:flex-none max-[1080px]:aspect-[16/10]"
            foco="object-left-top"
          />
          <Leyenda captura={captura} clases={LEYENDA} />
        </Reveal>
      ))}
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
