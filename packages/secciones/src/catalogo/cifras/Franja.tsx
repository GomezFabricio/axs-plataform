import { anclaDe } from "@axs/cms-client/claves";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";
import { CELDA, ETIQUETA, HojaDeLasCifras, IconoDeLaCifra, NotaDeLaSeccion, TituloDeLaSeccion, VALOR, idDelTitulo, tamanoDelValor, type SeccionDeCifras } from "./partes";

/** Cuánto ocupa cada cifra de la franja como mucho: con pocas, no se estiran por todo el ancho de la página. */
const ANCHO_POR_CIFRA = 300;
const ANCHO_DE_LA_FRANJA = 1100;
/** El tope del valor de la franja: grande en la página, sin gritar. */
const TOPE_DEL_VALOR = 60;

/**
 * Las cifras en franja (diseño, sección 8.4): una fila separada por líneas verticales finas, sin tarjetas. El valor en la
 * tipografía de títulos, grande, y la etiqueta debajo, en el tamaño de un texto. En el celular, dos columnas. Con pocas
 * cifras la fila se achica y queda centrada en la página, no estirada. El valor va en `--texto`: el acento es del ícono, que
 * solo está si lo cargó quien edita.
 */
export function Franja({ seccion }: PropiedadesDeSeccion<SeccionDeCifras>) {
  const ancla = anclaDe(seccion.tipo);
  const cantidad = seccion.cifras.length;
  // Sin cifras (solo en la vista previa: publicar pide al menos una) no hay franja, como en la destacada.
  if (cantidad === 0) return null;
  const tamano = tamanoDelValor(TOPE_DEL_VALOR, seccion.cifras.map((cifra) => cifra.valor));
  return (
    <section
      id={ancla}
      aria-labelledby={seccion.titulo === null ? undefined : idDelTitulo(ancla)}
      style={{
        fontFamily: "var(--fuente-texto)",
        background: "var(--fondo-alterno)",
        borderTop: "1px solid var(--franja-borde)",
        borderBottom: "1px solid var(--franja-borde)",
        padding: "clamp(56px,8vw,104px) clamp(20px,5vw,64px)",
      }}
    >
      <HojaDeLasCifras />
      <div style={{ maxWidth: ANCHO_DE_LA_FRANJA, margin: "0 auto" }}>
        <TituloDeLaSeccion seccion={seccion} alineacion="center" />
        <dl
          data-cifras=""
          data-cantidad={cantidad}
          className="axs-cifras-franja"
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cantidad},minmax(0,1fr))`,
            maxWidth: Math.min(ANCHO_DE_LA_FRANJA, cantidad * ANCHO_POR_CIFRA),
            margin: "0 auto",
            padding: 0,
          }}
        >
          {seccion.cifras.map((cifra, posicion) => (
            <Reveal key={posicion} desplazamiento={14} duracion={0.7} delay={Math.min(posicion, 5) * 0.07} style={{ ...CELDA, padding: "clamp(20px,2.6vw,32px) clamp(12px,2vw,28px)", textAlign: "center", alignItems: "center", justifyContent: "flex-end" }}>
              <dt style={ETIQUETA}>{cifra.etiqueta}</dt>
              <dd style={{ ...VALOR, fontSize: tamano, color: "var(--texto)", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <IconoDeLaCifra cifra={cifra} tamano={24} />
                {cifra.valor}
              </dd>
            </Reveal>
          ))}
        </dl>
        <NotaDeLaSeccion seccion={seccion} alineacion="center" />
      </div>
    </section>
  );
}
