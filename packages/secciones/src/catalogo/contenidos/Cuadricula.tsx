import { anclaDe } from "@axs/cms-client/claves";
import type { CSSProperties, ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";
import { Encabezado, HojaDeLasPiezas, PiezaDeContenido, SECCION, idDelTitulo, piezasQueSeVen, type SeccionDeContenidos } from "./partes";

/** Lo que mide de ancho como mucho cada columna de la grilla en escritorio, y el ancho de toda la sección. */
const ANCHO_POR_COLUMNA = 260;
const ANCHO_DE_LA_GRILLA = 1160;

/**
 * Cuántas columnas tiene la grilla de dos filas con `cantidad` piezas, y si la última también ocupa el doble. La primera ocupa dos
 * columnas y las dos filas; las demás, una celda cada una, apiladas de a dos. Si las demás son impares, la última quedaría sola con
 * un hueco debajo: ocupa el doble ella también, así la grilla no tiene huecos con ninguna cantidad (2 piezas: dos grandes lado a
 * lado). Exportada para el test.
 */
export function formaDeLaGrilla(cantidad: number): { columnas: number; ultimaGrande: boolean } {
  const demas = Math.max(0, cantidad - 1);
  const ultimaGrande = demas % 2 === 1;
  return { columnas: 2 + Math.floor(demas / 2) + (ultimaGrande ? 2 : 0), ultimaGrande };
}

/**
 * Las reglas del celular: dos columnas con la primera a lo ancho y, si la última queda sola, también. `selector` es la grilla a la
 * que se aplican.
 */
function reglasDelCelular(selector: string): string {
  return `  ${selector} {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    grid-template-rows: none !important;
    grid-auto-flow: row;
    max-width: none !important;
  }
  ${selector} > li[data-grande] {
    grid-column: auto;
    grid-row: auto;
  }
  ${selector} > li:first-child,
  ${selector} > li:last-child:nth-child(even) {
    grid-column: 1 / -1;
  }
  ${selector} [data-portada] {
    flex: none !important;
    aspect-ratio: 4 / 5;
  }`;
}

/** Desde cuántas columnas la grilla de escritorio no entra en una tableta (720 a 1023 px): ahí pasa a las dos del celular. */
const COLUMNAS_QUE_ENTRAN_EN_UNA_TABLETA = 4;

/**
 * La hoja de la grilla. En escritorio, las celdas se acomodan por columnas de a dos filas y las grandes ocupan dos columnas y las
 * dos filas. En el celular, las reglas de `reglasDelCelular`; entre 720 y 1023 px también, si la grilla tiene más de 4 columnas
 * (`data-ancha`, de 4 a 8 piezas): a 768 px, con 8 piezas, cada celda medía 88 px (P2 de la revisión final).
 */
const HOJA = `.contenidos-grilla {
  display: grid;
  grid-auto-flow: column;
  gap: clamp(12px, 1.4vw, 20px);
}
.contenidos-grilla > li {
  display: flex;
  min-width: 0;
  margin: 0;
  padding: 0;
}
.contenidos-grilla > li[data-grande] {
  grid-column: span 2;
  grid-row: span 2;
}
@media (max-width: 719px) {
${reglasDelCelular(".contenidos-grilla")}
}
@media (min-width: 720px) and (max-width: 1023px) {
${reglasDelCelular(".contenidos-grilla[data-ancha]")}
}`;

/**
 * Los contenidos en cuadrícula (diseño, sección 8.6): una grilla de dos filas donde la primera pieza ocupa el doble. Las portadas
 * son más bajas que las de la tira (4:5, no 9:16: la grilla es de lo que se ve de un vistazo) y la grande, con su título debajo
 * como todas, ocupa las dos filas. Con 2 piezas quedan lado a lado y, como no hay chicas que les den el alto de las filas, las
 * grandes llevan su 4:5 (P1 de la revisión final: sin eso, a 1440 px las portadas medían 510×0).
 */
export function Cuadricula({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeContenidos>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  const piezas = piezasQueSeVen(seccion.piezas);
  if (piezas.length === 0) return null;
  const { columnas, ultimaGrande } = formaDeLaGrilla(piezas.length);
  const sinChicas = piezas.length <= 2;
  const estilo: CSSProperties = {
    // A la izquierda, como el título: con pocas piezas la grilla es más angosta que la página y no queda flotando en el medio.
    margin: 0,
    padding: 0,
    listStyle: "none",
    maxWidth: Math.min(ANCHO_DE_LA_GRILLA, columnas * ANCHO_POR_COLUMNA),
    gridTemplateColumns: `repeat(${columnas},minmax(0,1fr))`,
    gridTemplateRows: "repeat(2,auto)",
  };
  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={SECCION}>
      <HojaDeLasPiezas />
      <style href="axs-contenidos-grilla" precedence="default">
        {HOJA}
      </style>
      <div style={{ maxWidth: ANCHO_DE_LA_GRILLA, margin: "0 auto" }}>
        <Encabezado seccion={seccion} />
        <ul
          role="list"
          data-grilla=""
          data-columnas={columnas}
          {...(columnas > COLUMNAS_QUE_ENTRAN_EN_UNA_TABLETA ? { "data-ancha": "" } : {})}
          className="contenidos-grilla"
          style={estilo}
        >
          {piezas.map((pieza, posicion) => {
            const grande = posicion === 0 || (ultimaGrande && posicion === piezas.length - 1);
            return (
              <li key={posicion} {...(grande ? { "data-grande": "" } : {})}>
                <Reveal desplazamiento={14} duracion={0.7} delay={Math.min(posicion, 5) * 0.07} style={{ display: "flex", flex: "1 1 auto", minWidth: 0 }}>
                  <PiezaDeContenido pieza={pieza} ajustes={ajustes} posicion={posicion} proporcion={grande && !sinChicas ? undefined : "4 / 5"} llenar />
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
