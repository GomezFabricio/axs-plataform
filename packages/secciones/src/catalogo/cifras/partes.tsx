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
 * La hoja de las cifras. Va acá porque el paquete no importa CSS: React 19 sube este `<style>` al `<head>` una sola vez por
 * página (`href` + `precedence`).
 * - La franja: líneas verticales finas entre las cifras (`--borde`); en el celular, dos columnas, con una línea arriba de la
 *   segunda fila y la última, si queda sola, a lo ancho, con el contenido del ancho de una columna y centrado (así su valor mide lo mismo que los demás).
 * - La destacada: la grande a la izquierda y las demás a la derecha, como renglones (la etiqueta a la izquierda, el valor a la
 *   derecha); debajo de 860 px una columna, y debajo de 560 px el valor sobre la etiqueta.
 */
const HOJA = `.axs-cifras-franja > div + div {
  border-left: 1px solid var(--borde);
}
@media (max-width: 640px) {
  .axs-cifras-franja {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
  .axs-cifras-franja > div:nth-child(odd) {
    border-left: 0;
  }
  .axs-cifras-franja > div:nth-child(n+3) {
    border-top: 1px solid var(--borde);
  }
  .axs-cifras-franja > div:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    padding-inline: calc(25% + clamp(12px, 2vw, 28px)) !important;
  }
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

/**
 * El tamaño de un valor para que entre en su celda: `tope` px como mucho y, si no cabe, el ancho de la celda dividido por lo
 * que ocupan `largo` caracteres (0,62 em cada uno, más que un número y más ancho que una letra de la fuente de títulos). La
 * celda mide su propio ancho (`container-type: inline-size`), así «12,8 mil» y «1,2 millones» entran a 1440 y a 390 sin que el
 * componente conozca el ancho de la pantalla.
 */
export function tamanoDelValor(tope: number, largo: number): string {
  return `min(${tope}px,${(100 / (Math.max(largo, 1) * 0.62)).toFixed(1)}cqw)`;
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

/** Lo que dibujan las dos formas por cada cifra que no es la grande: el largo del valor más largo, para ajustar el tamaño de todos. */
export function largoMaximo(cifras: readonly CifraDeLaSeccion[]): number {
  return Math.max(...cifras.map((cifra) => cifra.valor.length));
}
