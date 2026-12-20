import { anclaDe } from "@axs/cms-client/claves";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";
import { CELDA, ETIQUETA, HojaDeLasCifras, IconoDeLaCifra, NotaDeLaSeccion, SIN_MARGEN, TituloDeLaSeccion, VALOR, idDelTitulo, tamanoDelValor, type SeccionDeCifras } from "./partes";

/** El tope del valor de la cifra grande: el de un título de la página (96 px es el techo de la skill de diseño). */
const TOPE_DE_LA_GRANDE = 96;

/**
 * Las cifras destacadas (diseño, sección 8.4): la primera, muy grande a la izquierda, con su etiqueta; las demás a la
 * derecha, como renglones de un libro (la etiqueta a la izquierda, el valor a la derecha) separados por líneas finas. El valor
 * grande va en `--acento-texto`, que pasa 4,5:1 sobre cada fondo de cada paleta: no usa el par de texto grande del acento. En
 * el celular, una columna, y cada renglón con el valor sobre su etiqueta. Con dos cifras, una grande y un renglón.
 */
export function Destacada({ seccion }: PropiedadesDeSeccion<SeccionDeCifras>) {
  const ancla = anclaDe(seccion.tipo);
  const [grande, ...otras] = seccion.cifras;
  if (grande === undefined) return null;
  return (
    <section
      id={ancla}
      aria-labelledby={seccion.titulo === null ? undefined : idDelTitulo(ancla)}
      style={{ fontFamily: "var(--fuente-texto)", background: "var(--fondo)", padding: "clamp(64px,9vw,112px) clamp(20px,5vw,64px)" }}
    >
      <HojaDeLasCifras />
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <TituloDeLaSeccion seccion={seccion} alineacion="left" />
        <div className="axs-cifras-destacada" style={otras.length === 0 ? { display: "block", maxWidth: 560 } : undefined}>
          <dl data-grande="" style={SIN_MARGEN}>
            <Reveal desplazamiento={14} duracion={0.7} style={{ ...CELDA, alignItems: "flex-start", justifyContent: "flex-end" }}>
              <dt style={{ ...ETIQUETA, fontSize: "clamp(17px,1.6vw,20px)", maxWidth: "26ch" }}>{grande.etiqueta}</dt>
              <dd
                style={{ ...VALOR, fontSize: tamanoDelValor(TOPE_DE_LA_GRANDE, grande.valor.length), letterSpacing: "-.025em", color: "var(--acento-texto)", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 14 }}
              >
                <IconoDeLaCifra cifra={grande} tamano={30} />
                {grande.valor}
              </dd>
            </Reveal>
          </dl>
          {otras.length === 0 ? null : (
            <dl data-lista="" className="axs-cifras-lista" style={{ ...SIN_MARGEN, minWidth: 0 }}>
              {otras.map((cifra, posicion) => (
                <Reveal key={posicion} desplazamiento={14} duracion={0.7} delay={0.08 + Math.min(posicion, 4) * 0.07}>
                  <dt style={{ ...ETIQUETA, fontSize: "clamp(16px,1.5vw,18px)", display: "flex", alignItems: "baseline", gap: 10 }}>
                    <IconoDeLaCifra cifra={cifra} tamano={20} />
                    {cifra.etiqueta}
                  </dt>
                  <dd style={{ ...VALOR, fontSize: "clamp(26px,3.2vw,38px)", color: "var(--texto)", whiteSpace: "nowrap" }}>{cifra.valor}</dd>
                </Reveal>
              ))}
            </dl>
          )}
        </div>
        <NotaDeLaSeccion seccion={seccion} alineacion="left" />
      </div>
    </section>
  );
}
