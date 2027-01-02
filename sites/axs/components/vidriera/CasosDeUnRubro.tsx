import type { RubroDeAxs } from "@axs/cms-client";
import { Reveal } from "@axs/secciones/basicos";
import { rutaDelRubro } from "@/lib/rubros";
import { AIRE_DE_SECCION, COLUMNA_ANCHA_A_LA_DERECHA, COLUMNA_ANGOSTA_A_LA_IZQUIERDA, COLUMNAS_DE_LA_GRILLA, CONTENEDOR, ENTRADA, REVELAR } from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";

/**
 * Los casos de un rubro (molde de comercios, 5.7): los rubros que el panel marcó «Es un caso de» este, debajo de sus ejemplos. Cada caso es
 * una fila de la grilla, igual a las demás: su nombre en la columna angosta de la izquierda y, en la ancha de la derecha, su frase y el
 * enlace a su propia página (`rutaDelRubro`, el `textoDelEnlace` del CMS). No se dibuja entero acá: conserva su página. Sin textos nuevos:
 * todo viene del rubro. Una fila por caso, con la misma estructura y los mismos filetes, así ninguna queda a medias ni con cajas de otro tamaño
 * (D120).
 */
export function CasosDeUnRubro({ casos }: { casos: readonly RubroDeAxs[] }) {
  return (
    <section data-casos="" data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <Reveal className={REVELAR} {...ENTRADA}>
          <ul className="m-0 list-none border-b border-[var(--borde)] p-0">
            {casos.map((caso) => (
              <li key={caso.rubro} data-caso="" className={`${COLUMNAS_DE_LA_GRILLA} items-baseline border-t border-[var(--borde)] py-[clamp(28px,3.4vw,44px)]`}>
                <h2
                  className={`${COLUMNA_ANGOSTA_A_LA_IZQUIERDA} m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,2.2vw,2rem)] leading-[1.15] font-bold tracking-[-0.02em] text-balance text-[var(--texto)] max-[1080px]:mb-3`}
                >
                  {caso.nombre}
                </h2>
                <div className={COLUMNA_ANCHA_A_LA_DERECHA}>
                  <p className="m-0 max-w-[54ch] text-[1.1875rem] leading-relaxed text-pretty text-[var(--texto-secundario)]">{caso.frase}</p>
                  <div className="mt-3">
                    <EnlaceConFlecha texto={caso.textoDelEnlace} href={rutaDelRubro(caso.rubro)} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
