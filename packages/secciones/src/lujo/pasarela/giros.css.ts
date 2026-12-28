import { CON_MOVIMIENTO } from "../../movimiento/consultas";
import { ANCHO_DEL_GIRO_GRANDE } from "../giro/fuente";

/*
 * La hoja de la pasarela de giros (DP12 del rediseño de los sitios, la sección «Lo que vas a oler» de la maqueta `direccion-a-v5.html`),
 * como texto: el paquete no importa CSS y React 19 la sube al `<head>` una sola vez por página. Va sobre la banda de estudio (D7): los
 * tokens del catálogo que leen `Precio` y `LeyendaIlustrativa` (`--texto`, `--texto-secundario`, `--texto-tenue`, `--acento-texto`) se
 * redefinen acá con los del estudio, y el botón lleno lleva el texto en `--estudio`, nunca en `--acento` (M3).
 *
 * Dos modos (`data-modo` de la sección):
 * - `fila`: la lista quieta, cinco columnas en escritorio y un carrusel con `scroll-snap` debajo de 900 px. Es lo del servidor y lo que
 *   queda con menos movimiento o sin el material de todos.
 * - `pista`: la pista mide `--pasos` veces 105 % del alto de la pantalla, con el escenario pegado (`position: sticky`) y un tramo por
 *   perfume; en el escenario, cada perfume sube con la cortina de la v2: el marco sube y su contenido baja lo mismo (`translate`), el nombre
 *   sale de una máscara y el resto entra en escalera de 70 ms (`--d`). El riel del índice avanza con la línea de tiempo de la pista
 *   (`view-timeline`) donde la hay y, donde no, por tramos con `--avance`. El texto de cada tramo va en la caja de arriba del índice,
 *   que deja libre el alto que el índice mide (`--alto-del-indice`, lo pone `Giros`), y se centra adentro un poco más abajo del medio
 *   (3 a 2), como la maqueta: aunque el índice vaya en dos o tres filas, no se pisan. En el celular los botones del índice no se ven
 *   (la maqueta muestra solo el riel) pero siguen en el orden del foco y para el lector, y aparecen sobre el estudio al recibir el foco.
 *
 * Todo lo que se mueve (transiciones y animaciones) vive dentro de `CON_MOVIMIENTO`: con menos movimiento no hay nada que cancelar, y la
 * pista ni siquiera se arma. Solo `translate`, `scale` y `opacity`, con las curvas de la maqueta. Nada pone un `overflow` que haga scroll
 * por encima de lo que queda pegado: el escenario recorta con `clip`.
 */

const MOVIL = `(max-width: ${ANCHO_DEL_GIRO_GRANDE - 1}px)`;
const MARGEN = "clamp(20px, 5vw, 64px)";
const CABECERA = "var(--alto-de-cabecera, 76px)";
const CABECERA_MOVIL = "var(--alto-de-cabecera, 64px)";
/** Donde empieza el texto de la pista en escritorio: después del giro (46 % del ancho) y su aire. */
const DESPUES_DEL_GIRO = "calc(46vw + clamp(40px, 5.5vw, 104px))";
/** El borde derecho del texto: el margen de la página, alineado con el contenedor de 1360 px en pantallas anchas. */
const BORDE_DERECHO = `max(${MARGEN}, calc((100vw - 1360px) / 2 + ${MARGEN}))`;
/** Lo que el índice deja abajo, entre su última fila y el borde de la pantalla. */
const INDICE_ABAJO = "clamp(20px, 4.5svh, 44px)";
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
const PISTA = '.giros[data-modo="pista"]';

export const ESTILO_DE_LOS_GIROS = `.giros {
  --texto: var(--texto-sobre-estudio);
  --texto-secundario: var(--texto-sobre-estudio-secundario);
  --texto-tenue: var(--texto-sobre-estudio-tenue);
  --acento-texto: var(--texto-sobre-estudio);
  padding-bottom: clamp(64px, 8vw, 120px);
  background: var(--estudio);
  color: var(--texto-sobre-estudio);
  font-family: var(--fuente-texto);
}
.giros-intro {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 2rem;
  align-items: end;
  max-width: 1360px;
  margin-inline: auto;
  padding: clamp(88px, 10vw, 152px) ${MARGEN} clamp(40px, 5vw, 72px);
}
.giros-titulo {
  margin: 0;
  font-family: var(--fuente-titulos);
  font-size: clamp(2.5rem, 1.5rem + 3vw, 4.25rem);
  font-weight: 560;
  line-height: 1;
  letter-spacing: -0.018em;
  text-wrap: balance;
}
.giros-bajada {
  justify-self: end;
  max-width: 32ch;
  margin: 0;
  font-size: 1.375rem;
  line-height: 1.45;
  color: var(--texto-sobre-estudio-secundario);
  text-wrap: pretty;
}
.giros-centinela {
  display: none;
}
.giros-escena {
  max-width: 1360px;
  margin-inline: auto;
  padding-inline: ${MARGEN};
}
.giros-lista {
  display: grid;
  grid-template-columns: repeat(var(--pasos), minmax(0, 1fr));
  gap: clamp(16px, 2vw, 32px);
  margin: 0;
  padding: 0;
  list-style: none;
}
.giros-ventana {
  position: relative;
  overflow: clip;
  aspect-ratio: 3 / 4;
  border-radius: var(--radio-lg, 20px);
  background: var(--estudio-luz);
}
.giros-marco,
.giros-marco-dentro {
  position: absolute;
  inset: 0;
}
.giros-marco {
  overflow: clip;
}
.giros-marco-dentro .giro {
  position: absolute;
  inset: 0;
  aspect-ratio: auto;
}
.giros-marco-dentro img,
.giros-marco-dentro video {
  object-position: 50% 42%;
}
.giros-texto {
  padding-top: 1.1rem;
}
.giros-casa {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--texto-sobre-estudio-secundario);
}
.giros-nombre {
  margin: 0.15rem 0 0;
  font-family: var(--fuente-titulos);
  font-size: 1.375rem;
  font-weight: 560;
  line-height: 1.12;
  letter-spacing: -0.012em;
  text-wrap: balance;
}
.giros-mascara,
.giros-nombre-dentro {
  display: block;
}
.giros-notas {
  display: flex;
  flex-wrap: wrap;
  margin: 0.5rem 0 0;
  padding: 0;
  list-style: none;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--texto-sobre-estudio-secundario);
}
.giros-notas li + li::before {
  content: ",";
  margin-right: 0.3em;
}
/* El CMS guarda las notas en minúscula: cada una empieza en mayúscula, como en la vitrina y la ficha. */
.giros-notas li::first-letter {
  text-transform: uppercase;
}
.giros-cuando {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--texto-sobre-estudio-tenue);
}
.giros-cuando::first-letter {
  text-transform: uppercase;
}
.giros-cuando [data-separador]::before {
  content: "·";
}
.giros-precio {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  margin: 0.6rem 0 0;
}
.giros-presentacion {
  font-size: 0.9375rem;
  color: var(--texto-sobre-estudio-secundario);
}
.giros-presentacion::first-letter {
  text-transform: uppercase;
}
.giros-precio [data-precio] {
  font-size: 1.5rem;
  line-height: 1.1;
}
.giros-acciones {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin-top: 0.9rem;
}
.giros-ficha {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55em;
  min-height: 44px;
  padding: 0.6em 1.05em;
  border-radius: var(--radio-pill, 999px);
  background: var(--texto-sobre-estudio);
  color: var(--estudio);
  font-size: 0.9375rem;
  font-weight: 580;
  text-decoration: none;
}
.giros-ficha:hover {
  background: var(--texto-sobre-estudio-secundario);
}
.giros-ficha:focus-visible,
.giros-indice button:focus-visible,
.giros-acciones .giro-control:focus-visible {
  outline: 2px solid var(--texto-sobre-estudio);
  outline-offset: 3px;
}
.giros-acciones .giro-control {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--texto-sobre-estudio);
}
@media ${MOVIL} {
  .giros-intro {
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }
  .giros-bajada {
    justify-self: start;
  }
  .giros[data-modo="fila"] .giros-lista {
    grid-auto-flow: column;
    grid-template-columns: none;
    grid-auto-columns: 80vw;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    margin-inline: calc(${MARGEN} * -1);
    padding: 0 ${MARGEN} 0.5rem;
    scroll-padding-inline: ${MARGEN};
  }
  .giros[data-modo="fila"] .giros-paso {
    scroll-snap-align: start;
  }
}
${PISTA} {
  padding-bottom: 0;
}
${PISTA} .giros-pista {
  position: relative;
  height: calc(var(--pasos) * 105svh);
  view-timeline: --giros block;
}
${PISTA} .giros-centinela {
  display: block;
  position: absolute;
  left: 0;
  top: calc(50svh + (100% - 100svh) * var(--i) / var(--pasos));
  width: 1px;
  height: calc((100% - 100svh) / var(--pasos));
  pointer-events: none;
}
${PISTA} .giros-escena {
  --alto-del-indice: 6.5rem;
  position: sticky;
  top: 0;
  overflow: clip;
  max-width: none;
  height: 100svh;
  margin: 0;
  padding: 0;
}
${PISTA} .giros-lista {
  display: block;
  position: absolute;
  inset: 0;
}
${PISTA} .giros-paso {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
${PISTA} .giros-paso[data-estado="activo"] {
  z-index: 2;
  pointer-events: auto;
}
${PISTA} .giros-paso[data-estado="despues"] {
  z-index: 3;
}
${PISTA} .giros-ventana {
  position: absolute;
  top: ${CABECERA};
  bottom: 0;
  left: 0;
  width: 46vw;
  aspect-ratio: auto;
  border-radius: 0;
  background: none;
}
${PISTA} [data-estado="despues"] .giros-marco {
  translate: 0 100%;
}
${PISTA} [data-estado="despues"] .giros-marco-dentro {
  translate: 0 -100%;
  scale: 1.16;
}
${PISTA} [data-estado="antes"] .giros-marco {
  translate: 0 -22%;
}
${PISTA} [data-estado="antes"] .giros-marco-dentro {
  scale: 1.04;
}
${PISTA} .giros-texto {
  display: flex;
  flex-direction: column;
  position: absolute;
  top: calc(${CABECERA} + 24px);
  bottom: calc(var(--alto-del-indice) + ${INDICE_ABAJO} + 24px);
  left: ${DESPUES_DEL_GIRO};
  right: ${BORDE_DERECHO};
  max-width: 40rem;
  padding: 0;
}
${PISTA} .giros-texto::before,
${PISTA} .giros-texto::after {
  content: "";
  flex: 3 1 0;
}
${PISTA} .giros-texto::after {
  flex-grow: 2;
}
${PISTA} .giros-paso:not([data-estado="activo"]) .giros-lt {
  opacity: 0;
  translate: 0 -12px;
}
${PISTA} .giros-paso[data-estado="despues"] .giros-lt {
  translate: 0 24px;
}
${PISTA} .giros-mascara {
  overflow: clip;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}
${PISTA} .giros-paso:not([data-estado="activo"]) .giros-nombre-dentro {
  translate: 0 125%;
}
${PISTA} .giros-paso[data-estado="antes"] .giros-nombre-dentro {
  translate: 0 -125%;
}
${PISTA} .giros-casa {
  font-size: 1.375rem;
}
${PISTA} .giros-nombre {
  margin-top: 0.35rem;
  font-size: clamp(2.25rem, 1rem + 3.6vw, 5rem);
  font-weight: 600;
  line-height: 0.98;
  letter-spacing: -0.02em;
}
${PISTA} .giros-notas {
  display: grid;
  margin-top: 1.75rem;
  border-top: 1px solid var(--borde-sobre-estudio);
  font-size: 1.375rem;
  color: var(--texto-sobre-estudio);
}
${PISTA} .giros-notas li {
  padding-block: 0.55rem;
  border-bottom: 1px solid var(--borde-sobre-estudio);
}
${PISTA} .giros-notas li + li::before {
  content: none;
}
${PISTA} .giros-cuando {
  margin-top: 0.9rem;
  font-size: 1.0625rem;
}
${PISTA} .giros-precio {
  margin-top: 1.25rem;
}
${PISTA} .giros-presentacion {
  font-size: 1.0625rem;
}
${PISTA} .giros-precio [data-precio] {
  font-size: clamp(2rem, 1.5rem + 1.4vw, 3rem);
  line-height: 1;
}
${PISTA} .giros-acciones {
  margin-top: 1.5rem;
}
${PISTA} .giros-ficha {
  min-height: 48px;
  font-size: 1.0625rem;
}
.giros-indice {
  display: flex;
  flex-wrap: wrap;
  gap: 0 clamp(10px, 1.4vw, 32px);
  position: absolute;
  z-index: 4;
  bottom: ${INDICE_ABAJO};
  left: ${DESPUES_DEL_GIRO};
  right: ${BORDE_DERECHO};
  padding-top: 0.9rem;
}
.giros-indice button {
  box-sizing: border-box;
  min-height: 44px;
  padding: 0.35rem 0;
  border: 0;
  background: none;
  color: var(--texto-sobre-estudio-tenue);
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
}
.giros-indice button:hover,
.giros-indice button[aria-current="true"] {
  color: var(--texto-sobre-estudio);
}
.giros-indice button[aria-current="true"] {
  font-weight: 650;
}
.giros-riel {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  overflow: clip;
  height: 1px;
  background: var(--borde-sobre-estudio);
}
.giros-riel span {
  position: absolute;
  inset: 0;
  background: var(--texto-sobre-estudio);
  transform-origin: 0 50%;
  scale: var(--avance, 0) 1;
}
@media (min-width: ${ANCHO_DEL_GIRO_GRANDE}px) and (max-width: 1279px) {
  .giros-indice {
    gap: 0 0.9rem;
  }
  .giros-indice button {
    font-size: 0.875rem;
  }
}
@media (min-width: ${ANCHO_DEL_GIRO_GRANDE}px) and (max-height: 780px) {
  ${PISTA} .giros-casa {
    font-size: 1.0625rem;
  }
  ${PISTA} .giros-nombre {
    font-size: clamp(2rem, 1rem + 2.6vw, 3.5rem);
  }
  ${PISTA} .giros-notas {
    display: flex;
    margin-top: 0.75rem;
    border: 0;
    font-size: 1.0625rem;
    color: var(--texto-sobre-estudio-secundario);
  }
  ${PISTA} .giros-notas li {
    padding: 0;
    border: 0;
  }
  ${PISTA} .giros-notas li + li::before {
    content: ",";
  }
  ${PISTA} .giros-cuando {
    margin-top: 0.4rem;
  }
  ${PISTA} .giros-precio {
    margin-top: 0.9rem;
  }
  ${PISTA} .giros-acciones {
    margin-top: 1rem;
  }
  .giros-indice button {
    min-height: 40px;
  }
}
@media ${MOVIL} {
  ${PISTA} .giros-ventana {
    top: ${CABECERA_MOVIL};
    right: 0;
    bottom: auto;
    width: auto;
    height: 54svh;
  }
  ${PISTA} .giros-texto {
    display: block;
    top: calc(${CABECERA_MOVIL} + 54svh + 18px);
    bottom: auto;
    left: ${MARGEN};
    right: ${MARGEN};
    max-width: none;
  }
  ${PISTA} .giros-casa {
    font-size: 0.9375rem;
  }
  ${PISTA} .giros-nombre {
    margin-top: 0.1rem;
    font-size: clamp(2rem, 1.4rem + 3vw, 2.5rem);
  }
  ${PISTA} .giros-notas {
    display: flex;
    margin-top: 0.5rem;
    border: 0;
    font-size: 1.0625rem;
    color: var(--texto-sobre-estudio-secundario);
  }
  ${PISTA} .giros-notas li {
    padding: 0;
    border: 0;
  }
  ${PISTA} .giros-notas li + li::before {
    content: ",";
  }
  ${PISTA} .giros-cuando {
    display: none;
  }
  ${PISTA} .giros-precio {
    margin-top: 0.5rem;
  }
  ${PISTA} .giros-presentacion {
    font-size: 0.9375rem;
  }
  ${PISTA} .giros-precio [data-precio] {
    font-size: 1.75rem;
  }
  ${PISTA} .giros-acciones {
    margin-top: 0.75rem;
  }
  ${PISTA} .giros-ficha {
    min-height: 44px;
    font-size: 0.9375rem;
  }
  .giros-indice {
    top: calc(${CABECERA_MOVIL} + 54svh);
    right: 0;
    bottom: auto;
    left: 0;
    padding: 0;
  }
  .giros-indice button {
    position: absolute;
    width: 1px;
    height: 1px;
    min-height: 0;
    margin: -1px;
    padding: 0;
    overflow: clip;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .giros-indice:focus-within {
    gap: 0 1rem;
    padding: 0.25rem ${MARGEN} 0.5rem;
    background: var(--estudio);
  }
  .giros-indice:focus-within button {
    position: static;
    width: auto;
    height: auto;
    min-height: 44px;
    margin: 0;
    padding: 0.35rem 0;
    clip-path: none;
  }
}
@media ${CON_MOVIMIENTO} {
  ${PISTA} .giros-marco,
  ${PISTA} .giros-marco-dentro {
    transition: translate 1.15s ${EXPO}, scale 1.6s ${EXPO};
  }
  ${PISTA} .giros-lt {
    transition: opacity 0.3s ${EASE}, translate 0.3s ${EASE};
  }
  ${PISTA} .giros-nombre-dentro {
    transition: translate 0.35s ${EASE};
  }
  ${PISTA} .giros-paso[data-estado="activo"] .giros-lt {
    transition: opacity 0.7s ${EASE} calc(0.32s + var(--d, 0) * 70ms), translate 0.9s ${EXPO} calc(0.32s + var(--d, 0) * 70ms);
  }
  ${PISTA} .giros-paso[data-estado="activo"] .giros-nombre-dentro {
    transition: translate 1s ${EXPO} 0.36s;
  }
  .giros-ficha .ph {
    transition: translate 0.25s ${EASE};
  }
  .giros-ficha:hover .ph {
    translate: 0.2em 0;
  }
  .giros-riel span {
    transition: scale 0.6s ${EXPO};
  }
  @supports ((animation-timeline: scroll()) and (animation-range: 0% 100%)) {
    ${PISTA} .giros-riel span {
      transition: none;
      animation: giros-llenar linear both;
      animation-timeline: --giros;
      animation-range: contain 0% contain 100%;
    }
  }
}
@keyframes giros-llenar {
  from {
    scale: 0 1;
  }
  to {
    scale: 1 1;
  }
}`;
