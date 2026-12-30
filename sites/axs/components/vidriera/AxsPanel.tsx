import { anclaDe } from "@axs/cms-client/claves";
import type { CapturaDelPanel, SeccionDeAxsPanel } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { AIRE_DE_SECCION, COLUMNA_ANGOSTA, CONTENEDOR, DEBAJO_DE_LA_INTRO, ENTRADA, GRILLA, INTRO_DE_SECCION, REVELAR, TITULO_DE_SECCION } from "./clases";
import { FotoDeLaVidriera } from "./FotoDeLaVidriera";

/**
 * El panel, variante `celulares` (sección 8.3, D47, D63): lo que la clienta hace sola, con capturas del panel. La primera va grande, a 7
 * columnas; las otras, más chicas y corridas hacia abajo en su propia columna, para no caer en las tarjetas iguales en fila (anti-IA,
 * sección 4). Cada captura lleva debajo lo que muestra. Las capturas pueden ser recortes de la computadora: la clave de la variante no
 * cambia (D63).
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
        {grande === undefined ? null : (
          <div className={`${DEBAJO_DE_LA_INTRO} ${GRILLA} items-start`}>
            <Reveal as="figure" className={`${REVELAR} col-span-8 m-0 max-[1080px]:col-span-full`} {...ENTRADA}>
              <Captura captura={grande} sizes="(max-width: 1080px) 100vw, 60vw" grande />
            </Reveal>
            {chicas.length === 0 ? null : (
              <div className={`${COLUMNA_ANGOSTA} mt-[72px] grid gap-10 max-[1080px]:mt-0 max-[1080px]:grid-cols-2 max-[760px]:grid-cols-1`}>
                {chicas.map((captura, indice) => (
                  <Reveal key={indice} as="figure" className={`${REVELAR} m-0`} {...ENTRADA}>
                    <Captura captura={captura} sizes="(max-width: 760px) 100vw, (max-width: 1080px) 50vw, 34vw" />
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

function Captura({ captura, sizes, grande = false }: { captura: CapturaDelPanel; sizes: string; grande?: boolean }) {
  return (
    <>
      <FotoDeLaVidriera medio={captura.imagen} sizes={sizes} forma="paisaje" redondeo={grande ? "rounded-[var(--radio-lg)]" : "rounded-[var(--radio-sm)]"} />
      <figcaption className="mt-4">
        <b className="block text-lg font-[650] tracking-[-0.01em] text-[var(--texto)]">{captura.titulo}</b>
        <span className="mt-1 block max-w-[44ch] text-[var(--texto-secundario)]">{captura.texto}</span>
      </figcaption>
    </>
  );
}
