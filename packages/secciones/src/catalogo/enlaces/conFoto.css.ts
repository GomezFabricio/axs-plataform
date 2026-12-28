import { CON_MOVIMIENTO, MENOS_MOVIMIENTO } from "../../movimiento/consultas";

/*
 * La hoja de los enlaces con foto (tarea 12 del rediseño de los sitios, la sección «Escribinos.» de la maqueta `direccion-a-v5.html`),
 * como texto: el paquete no importa CSS y React 19 la sube al `<head>` una sola vez por página. Solo pide tokens del catálogo; las
 * fuentes van en línea en el componente (la guarda de las fuentes no deja nombrarlas en una hoja de esta carpeta).
 *
 * - **El texto** a la izquierda (el título grande en el acento del texto, la bajada en la fuente de títulos y los botones) y **la foto**
 *   a la derecha, en dos columnas desde 900 px (1,2 y 0,8); debajo, una sola, con la foto después del texto.
 * - **La foto** (con `overflow: clip` y no `hidden`: `hidden` vuelve a la caja el scroller más cercano y `view()` mediría la foto dentro de
 *   ella, siempre entera, y nunca se acercaría) vive en su caja de 4:5 (con un tope de 640 px de alto) desde antes de llegar: una foto en diferido no mueve lo que viene
 *   abajo. Se acerca al entrar, de 1,12 a 1, con la línea de tiempo `view()`; donde el navegador no la tiene, o con menos movimiento
 *   pedido, queda quieta y entera. Solo cambia `scale` (y `opacity`, si algún día hace falta): nunca una propiedad de layout. El
 *   estilo `sin-animacion` lo apaga la hoja del sitio, como todo lo que se anima (`[data-movimiento="sin-animacion"]`, cada sitio dice
 *   sus reglas): la sección no repite ese selector, que por lo demás no distingue qué proveedor de movimiento es el más cercano.
 * - **Los botones** (`BotonDeAccion` grande, sin la sombra del acento, como en la maqueta): el primero lleno y los demás de borde, en el acento del texto sobre la superficie, que se
 *   llenan al pasar el puntero (solo donde hay uno que pasa por encima).
 */

const MOVIL = "(max-width: 899px)";

export const ESTILO_DE_LOS_ENLACES_CON_FOTO = `.enlaces-foto {
  padding: clamp(64px, 8vw, 120px) clamp(20px, 5vw, 64px) clamp(88px, 10vw, 152px);
  background: var(--fondo);
  color: var(--texto);
}
.enlaces-foto-contenido {
  max-width: 1232px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
  gap: clamp(32px, 6vw, 96px);
  align-items: center;
}
.enlaces-foto-contenido[data-sin-foto] {
  grid-template-columns: minmax(0, 1fr);
}
.enlaces-foto-titulo {
  margin: 0;
  font-size: clamp(3rem, 2rem + 4vw, 5.5rem);
  font-weight: 560;
  line-height: 0.98;
  letter-spacing: -0.012em;
  color: var(--acento-texto);
  text-wrap: balance;
  overflow-wrap: break-word;
}
[data-titulo-largo] .enlaces-foto-titulo {
  font-size: clamp(2rem, 1.4rem + 2.6vw, 3.5rem);
  line-height: 1.05;
}
.enlaces-foto-bajada {
  margin: 0.75rem 0 0;
  max-width: 28ch;
  font-size: clamp(1.625rem, 1.15rem + 1.5vw, 2.375rem);
  line-height: 1.2;
  color: var(--texto-secundario);
  text-wrap: pretty;
  overflow-wrap: break-word;
}
[data-bajada-larga] .enlaces-foto-bajada {
  max-width: 40ch;
  font-size: clamp(1.125rem, 1rem + 0.6vw, 1.5rem);
  line-height: 1.45;
}
.enlaces-foto-acciones {
  --sombra-acento: none;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 2.25rem 0 0;
  padding: 0;
  list-style: none;
}
.enlaces-foto-acciones > li {
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Los botones de borde: el acento del texto sobre nada, y llenos al pasar el puntero, como el de la ayuda de la vitrina. */
.enlaces-foto-secundario {
  --boton-secundario-fondo: transparent;
  --boton-secundario-borde: var(--acento-texto);
  --texto-secundario: var(--acento-texto);
}
@media (hover: hover) {
  .enlaces-foto-secundario:hover {
    --boton-secundario-fondo: var(--acento-texto);
    --texto-secundario: var(--texto-sobre-acento);
  }
}
.enlaces-foto-figura {
  margin: 0;
  min-width: 0;
  aspect-ratio: 4 / 5;
  max-height: 640px;
  overflow: clip;
  border-radius: var(--radio-lg, 20px);
}
.enlaces-foto-imagen {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
@media ${MOVIL} {
  .enlaces-foto-contenido {
    grid-template-columns: minmax(0, 1fr);
  }
  .enlaces-foto-figura {
    max-height: none;
  }
}
@media ${CON_MOVIMIENTO} {
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    .enlaces-foto-imagen {
      animation: enlaces-foto-acercar auto linear both;
      animation-timeline: view();
      animation-range: entry 0% cover 45%;
    }
  }
}
@media ${MENOS_MOVIMIENTO} {
  .enlaces-foto-imagen {
    animation: none;
  }
}
@keyframes enlaces-foto-acercar {
  from {
    scale: 1.12;
  }
}`;
