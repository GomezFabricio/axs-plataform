import { CON_MOVIMIENTO } from "../../movimiento/consultas";

/*
 * La hoja de la ficha de la vitrina (tarea 11 del rediseño de los sitios, la ficha de `direccion-a-v5.html`), como texto: el paquete no
 * importa CSS y React 19 la sube al `<head>` una sola vez por página. Solo pide tokens del catálogo y del sitio; las fuentes van en línea
 * en cada componente (la guarda de las fuentes no deja nombrarlas en una hoja).
 *
 * - **La caja** (`vitrina-ficha-caja`): la del `<dialog>` y la de la ficha sin JavaScript. Mide hasta 1180 px de ancho y el alto de la
 *   pantalla menos un margen; por dentro se recorre su panel (`vitrina-ficha-panel`), y el botón de cerrar queda quieto arriba a la
 *   derecha. La página de atrás se vela con el más oscuro de los dos extremos de la paleta: el texto en una clara, el fondo en una
 *   oscura (`light-dark()`, con el `color-scheme: dark` que pone `estiloDeLaRaiz`), así nunca queda gris. Donde no hay `light-dark()`,
 *   un velo del fondo.
 * - **La ficha**: las fotos (dos columnas, 3:4) a la izquierda, pegadas arriba en pantalla ancha mientras se lee, y el texto a la derecha;
 *   en el celular, las fotos arriba lado a lado y el texto debajo.
 * - **La pirámide**: tres capas centradas que se ensanchan hacia abajo (80, 90 y 100 %), cada una más honda que la de arriba: el acento
 *   suave mezclado con la superficie (40 y 70 %) y entero en el fondo.
 * - **Las presentaciones**: cada una una fila con su opción, su etiqueta y su precio; la elegida, con el borde en el acento.
 *
 * El scroll de atrás no se mueve (`prevent-page-scroll-under-modal-dialog` de modern-web-guidance): el `<dialog>` y su fondo contienen
 * el scroll (`overscroll-behavior`), sin tocar el `overflow` de la página, y la rueda la mueve Lenis solo fuera de la ficha
 * (`data-lenis-prevent`).
 *
 * **Sin JavaScript** (`.vitrina` sin `data-con-js`), cada ficha está al final de la sección, escondida por esta hoja (no con `hidden`:
 * la hoja base de Tailwind lo hace `display: none !important` en una capa, y `:target` no podría ganarle), y `:target` la muestra
 * encima de la página con la misma caja. La consulta que se ve es la de la opción marcada (`:has(:checked)`).
 *
 * **El movimiento** (la v2 de la maqueta), todo dentro de `CON_MOVIMIENTO` y de `data-se-mueve`, que el servidor no pone con
 * `sin-animacion`: el panel sube 48 px desde 0,97; las fotos entran con una cortina en escalera de 100 ms; el texto, en escalera de
 * 40 ms; las capas de la pirámide, de arriba abajo con 90 ms entre una y otra. La salida (`data-cerrando`) dura 220 ms: el panel baja y
 * se apaga. Con menos movimiento, un fundido corto al entrar y al salir. Solo `opacity`, `translate` y `scale`, con las curvas de la
 * maqueta.
 */

const MOVIL = "(max-width: 899px)";
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
const MUEVE = ".vitrina[data-se-mueve]";
const DIALOGO = ".vitrina-dialogo";

/** Las presentaciones que puede tener un perfume: las del contrato (`ProductoSchema`, de una a seis). Un test lo ata al contrato. */
export const MAXIMO_DE_PRESENTACIONES = 6;

/** Sin JavaScript, la consulta de la opción marcada: una regla por posición. */
const CONSULTA_DE_LA_ELEGIDA = Array.from(
  { length: MAXIMO_DE_PRESENTACIONES },
  (_, i) => `.vitrina-ficha-cuerpo[data-sin-js]:has([data-presentacion="${i}"]:checked) [data-consulta-de] {
  display: none;
}
.vitrina-ficha-cuerpo[data-sin-js]:has([data-presentacion="${i}"]:checked) [data-consulta-de="${i}"] {
  display: block;
}`,
).join("\n");

/** El texto de la ficha entra en escalera de 40 ms; del sexto en adelante, juntos. */
const ESCALERA_DEL_TEXTO = Array.from(
  { length: 5 },
  (_, i) => `  ${MUEVE} ${DIALOGO}[open] .vitrina-ficha-texto > :nth-child(${i + 1}) {
    animation-delay: ${(0.16 + i * 0.04).toFixed(2)}s;
  }`,
).join("\n");

/** Las capas de la pirámide entran de arriba abajo, 90 ms entre una y otra (las que se dibujan: una capa vacía no está). */
const ESCALERA_DE_LAS_CAPAS = Array.from(
  { length: 3 },
  (_, i) => `  ${MUEVE} ${DIALOGO}[open] .vitrina-capa:nth-child(${i + 1}) {
    animation-delay: ${340 + i * 90}ms;
  }`,
).join("\n");

export const ESTILO_DE_LA_FICHA_DE_LA_VITRINA = `.vitrina-ficha-caja {
  width: min(1180px, calc(100vw - 24px));
  max-width: none;
  max-height: calc(100svh - 24px);
  margin: auto;
  padding: 0;
  border: 0;
  border-radius: var(--radio-lg, 20px);
  background: var(--superficie);
  color: var(--texto);
  box-shadow: var(--sombra-figura);
  overflow: hidden;
  overscroll-behavior: contain;
}
/*
  El modal queda fijo en la pantalla (C1 de la revisión): un «position» propio en la caja que comparte con la ficha sin JavaScript le
  ganaba al «fixed» del navegador, y en la capa de arriba un «relative» pasa a «absolute», pegado al principio del documento; al poner
  el foco en el botón de cerrar, la página subía hasta él. Fijo, también es la referencia de su botón de cerrar.
*/
${DIALOGO} {
  position: fixed;
  inset: 0;
}
.vitrina-ficha-sin-js .vitrina-ficha-caja {
  position: relative;
}
${DIALOGO}::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: color-mix(in oklab, var(--fondo) 82%, transparent);
  background: color-mix(in oklab, light-dark(var(--texto), var(--fondo)) 58%, transparent);
}
${DIALOGO}:focus-visible {
  outline: none;
}
.vitrina-ficha-panel {
  max-height: inherit;
  overflow: auto;
  overscroll-behavior: contain;
  padding: clamp(20px, 3vw, 48px);
}
/* Chromium vuelve enfocable un panel con scroll: su foco es un filete interior y no un marco del acento. */
.vitrina-ficha-panel:focus-visible {
  outline: 2px solid var(--borde);
  outline-offset: -6px;
}
.vitrina-ficha-cerrar {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--superficie);
  color: var(--texto-secundario);
  text-decoration: none;
  cursor: pointer;
}
.vitrina-ficha-cerrar:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 2px;
}
.vitrina-ficha-cuerpo {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: clamp(24px, 4vw, 64px);
  align-items: start;
}
.vitrina-ficha-fotos {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-items: start;
}
.vitrina-ficha-foto {
  margin: 0;
}
.vitrina-ficha-pozo {
  aspect-ratio: 3 / 4;
  overflow: clip;
  border-radius: var(--radio-lg, 20px);
  background: var(--fondo-alterno);
}
.vitrina-ficha-detalle {
  grid-column: 1 / -1;
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--texto-tenue);
  text-wrap: pretty;
}
.vitrina-ficha-texto {
  min-width: 0;
}
.vitrina-ficha-texto p {
  margin: 0;
}
.vitrina-ficha-casa {
  font-size: 1.0625rem;
  color: var(--texto-secundario);
}
.vitrina-ficha-nombre {
  margin: 0.2rem 0 0;
  padding-right: 2.5rem;
  font-size: clamp(2.25rem, 1.45rem + 2.5vw, 3.5rem);
  font-weight: 560;
  line-height: 1;
  letter-spacing: -0.012em;
  color: var(--acento-texto);
  text-wrap: balance;
}
.vitrina-ficha-texto .vitrina-ficha-notas {
  margin-top: 0.85rem;
  font-size: 1.375rem;
  line-height: 1.35;
  color: var(--texto);
}
.vitrina-ficha-notas::first-letter {
  text-transform: uppercase;
}
.vitrina-rotulo {
  font-size: 0.9375rem;
  font-weight: 520;
  color: var(--texto-secundario);
}
.vitrina-piramide {
  margin-top: 1.1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--borde-tenue);
}
.vitrina-capas {
  display: grid;
  gap: 3px;
  justify-items: center;
  margin: 0.65rem 0 0;
  padding: 0;
  list-style: none;
}
.vitrina-capa {
  width: 100%;
  padding: 0.7rem 1rem 0.8rem;
  border-radius: var(--radio-sm, 12px);
  background: var(--acento-suave);
  text-align: center;
}
.vitrina-capa[data-capa="salida"] {
  width: 80%;
  background: color-mix(in oklab, var(--acento-suave) 40%, var(--superficie));
}
.vitrina-capa[data-capa="corazon"] {
  width: 90%;
  background: color-mix(in oklab, var(--acento-suave) 70%, var(--superficie));
}
.vitrina-ficha-texto .vitrina-capa-nombre {
  font-size: 0.9375rem;
  font-weight: 640;
  color: var(--acento-texto);
}
.vitrina-capa-cuando {
  font-weight: 450;
  color: var(--texto-secundario);
}
.vitrina-capa-cuando::before {
  content: "·";
  padding-inline: 0.05em 0.3em;
}
.vitrina-notas-de-la-capa {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.15rem 0.95rem;
  margin: 0.3rem 0 0;
  padding: 0;
  list-style: none;
  font-size: 1.0625rem;
  line-height: 1.4;
}
.vitrina-notas-de-la-capa li {
  display: inline-flex;
  align-items: center;
  gap: 0.38em;
}
.vitrina-ficha-texto .vitrina-piramide-fuente {
  margin-top: 0.5rem;
  font-size: 0.8125rem;
  text-align: center;
  color: var(--texto-tenue);
}
.vitrina-ficha-fila {
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr);
  gap: 1rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--borde-tenue);
}
.vitrina-piramide + .vitrina-ficha-fila {
  margin-top: 1.5rem;
}
.vitrina-ficha-valor [data-valor]::first-letter,
.vitrina-ficha-valor::first-letter {
  text-transform: uppercase;
}
.vitrina-ficha-valor [data-separador]::before {
  content: "·";
}
.vitrina-botella-numero {
  font-size: 2rem;
  line-height: 0.9;
  letter-spacing: 0.01em;
  color: var(--acento-texto);
}
.vitrina-ficha-texto .vitrina-botella-ayuda {
  max-width: 36ch;
  margin-top: 0.4rem;
  font-size: 0.9375rem;
  color: var(--texto-secundario);
}
.vitrina-presentaciones {
  display: grid;
  gap: 0.5rem;
  min-width: 0;
  margin: 1.25rem 0 0;
  padding: 1rem 0 0;
  border: 0;
  border-top: 1px solid var(--borde-tenue);
}
.vitrina-presentaciones legend {
  float: left;
  width: 100%;
  margin-bottom: 0.5rem;
  padding: 0;
}
.vitrina-presentacion {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.75rem;
  min-height: 52px;
  padding: 0.6rem 0.9rem;
  border-radius: var(--radio-sm, 12px);
  box-shadow: inset 0 0 0 1px var(--borde);
  cursor: pointer;
}
.vitrina-presentacion:has(input:checked) {
  box-shadow: inset 0 0 0 2px var(--acento);
}
.vitrina-presentacion input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--acento);
}
.vitrina-presentacion input:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 3px;
}
.vitrina-presentacion-etiqueta::first-letter {
  text-transform: uppercase;
}
.vitrina-presentacion-precio {
  font-size: 1.25rem;
  color: var(--acento-texto);
}
.vitrina-presentacion-precio [data-precio-desde] {
  font-size: 0.9375rem;
  color: var(--texto-secundario);
}
.vitrina-consulta {
  margin-top: 1.25rem;
}
.vitrina-ficha-texto .vitrina-mensaje {
  margin-top: 0.6rem;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--texto-tenue);
}
.vitrina-mensaje span {
  color: var(--texto-secundario);
}
.vitrina-ficha-cuerpo[data-sin-js] [data-consulta-de]:not([data-consulta-de="0"]) {
  display: none;
}
${CONSULTA_DE_LA_ELEGIDA}
.vitrina-ficha-sin-js {
  display: none;
}
.vitrina:not([data-con-js]) .vitrina-ficha-sin-js:target {
  display: grid;
  place-items: center;
  position: fixed;
  inset: 0;
  z-index: 70;
  padding: 12px;
  overflow: hidden;
  overscroll-behavior: contain;
  background: color-mix(in oklab, var(--fondo) 82%, transparent);
  background: color-mix(in oklab, light-dark(var(--texto), var(--fondo)) 58%, transparent);
}
@media (min-width: 900px) {
  .vitrina-ficha-fotos {
    position: sticky;
    top: 0;
  }
}
@media (hover: hover) {
  .vitrina-ficha-cerrar:hover {
    background: var(--fondo-alterno);
  }
  .vitrina-presentacion:hover {
    background: var(--fondo-alterno);
  }
}
@media ${MOVIL} {
  .vitrina-ficha-caja {
    width: calc(100vw - 16px);
    max-height: calc(100svh - 16px);
  }
  .vitrina:not([data-con-js]) .vitrina-ficha-sin-js:target {
    padding: 8px;
  }
  .vitrina-ficha-panel {
    padding-top: 60px;
  }
  .vitrina-ficha-cuerpo {
    grid-template-columns: minmax(0, 1fr);
  }
  .vitrina-ficha-fotos {
    gap: 10px;
  }
  .vitrina-ficha-nombre {
    padding-right: 0;
  }
  .vitrina-capa {
    padding-inline: 0.6rem;
  }
  .vitrina-capa[data-capa="salida"] {
    width: 88%;
  }
  .vitrina-capa[data-capa="corazon"] {
    width: 94%;
  }
  .vitrina-notas-de-la-capa {
    gap: 0.1rem 0.75rem;
    font-size: 0.9375rem;
  }
  .vitrina-capa-cuando {
    display: block;
  }
  .vitrina-capa-cuando::before {
    content: none;
  }
}
${DIALOGO}[open] {
  animation: vitrina-ficha-aparecer 0.2s ${EASE} both;
}
${DIALOGO}[open]::backdrop {
  animation: vitrina-ficha-aparecer 0.35s ${EASE} both;
}
${DIALOGO}[data-cerrando] {
  animation: vitrina-ficha-irse 0.18s ${EASE} both;
}
${DIALOGO}[data-cerrando]::backdrop {
  animation: vitrina-ficha-irse 0.22s ${EASE} both;
}
@media ${CON_MOVIMIENTO} {
  ${MUEVE} ${DIALOGO}[open] {
    animation: vitrina-ficha-panel 0.6s ${EXPO} both;
  }
  ${MUEVE} ${DIALOGO}[open] .vitrina-ficha-foto {
    animation: vitrina-ficha-subir 0.8s ${EXPO} both;
    animation-delay: 0.12s;
  }
  ${MUEVE} ${DIALOGO}[open] .vitrina-ficha-pozo img {
    animation: vitrina-ficha-cortina 1.1s ${EXPO} both;
    animation-delay: 0.12s;
  }
  ${MUEVE} ${DIALOGO}[open] .vitrina-ficha-foto:nth-child(2),
  ${MUEVE} ${DIALOGO}[open] .vitrina-ficha-foto:nth-child(2) .vitrina-ficha-pozo img {
    animation-delay: 0.22s;
  }
  ${MUEVE} ${DIALOGO}[open] .vitrina-ficha-texto > * {
    animation: vitrina-ficha-subir 0.7s ${EXPO} both;
    animation-delay: 0.36s;
  }
${ESCALERA_DEL_TEXTO}
  ${MUEVE} ${DIALOGO}[open] .vitrina-capa {
    animation: vitrina-ficha-capa 0.7s ${EXPO} both;
  }
${ESCALERA_DE_LAS_CAPAS}
  ${MUEVE} ${DIALOGO}[data-cerrando] {
    animation: vitrina-ficha-irse-abajo 0.22s ${EASE} both;
  }
  ${MUEVE} .vitrina-ficha-cerrar,
  ${MUEVE} .vitrina-presentacion {
    transition: background-color 0.2s ${EASE}, box-shadow 0.18s ${EASE}, scale 0.14s ${EASE};
  }
  ${MUEVE} .vitrina-presentacion:active {
    scale: 0.985;
  }
}
@keyframes vitrina-ficha-aparecer {
  from {
    opacity: 0;
  }
}
@keyframes vitrina-ficha-irse {
  to {
    opacity: 0;
  }
}
@keyframes vitrina-ficha-panel {
  from {
    opacity: 0;
    translate: 0 48px;
    scale: 0.97;
  }
}
@keyframes vitrina-ficha-subir {
  from {
    opacity: 0;
    translate: 0 14px;
  }
}
@keyframes vitrina-ficha-cortina {
  from {
    translate: 0 9%;
    scale: 1.18;
  }
}
@keyframes vitrina-ficha-capa {
  from {
    opacity: 0;
    translate: 0 10px;
    scale: 0.96;
  }
}
@keyframes vitrina-ficha-irse-abajo {
  to {
    opacity: 0;
    translate: 0 24px;
    scale: 0.985;
  }
}`;
