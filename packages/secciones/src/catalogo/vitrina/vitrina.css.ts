import { CON_MOVIMIENTO } from "../../movimiento/consultas";

/*
 * La hoja del catálogo «vitrina» (tarea 10 del rediseño de los sitios, la sección «Los perfumes» de la maqueta `direccion-a-v5.html`),
 * como texto: el paquete no importa CSS y React 19 la sube al `<head>` una sola vez por página. Solo pide tokens del catálogo y del
 * sitio; las fuentes van en línea en cada componente (la guarda de las fuentes no deja nombrarlas en una hoja de esta carpeta).
 *
 * - **El encabezado**: el título y la bajada a la izquierda y la etiqueta del decant a la derecha, alineados abajo; en el celular, uno
 *   debajo del otro. La etiqueta va apenas girada (-2°) y se endereza al pasar el puntero.
 * - **Los filtros**: «Todos» a la izquierda, un grupo por fila con su nombre y el contador abajo a la derecha, entre dos filetes. Cada valor es una ficha con borde; la
 *   elegida, llena en el acento. En el celular, «Todos» ocupa la fila entera y el nombre de cada grupo va arriba de sus fichas.
 * - **La grilla**: cinco columnas, cuatro desde 1100 px y dos en el celular. Cada tarjeta es la foto en su pozo (3:4), la casa, el
 *   nombre (el enlace, estirado sobre toda la tarjeta), las notas, el precio y «Ver la ficha». La celda de ayuda ocupa dos columnas
 *   desde 1100 px y la fila entera en el celular.
 *
 * Todo lo que se mueve vive dentro de `CON_MOVIMIENTO` y de `data-se-mueve`, que el servidor no pone con el estilo `sin-animacion`: con
 * menos movimiento no hay nada que cancelar. Solo `transform` (`scale`, `translate`, `rotate`) y `opacity`, con las curvas de la maqueta
 * (L1 del preflight); el cambio de color de las fichas y de «Ver la ficha» no mueve nada. El acercamiento y la foto del decant van solo
 * con un puntero que puede pasar por encima (`hover: hover`). Las tarjetas suben al entrar con `view()` donde hay líneas de tiempo de
 * scroll; donde no, se ven quietas desde el principio.
 */

const MOVIL = "(max-width: 899px)";
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
const MUEVE = ".vitrina[data-se-mueve]";

export const ESTILO_DE_LA_VITRINA = `.vitrina {
  padding: clamp(88px, 10vw, 152px) clamp(20px, 5vw, 64px) clamp(64px, 8vw, 120px);
  background: var(--fondo);
  color: var(--texto);
}
.vitrina-cabeza {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 2rem 4rem;
  align-items: end;
}
.vitrina-titulo {
  margin: 0;
  font-size: clamp(2.5rem, 1.5rem + 3vw, 4.25rem);
  font-weight: 560;
  line-height: 1;
  letter-spacing: -0.018em;
  color: var(--acento-texto);
  text-wrap: balance;
}
.vitrina-bajada {
  margin: 1rem 0 0;
  max-width: 36ch;
  font-size: 1.375rem;
  line-height: 1.45;
  color: var(--texto-secundario);
  text-wrap: pretty;
}
.vitrina-etiqueta {
  display: grid;
  gap: 0.6rem;
  justify-items: start;
  margin: 0;
}
.vitrina-etiqueta-cuerpo {
  display: grid;
  grid-template-columns: auto auto;
  align-items: end;
  column-gap: 1.25rem;
  row-gap: 0.1rem;
  min-width: 16rem;
  padding: 0.9rem 1.1rem 1rem;
  border-radius: var(--radio-sm, 12px);
  background: var(--superficie);
  box-shadow: var(--sombra-card);
  rotate: -2deg;
}
.vitrina-etiqueta-numero {
  grid-row: span 3;
  font-size: 3.5rem;
  line-height: 0.85;
  letter-spacing: 0.01em;
  color: var(--acento-texto);
}
.vitrina-etiqueta-perfume {
  font-size: 1.0625rem;
  font-weight: 650;
  line-height: 1.1;
}
.vitrina-etiqueta-casa {
  font-size: 0.8125rem;
  font-stretch: 90%;
  color: var(--texto-secundario);
}
.vitrina-etiqueta-marca {
  font-size: 0.8125rem;
  font-weight: 620;
  color: var(--acento-texto);
}
.vitrina-gota {
  display: inline-block;
  width: 0.2em;
  height: 0.2em;
  margin-left: 0.06em;
  border-radius: 50%;
  background: var(--acento);
}
.vitrina-etiqueta figcaption {
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--texto-tenue);
}
.vitrina-filtros {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 0.75rem 1.5rem;
  align-items: start;
  margin-top: clamp(40px, 5vw, 64px);
  padding-block: 1.25rem;
  border-block: 1px solid var(--borde);
}
.vitrina-grupos {
  display: grid;
  gap: 0.6rem;
}
.vitrina-grupo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}
.vitrina-grupo-nombre {
  width: 5.5rem;
  font-size: 0.9375rem;
  font-weight: 520;
  color: var(--texto-secundario);
}
.vitrina-ficha {
  appearance: none;
  font: inherit;
  min-height: 44px;
  padding: 0.35em 0.9em;
  border: 1px solid var(--borde);
  border-radius: var(--radio-sm, 12px);
  background: transparent;
  font-size: 0.9375rem;
  font-weight: 520;
  color: var(--texto);
  cursor: pointer;
}
.vitrina-ficha[aria-pressed="true"] {
  border-color: var(--acento);
  background: var(--acento);
  color: var(--texto-sobre-acento);
}
.vitrina-ficha:focus-visible,
.vitrina-ayuda-boton a:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 3px;
}
/* El contador: abajo a la derecha de los filtros; en el celular, debajo de ellos. */
.vitrina-contador {
  align-self: end;
  justify-self: end;
  margin: 0;
  font-size: 0.9375rem;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  color: var(--texto-secundario);
}
.vitrina-grilla {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: clamp(40px, 4vw, 64px) clamp(16px, 2vw, 28px);
  margin: clamp(32px, 4vw, 56px) 0 0;
  padding: 0;
  list-style: none;
}
.vitrina-tarjeta {
  position: relative;
  margin: 0;
}
.vitrina-foto {
  position: relative;
  display: block;
  aspect-ratio: 3 / 4;
  overflow: clip;
  border-radius: var(--radio-lg, 20px);
  background: var(--fondo-alterno);
}
.vitrina-foto > img {
  position: absolute;
  inset: 0;
}
.vitrina-foto-decant {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
}
.vitrina-casa {
  margin: 0.6rem 0 0;
  font-size: 0.9375rem;
  color: var(--texto-secundario);
}
.vitrina-nombre {
  margin: 0;
  font-size: 1.1875rem;
  font-weight: 620;
  line-height: 1.25;
  letter-spacing: -0.005em;
}
.vitrina-enlace {
  color: inherit;
  text-decoration: none;
}
/*
  Toda la tarjeta abre la ficha: el enlace del nombre se estira sobre ella. El foco va en el nombre y, donde hay «:has()», se muda
  alrededor de la foto: sin «:has()», el nombre conserva su anillo (m1 de la revisión).
*/
.vitrina-enlace::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
}
.vitrina-enlace:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 3px;
}
@supports selector(:has(*)) {
  .vitrina-enlace:focus-visible {
    outline: none;
  }
  .vitrina-tarjeta:has(.vitrina-enlace:focus-visible) .vitrina-foto {
    outline: 2px solid var(--acento-texto);
    outline-offset: 3px;
  }
}
.vitrina-notas {
  margin: 0.15rem 0 0;
  font-size: 0.9375rem;
  color: var(--texto-secundario);
}
.vitrina-notas::first-letter {
  text-transform: uppercase;
}
.vitrina-precio {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.4em;
  margin: 0.45rem 0 0;
  font-weight: 620;
}
.vitrina-precio [data-precio-monto] {
  font-size: 1.375rem;
  color: var(--acento-texto);
}
.vitrina-precio [data-precio-desde],
.vitrina-tarjeta-presentacion {
  font-weight: 450;
  color: var(--texto-secundario);
}
.vitrina-ver {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0.55rem 0 0;
  padding-bottom: 0.1rem;
  border-bottom: 1px solid var(--borde);
  font-size: 0.9375rem;
  font-weight: 560;
  color: var(--texto);
}
.vitrina-ayuda {
  display: grid;
  align-self: start;
  gap: 0.9rem;
  padding-top: 0.25rem;
  border-top: 2px solid var(--acento);
}
.vitrina-ayuda-titulo {
  margin: 0.75rem 0 0;
  font-size: 1.625rem;
  line-height: 1.12;
  color: var(--acento-texto);
  text-wrap: balance;
}
.vitrina-ayuda-texto {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.55;
  color: var(--texto-secundario);
  text-wrap: pretty;
}
/* El botón de la ayuda es el de borde de la maqueta: el acento del texto sobre nada, y lleno al pasar el puntero. */
.vitrina-ayuda-boton {
  justify-self: start;
  --boton-secundario-fondo: transparent;
  --boton-secundario-borde: var(--acento-texto);
  --texto-secundario: var(--acento-texto);
}
/* Lo que cambia al pasar el puntero, solo donde hay uno que pasa por encima: con el dedo no queda pegado (m2 de la revisión). */
@media (hover: hover) {
  .vitrina-etiqueta:hover .vitrina-etiqueta-cuerpo {
    rotate: 0deg;
  }
  .vitrina-ficha:hover {
    border-color: var(--acento);
  }
  .vitrina-ayuda-boton:hover {
    --boton-secundario-fondo: var(--acento-texto);
    --texto-secundario: var(--texto-sobre-acento);
  }
  .vitrina-tarjeta:hover .vitrina-foto-decant[data-lista] {
    opacity: 1;
  }
  .vitrina-tarjeta:hover .vitrina-ver {
    border-color: var(--acento-texto);
    color: var(--acento-texto);
  }
}
@media (max-width: 1100px) {
  .vitrina-grilla {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .vitrina-ayuda {
    grid-column: span 2;
  }
}
@media ${MOVIL} {
  .vitrina-cabeza,
  .vitrina-filtros {
    grid-template-columns: 1fr;
  }
  .vitrina-cabeza {
    gap: 1.75rem;
  }
  .vitrina-grupo-nombre {
    width: 100%;
  }
  .vitrina-contador {
    justify-self: start;
  }
  .vitrina-grilla {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 36px 14px;
  }
  .vitrina-ayuda {
    grid-column: 1 / -1;
  }
}
@media ${CON_MOVIMIENTO} {
  ${MUEVE} .vitrina-etiqueta-cuerpo {
    transition: rotate 0.5s ${EXPO};
  }
  ${MUEVE} .vitrina-ficha {
    transition: background-color 0.18s ${EASE}, border-color 0.18s ${EASE}, color 0.18s ${EASE}, scale 0.14s ${EASE};
  }
  ${MUEVE} .vitrina-ficha:active {
    scale: 0.95;
  }
  ${MUEVE} .vitrina-foto {
    transition: scale 0.2s ${EASE};
  }
  ${MUEVE} .vitrina-foto img {
    transition: scale 0.9s ${EXPO}, opacity 0.5s ${EASE};
  }
  ${MUEVE} .vitrina-tarjeta:active .vitrina-foto {
    scale: 0.975;
  }
  ${MUEVE} .vitrina-ver {
    transition: border-color 0.2s ${EASE}, color 0.2s ${EASE};
  }
  ${MUEVE} .vitrina-ver i {
    transition: translate 0.3s ${EXPO};
  }
  @media (hover: hover) {
    ${MUEVE} .vitrina-tarjeta:hover .vitrina-foto img {
      scale: 1.05;
    }
    ${MUEVE} .vitrina-tarjeta:hover .vitrina-ver i {
      translate: 3px 0;
    }
  }
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    ${MUEVE} .vitrina-grilla > li {
      animation: vitrina-subir auto linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 70%;
    }
  }
}
@keyframes vitrina-subir {
  from {
    opacity: 0;
    translate: 0 36px;
  }
}`;
