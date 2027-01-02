import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeProposito } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { AIRE_DE_SECCION, COLUMNA_ANGOSTA, CONTENEDOR, ENTRADA, GRILLA, REVELAR } from "./clases";

/**
 * Las abreviaturas que terminan en punto sin terminar la oración («la Dra. López», «la Av. Gutnisky»). Una inicial de una letra
 * («J. Benítez») tampoco corta.
 */
const ABREVIATURAS = new Set(["dr", "dra", "sr", "sra", "srta", "lic", "ing", "prof", "arq", "cdor", "cra", "av", "etc", "ej", "pág", "nro", "núm", "tel", "aprox"]);

/** Un fin de oración posible: un signo final seguido de espacio y de lo que empieza una oración (una mayúscula, un número o un «¿»). */
const FIN_DE_ORACION = /[.!?…]+(?=\s+[¿¡«"(]?[A-ZÁÉÍÓÚÜÑ0-9])/gu;

/**
 * El texto del propósito partido en dos (D103, corrige D96): la frase destacada es la primera oración y la aclaración, el resto. El CMS
 * manda un solo texto (no hay un campo para cada parte): así no hace falta un campo nuevo, nada se esconde y el corte no se corre al sumar
 * oraciones. Una oración termina en un signo final seguido de una mayúscula, un número o un «¿»; un punto de una abreviatura o de una
 * inicial no corta, ni el de los miles de un monto.
 */
export function partirElProposito(texto: string): { frase: string; aclaracion: string } {
  const limpio = texto.trim();
  for (const fin of limpio.matchAll(FIN_DE_ORACION)) {
    const antes = limpio.slice(0, fin.index);
    const palabra = (/(\S+)$/.exec(antes)?.[1] ?? "").replace(/^[¿¡«"(]+/, "").toLowerCase();
    if (fin[0] === "." && (ABREVIATURAS.has(palabra) || /^\p{L}$/u.test(palabra))) continue;
    const corte = fin.index + fin[0].length;
    return { frase: limpio.slice(0, corte), aclaracion: limpio.slice(corte).trim() };
  }
  return { frase: limpio, aclaracion: "" };
}

/**
 * El propósito de la vidriera, variante `frase` (D96, D103, la maqueta aprobada): un filete fino y debajo dos columnas alineadas abajo,
 * el ícono que Axs elige en el panel (chico, en el texto tenue) y la frase grande a la izquierda (8 de las 12 columnas), y la aclaración en
 * texto secundario en la columna angosta de la derecha, la misma línea que el texto de los rubros. Sin la franja de color ni la columna
 * centrada del catálogo, cuyo componente no cambia: lo siguen usando los otros sitios.
 */
export function AxsProposito({ seccion }: PropiedadesDeSeccion<SeccionDeProposito>) {
  const { frase, aclaracion } = partirElProposito(seccion.texto);
  return (
    <section id={anclaDe(seccion.tipo)} data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <Reveal className={`${REVELAR} ${GRILLA} items-end border-t border-[var(--borde-tenue)] pt-[clamp(40px,5vw,72px)]`} {...ENTRADA}>
          <div className="col-span-8 max-[1080px]:col-span-full">
            <i aria-hidden="true" className={`ph-light ph-${seccion.icono} block text-[2rem] leading-none text-[var(--texto-tenue)]`} />
            <p className="mt-5 mb-0 max-w-[28ch] font-[family-name:var(--fuente-titulos)] text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.14] font-semibold tracking-[-0.025em] text-balance text-[var(--texto)]">
              {frase}
            </p>
          </div>
          {aclaracion === "" ? null : (
            <p className={`${COLUMNA_ANGOSTA} m-0 max-w-[52ch] text-[clamp(1.125rem,1.4vw,1.3rem)] leading-normal text-pretty text-[var(--texto-secundario)]`}>{aclaracion}</p>
          )}
        </Reveal>
      </div>
    </section>
  );
}
