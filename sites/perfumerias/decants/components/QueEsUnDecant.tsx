import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDe } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { hayArchivo } from "@axs/secciones/acciones";
import { BotonDeAccion, ImagenOSilueta } from "@axs/secciones/basicos";
import type { CSSProperties, ReactNode } from "react";
import { ANCHO, BOTON_QUE_SE_ACHICA, cajaDeLaSeccion, hayTexto, idDelTitulo } from "./partesDeSeccion";

type SeccionDeQueEs = SeccionDe<"decantsQueEs">;
type Medida = SeccionDeQueEs["medidas"][number];

/**
 * La hoja de «Qué es un decant» (la sección de la maqueta aprobada `direccion-a-v5.html`). Va acá porque los estilos en línea no
 * admiten consultas de medios, y el paquete de las secciones no importa CSS: React 19 sube este `<style>` al `<head>` una sola vez por
 * página (`href` + `precedence`).
 *
 * - **Con foto**: dos columnas desde 900 px, el texto a la izquierda (6 partes) y la foto 4:5 a la derecha (5); debajo, una sola, con la
 *   foto arriba. **En el documento va primero el texto**, también en escritorio: la primera vez que aparece «decant» se explica (sección
 *   15 del diseño), y el `alt` y la leyenda de la foto, que lo nombran, no pueden leerse antes que el título y la explicación. La foto
 *   pasa arriba en el celular con `order` (no es interactiva: el orden del teclado, que sigue al documento, no cambia).
 * - **La foto** vive en su caja de 4:5 desde antes de llegar (una foto en diferido no mueve lo que viene abajo) y se acerca al entrar,
 *   de 1,12 a 1, con la línea de tiempo `view()`. La caja recorta con `overflow: clip` y no con `hidden`: `hidden` la vuelve el scroller
 *   más cercano de la foto, `view()` la mide dentro de ella (siempre entera) y la foto nunca se acerca (D22 del rediseño). Donde el
 *   navegador no tiene líneas de tiempo, o con menos movimiento pedido, queda quieta y entera. Solo cambia `scale`. El estilo
 *   `sin-animacion` lo apaga la hoja del sitio.
 * - **Las medidas** son una lista de definiciones bajo un filete: la cifra grande y su rótulo. La del frasco cerrado va en el color
 *   del texto secundario, para que no compita con las de los decants.
 * - **El botón** es de borde, en el acento del texto, y se llena al pasar el puntero (solo donde hay uno que pasa por encima).
 * - Sin foto en esta variante (archivo que ya no está): el texto solo, en una columna de lectura.
 */
const HOJA = `.que-es-con-foto {
  display: grid;
  grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
  gap: clamp(32px, 6vw, 112px);
  align-items: center;
}
.que-es-sin-foto {
  max-width: 680px;
}
.que-es-texto {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.que-es-texto[data-centrado] {
  align-items: center;
  text-align: center;
}
.que-es-medidas {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 20px clamp(20px, 3vw, 48px);
  align-self: stretch;
  margin: 2rem 0 0;
  padding: 1.25rem 0 0;
  border-top: 1px solid var(--borde);
}
[data-centrado] .que-es-medidas {
  justify-content: center;
  align-self: center;
  width: 100%;
  max-width: 680px;
}
.que-es-medida {
  display: grid;
  gap: 0.2rem;
  margin: 0;
}
.que-es-medida dt {
  font-size: clamp(2.25rem, 1.6rem + 2vw, 3.5rem);
  line-height: 0.9;
  color: var(--acento-texto);
}
.que-es-medida dd {
  margin: 0;
  font-size: var(--tamano-sm);
  color: var(--texto-secundario);
}
.que-es-medida[data-medida-frasco] dt {
  color: var(--texto-secundario);
}
.que-es-boton {
  --sombra-acento: none;
  --boton-secundario-fondo: transparent;
  --boton-secundario-borde: var(--acento-texto);
  --texto-secundario: var(--acento-texto);
  margin-top: 2.25rem;
}
@media (hover: hover) {
  .que-es-boton:hover {
    --boton-secundario-fondo: var(--acento-texto);
    --texto-secundario: var(--texto-sobre-acento);
  }
}
.que-es-foto {
  margin: 0;
  min-width: 0;
}
.que-es-caja {
  position: relative;
  aspect-ratio: 4 / 5;
  border-radius: var(--radio-lg);
  overflow: clip;
  background: var(--superficie);
}
.que-es-imagen {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
@media (max-width: 899px) {
  .que-es-con-foto {
    grid-template-columns: minmax(0, 1fr);
  }
  .que-es-foto {
    order: -1;
    max-width: 560px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    .que-es-imagen {
      animation: que-es-acercar auto linear both;
      animation-timeline: view();
      animation-range: entry 0% cover 45%;
    }
  }
}
@media (prefers-reduced-motion: reduce) {
  .que-es-imagen {
    animation: none;
  }
}
@keyframes que-es-acercar {
  from {
    scale: 1.12;
  }
}`;

function Hoja(): ReactNode {
  return (
    <style href="axs-que-es-un-decant" precedence="default">
      {HOJA}
    </style>
  );
}

/** El título de la sección, chico: la explicación grande es lo que se lee. Es el `<h2>` que nombra a la sección, en la fuente del texto. */
const TITULO_CHICO: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-texto)",
  fontWeight: 620,
  fontSize: "var(--tamano-lg)",
  lineHeight: 1.3,
  letterSpacing: 0,
  color: "var(--acento-texto)",
  textWrap: "balance",
};

/** La explicación, a tamaño de cita, en la fuente de títulos. */
const EXPLICACION: CSSProperties = {
  margin: "1.25rem 0 0",
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 430,
  letterSpacing: "-.008em",
  color: "var(--texto)",
  textWrap: "pretty",
};

const FRASCO: CSSProperties = { margin: "1.5rem 0 0", fontSize: "var(--tamano-lg)", lineHeight: 1.45, color: "var(--texto-secundario)", textWrap: "pretty" };

/** La posición de la medida del frasco cerrado: la tercera de las tres de la maqueta (5 ml, 10 ml y el frasco). */
const TERCERA = 2;

/**
 * Las medidas, de a una: la cifra (`data-cifra`, que el sitio dibuja angosta y gruesa, como la etiqueta de un decant) y su rótulo. La
 * del frasco cerrado es la tercera, la que el cliente saca si no vende el frasco: no es de un decant y se dibuja en otro color. Sin
 * medidas no hay lista.
 */
function Medidas({ medidas }: { medidas: readonly Medida[] }): ReactNode {
  if (medidas.length === 0) return null;
  return (
    <dl className="que-es-medidas" data-medidas="">
      {medidas.map((medida, posicion) => (
        <div key={posicion} className="que-es-medida" {...(posicion === TERCERA ? { "data-medida-frasco": "" } : {})}>
          <dt data-cifra="">{medida.cifra}</dt>
          <dd>{medida.rotulo}</dd>
        </div>
      ))}
    </dl>
  );
}

/** El texto de la sección: título, explicación, medidas, la línea del frasco y el botón. Lo que no llegó no deja su lugar. */
function Texto({ seccion, ajustes, centrado = false }: PropiedadesDeSeccion<SeccionDeQueEs> & { centrado?: boolean }): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  return (
    <div className="que-es-texto" {...(centrado ? { "data-centrado": "" } : {})}>
      <h2 id={idDelTitulo(ancla)} style={TITULO_CHICO}>
        {seccion.titulo}
      </h2>
      <p
        data-explicacion=""
        style={{
          ...EXPLICACION,
          ...(centrado
            ? { fontSize: "clamp(28px,4.2vw,50px)", lineHeight: 1.16, textAlign: "center", maxWidth: "32ch" }
            : { fontSize: "var(--tamano-xl)", lineHeight: 1.28, maxWidth: "24ch" }),
        }}
      >
        {seccion.explicacion}
      </p>
      <Medidas medidas={seccion.medidas} />
      {hayTexto(seccion.frasco) ? (
        <p data-frasco="" style={{ ...FRASCO, maxWidth: centrado ? "42ch" : "40ch" }}>
          {seccion.frasco}
        </p>
      ) : null}
      {seccion.boton === null ? null : (
        <div className="que-es-boton">
          <BotonDeAccion boton={seccion.boton} ajustes={ajustes} variante="secundario" estilo={BOTON_QUE_SE_ACHICA} />
        </div>
      )}
    </div>
  );
}

/**
 * «Qué es un decant» con la foto de la botella y el decant (sección 8.1): el texto a un lado y la foto 4:5 del otro. En el celular, la
 * foto arriba. La leyenda, si el cliente escribió una, va debajo de la foto, fuera de su caja. La sección no escribe la leyenda de las
 * fotos ilustrativas: la foto de una sección no trae esa marca en el contrato (la regla de publicación decide dónde se acepta una) y
 * decants no la muestra en ninguna sección (D8 del rediseño).
 *
 * Sin foto en la vista previa (`null`), la silueta guarda el lugar; con un archivo que ya no está, la figura sale entera y el texto
 * queda solo. No hay nada que hidratar: es un componente de servidor y se ve entero sin JavaScript.
 */
export function FotoYExplicacion({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeQueEs>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  const hayFigura = seccion.imagen === null || hayArchivo(seccion.imagen);
  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={cajaDeLaSeccion(undefined, "clamp(88px,11vw,168px)")}>
      <Hoja />
      <div style={ANCHO}>
        <div className={hayFigura ? "que-es-con-foto" : "que-es-sin-foto"}>
          <Texto seccion={seccion} ajustes={ajustes} />
          {hayFigura ? (
            <figure className="que-es-foto">
              <div data-foto="" className="que-es-caja">
                {seccion.imagen === null ? (
                  <ImagenOSilueta medio={null} forma="retrato" motivo="foto" recorte />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className="que-es-imagen"
                    src={seccion.imagen.url}
                    alt={seccion.imagen.textoAlternativo}
                    sizes="(min-width: 900px) 42vw, 100vw"
                    loading="lazy"
                    decoding="async"
                  />
                )}
              </div>
              {hayTexto(seccion.leyenda) ? (
                <figcaption style={{ margin: "12px 0 0", fontSize: 14, lineHeight: 1.45, color: "var(--texto-tenue)", textWrap: "pretty" }}>{seccion.leyenda}</figcaption>
              ) : null}
            </figure>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * «Qué es un decant» sin foto (sección 8.1), la variante de partida mientras no haya fotos reales: el título chico arriba, la
 * explicación grande en la fuente de títulos, centrada en una columna de unos 32 caracteres, las medidas y la línea del frasco debajo.
 * Aunque el contrato trajera una foto, esta variante no la dibuja.
 */
export function Definicion({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeQueEs>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={cajaDeLaSeccion()}>
      <Hoja />
      <div style={ANCHO}>
        <Texto seccion={seccion} ajustes={ajustes} centrado />
      </div>
    </section>
  );
}
