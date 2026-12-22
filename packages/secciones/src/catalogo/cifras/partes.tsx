import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDe } from "@axs/cms-client";
import type { CSSProperties } from "react";
import { Icono } from "../../basicos/Icono";
import { Reveal } from "../../basicos/Reveal";

/*
 * Lo que comparten las dos formas de la sección de cifras (diseño, sección 8.4): el encabezado, la nota, el tamaño del valor y
 * la hoja con lo que los estilos en línea no pueden decir.
 *
 * Una cifra es una etiqueta y su valor (`<dl>`: «seguidores en Instagram: 12,8 mil»). El valor es el texto que escribió quien
 * lo cargó, tal cual: no hay un contador que suba de 0 a ese número (es uno de los tells más reconocibles y no comunica nada,
 * anti-IA sección 5), ni redondeos, ni un formato propio. Sin tarjetas, sin degradé, sin sombras.
 */

export type SeccionDeCifras = SeccionDe<"cifras">;
export type CifraDeLaSeccion = SeccionDeCifras["cifras"][number];

/**
 * Las reglas de la franja en dos columnas, para cada selector que la pasa a dos: una línea sobre cada fila desde la segunda
 * y, si la última queda sola, a lo ancho con el contenido del ancho de una columna y centrado (si no, su valor mediría más que
 * los otros).
 */
function dosColumnas(selectores: readonly string[]): string {
  const con = (resto: string) => selectores.map((selector) => `${selector}${resto}`).join(",\n  ");
  return `  ${con("")} {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
  ${con(" > div:nth-child(odd)")} {
    border-left: 0;
  }
  ${con(" > div:nth-child(n+3)")} {
    border-top: 1px solid var(--borde);
  }
  ${con(" > div:last-child:nth-child(odd)")} {
    grid-column: 1 / -1;
    padding-inline: calc(25% + clamp(12px, 2vw, 28px)) !important;
  }`;
}

/** Hasta qué ancho de pantalla la franja va en dos columnas: 640 px con 2 o 3 cifras y 1024 px con 4 o 5, que no entran en una fila antes. */
const CORTE_DE_LA_FRANJA = 640;
const CORTE_CON_MUCHAS_CIFRAS = 1024;


/**
 * La hoja de las cifras. Va acá porque el paquete no importa CSS: React 19 sube este `<style>` al `<head>` una sola vez por
 * página (`href` + `precedence`).
 * - La franja: líneas verticales finas entre las cifras (`--borde`). Pasa a dos columnas con 640 px o menos, y con 4 o 5 cifras
 *   con 1024 px o menos: con 12 caracteres por valor, cinco columnas no dan 137 px de contenido (lo que pide un valor de 12
 *   dígitos a 20 px) hasta unos 1000 px, y cuatro hasta unos 780.
 * - La destacada: la grande a la izquierda y las demás a la derecha, como renglones (la etiqueta a la izquierda, el valor a la
 *   derecha); debajo de 860 px una columna, y debajo de 560 px el valor sobre la etiqueta.
 */
const HOJA = `.axs-cifras-franja > div + div {
  border-left: 1px solid var(--borde);
}
@media (max-width: ${CORTE_DE_LA_FRANJA}px) {
${dosColumnas([".axs-cifras-franja"])}
}
@media (max-width: ${CORTE_CON_MUCHAS_CIFRAS}px) {
${dosColumnas(['.axs-cifras-franja[data-cantidad="4"]', '.axs-cifras-franja[data-cantidad="5"]'])}
}
.axs-cifras-destacada {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  column-gap: clamp(32px, 6vw, 96px);
  align-items: center;
}
.axs-cifras-lista > div {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline;
  column-gap: 24px;
  row-gap: 6px;
  padding: clamp(18px, 2.2vw, 26px) 0;
  border-top: 1px solid var(--borde);
}
.axs-cifras-lista > div:last-child {
  border-bottom: 1px solid var(--borde);
}
.axs-cifras-lista dt {
  grid-column: 1;
  grid-row: 1;
}
.axs-cifras-lista dd {
  grid-column: 2;
  grid-row: 1;
  text-align: right;
}
@media (max-width: 860px) {
  .axs-cifras-destacada {
    grid-template-columns: minmax(0, 1fr);
    row-gap: clamp(28px, 6vw, 44px);
  }
}
@media (max-width: 560px) {
  .axs-cifras-lista dt {
    grid-column: 1;
    grid-row: 2;
  }
  .axs-cifras-lista dd {
    grid-column: 1;
    grid-row: 1;
    text-align: left;
  }
}`;

export function HojaDeLasCifras() {
  return (
    <style href="axs-cifras" precedence="default">
      {HOJA}
    </style>
  );
}

export function idDelTitulo(ancla: string): string {
  return `${ancla}-titulo`;
}

export const TITULO: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 500,
  fontSize: "clamp(28px,3.8vw,46px)",
  lineHeight: 1.08,
  letterSpacing: "-.01em",
  color: "var(--texto)",
  textWrap: "balance",
};

/** El valor y la etiqueta de una cifra: ni márgenes ni sangría del navegador. */
export const SIN_MARGEN: CSSProperties = { margin: 0, padding: 0 };

/** La etiqueta de una cifra: texto normal, legible, nunca una leyenda minúscula. */
export const ETIQUETA: CSSProperties = {
  ...SIN_MARGEN,
  fontSize: "clamp(15px,1.3vw,17px)",
  lineHeight: 1.4,
  color: "var(--texto-secundario)",
  textWrap: "balance",
};

/** El valor de una cifra: la tipografía de títulos con cifras alineadas a la línea, sin cortarse nunca a la mitad. */
export const VALOR: CSSProperties = {
  ...SIN_MARGEN,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 500,
  lineHeight: 1,
  letterSpacing: "-.015em",
  fontVariantNumeric: "lining-nums",
  overflowWrap: "anywhere",
};

/** Lo que mide cada carácter de un valor, en em, en la fuente de títulos del molde (Newsreader 500) con un margen. */
const ANCHO_DE_UN_DIGITO = 0.6;
const ANCHO_DE_UNA_PUNTUACION = 0.3;
const ANCHO_DE_UNA_LETRA = 0.5;

/**
 * Cuánto ocupa un valor de largo, en em. Medido en Chromium con la fuente de títulos del molde (Newsreader 500, a -0,015 em):
 * un dígito mide 0,57 em (12 dígitos, 6,87 em), una coma o un punto, menos de 0,3, y una letra, de 0,35 a 0,5 («1,2 millones»
 * mide 5,15 em y «12,8 mil», 3,53). Cada clase lleva de 5 a 15 % de margen. Una tira de «M» ancha de verdad no entra, y ahí el
 * valor se parte en dos líneas (`overflow-wrap`) sin salirse de su celda.
 */
export function anchoDelValorEnEm(valor: string): number {
  let ancho = 0;
  for (const caracter of valor) {
    if (/\d/.test(caracter)) ancho += ANCHO_DE_UN_DIGITO;
    else if (/[\s,.:;]/.test(caracter)) ancho += ANCHO_DE_UNA_PUNTUACION;
    else ancho += ANCHO_DE_UNA_LETRA;
  }
  return Math.max(ancho, 1);
}

/** Por debajo de esto un valor deja de ser el dato de la sección: ya es del tamaño de una etiqueta (que llega a 17 px). */
export const PISO_DEL_VALOR = 20;

/**
 * El tamaño de un valor para que entre en su celda: `tope` px como mucho, nunca menos de `PISO_DEL_VALOR` y, entre los dos, el
 * ancho de la celda dividido por lo que ocupa el más largo de los `valores`. La celda mide su propio ancho
 * (`container-type: inline-size`), así «12,8 mil» y «1,2 millones» entran a 1440 y a 390 sin que el componente conozca el ancho de
 * la pantalla. Con el piso, el valor puede no caber en una celda muy angosta: la franja cambia de columnas antes de que pase.
 */
export function tamanoDelValor(tope: number, valores: string | readonly string[]): string {
  const mas = Math.max(...(typeof valores === "string" ? [valores] : valores).map(anchoDelValorEnEm));
  return `max(${PISO_DEL_VALOR}px,min(${tope}px,${(100 / mas).toFixed(1)}cqw))`;
}

/** La celda de una cifra: mide su propio ancho para que el valor se ajuste a él (ver `tamanoDelValor`). */
export const CELDA: CSSProperties = { containerType: "inline-size", display: "flex", flexDirection: "column-reverse", gap: 12 };

/** El ícono de una cifra, si lo trae: en el acento del texto, nunca el único dato. */
export function IconoDeLaCifra({ cifra, tamano }: { cifra: CifraDeLaSeccion; tamano: number }) {
  return cifra.icono === null ? null : <Icono nombre={cifra.icono} size={tamano} peso="regular" color="var(--acento-texto)" />;
}

/** El título, si lo hay. */
export function TituloDeLaSeccion({ seccion, alineacion }: { seccion: SeccionDeCifras; alineacion: "center" | "left" }) {
  if (seccion.titulo === null) return null;
  return (
    <Reveal desplazamiento={14} duracion={0.7} style={{ textAlign: alineacion, marginBottom: "clamp(28px,4vw,48px)" }}>
      <h2 id={idDelTitulo(anclaDe(seccion.tipo))} style={TITULO}>
        {seccion.titulo}
      </h2>
    </Reveal>
  );
}

/** La nota, si la hay: debajo de las cifras, chica y en el texto secundario (de dónde salen los números). */
export function NotaDeLaSeccion({ seccion, alineacion }: { seccion: SeccionDeCifras; alineacion: "center" | "left" }) {
  if (seccion.nota === null) return null;
  return (
    <Reveal desplazamiento={14} duracion={0.7} delay={0.2}>
      <p style={{ margin: "clamp(20px,3vw,32px) 0 0", fontSize: 14, lineHeight: 1.5, color: "var(--texto-secundario)", textAlign: alineacion }}>{seccion.nota}</p>
    </Reveal>
  );
}
