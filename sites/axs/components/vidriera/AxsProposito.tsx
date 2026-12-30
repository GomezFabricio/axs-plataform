import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeProposito } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { AIRE_DE_SECCION, COLUMNA_ANGOSTA, CONTENEDOR, ENTRADA, GRILLA, REVELAR } from "./clases";

/** Las oraciones de un texto: cada una con su signo final. Un punto sin espacio después (los miles de un monto) no corta. */
const ORACION = /(?:[^.!?]|[.!?](?=\S))+(?:[.!?]+|$)/g;

/**
 * El texto del propósito partido en dos, como los dos párrafos de la maqueta aprobada (D96): la frase, con la primera mitad de las
 * oraciones (la mitad de arriba si son impares), y la aclaración, con el resto. El CMS manda un solo texto: así no hace falta un campo nuevo
 * ni se esconde nada, y Axs elige dónde corta escribiendo las oraciones.
 */
export function partirElProposito(texto: string): { frase: string; aclaracion: string } {
  const oraciones = (texto.match(ORACION) ?? []).map((oracion) => oracion.trim()).filter((oracion) => oracion.length > 0);
  const corte = Math.ceil(oraciones.length / 2);
  return { frase: oraciones.slice(0, corte).join(" "), aclaracion: oraciones.slice(corte).join(" ") };
}

/**
 * El propósito de la vidriera, variante `frase` (D96, la maqueta aprobada): un filete fino y debajo dos columnas alineadas abajo, la
 * frase grande a la izquierda (8 de las 12 columnas) y la aclaración en texto secundario en la columna angosta de la derecha, la misma
 * línea que el texto de los rubros. Sin el ícono ni la franja de color del catálogo, que trae su propia columna centrada: el ícono del
 * CMS no se dibuja (es decorativo). El componente del catálogo no cambia: lo siguen usando los otros sitios.
 */
export function AxsProposito({ seccion }: PropiedadesDeSeccion<SeccionDeProposito>) {
  const { frase, aclaracion } = partirElProposito(seccion.texto);
  return (
    <section id={anclaDe(seccion.tipo)} data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <Reveal className={`${REVELAR} ${GRILLA} items-end border-t border-[var(--borde-tenue)] pt-[clamp(40px,5vw,72px)]`} {...ENTRADA}>
          <p className="col-span-8 m-0 max-w-[28ch] font-[family-name:var(--fuente-titulos)] text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.14] font-semibold tracking-[-0.025em] text-balance text-[var(--texto)] max-[1080px]:col-span-full">
            {frase}
          </p>
          {aclaracion === "" ? null : (
            <p className={`${COLUMNA_ANGOSTA} m-0 max-w-[52ch] text-[clamp(1.125rem,1.4vw,1.3rem)] leading-normal text-pretty text-[var(--texto-secundario)]`}>{aclaracion}</p>
          )}
        </Reveal>
      </div>
    </section>
  );
}
