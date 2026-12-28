import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDe } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { hayArchivo } from "@axs/secciones/acciones";
import { BotonDeAccion, ImagenOSilueta, Reveal } from "@axs/secciones/basicos";
import type { CSSProperties, ReactNode } from "react";
import { ANCHO, BOTON_QUE_SE_ACHICA, cajaDeLaSeccion, hayTexto, idDelTitulo } from "./partesDeSeccion";

type SeccionDeQueEs = SeccionDe<"decantsQueEs">;

/**
 * La hoja de «Qué es un decant». Va acá porque los estilos en línea no admiten consultas de medios, y el paquete de las secciones no
 * importa CSS: React 19 sube este `<style>` al `<head>` una sola vez por página (`href` + `precedence`).
 * - Con foto: dos columnas, la foto 4:5 a la izquierda y el texto a la derecha; debajo de 860 px una sola, con el texto arriba y la foto
 *   debajo, contenida, así no ocupa toda la pantalla del celular. **En el documento va primero el texto**, también en escritorio: la
 *   primera vez que aparece «decant» se explica (sección 15), y la leyenda y el `alt` de la foto, que lo nombran, no pueden leerse
 *   antes que el título y la explicación. La foto pasa a la izquierda en escritorio con `order` (no es interactiva: el orden del
 *   teclado, que sigue al documento, no cambia).
 * - Sin foto en esta variante (archivo que ya no está): el texto solo, en una columna de lectura.
 */
const HOJA = `.que-es-con-foto {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
  gap: clamp(32px, 6vw, 88px);
  align-items: center;
}
.que-es-sin-foto {
  max-width: 680px;
}
@media (min-width: 860px) {
  .que-es-foto {
    order: -1;
  }
}
@media (max-width: 859px) {
  .que-es-con-foto {
    grid-template-columns: minmax(0, 1fr);
  }
  .que-es-foto {
    max-width: 420px;
  }
}`;

function Hoja(): ReactNode {
  return (
    <style href="axs-que-es-un-decant" precedence="default">
      {HOJA}
    </style>
  );
}

/**
 * El título de la sección, chico: la explicación grande es lo que se lee. Es el encabezado de la sección (un `<h2>`, lo que nombra a
 * la sección) y no una etiqueta suelta: va en el acento del texto, sin mayúsculas ni espaciado de más.
 */
const TITULO_CHICO: CSSProperties = { margin: 0, fontWeight: 600, fontSize: 16, lineHeight: 1.3, color: "var(--acento-texto)", textWrap: "balance" };

/** La explicación, a tamaño de cita, en la fuente de títulos (que tiene un solo peso: el navegador no inventa una negrita). */
const EXPLICACION: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 400,
  letterSpacing: "-.01em",
  color: "var(--texto)",
  textWrap: "pretty",
};

const FRASCO: CSSProperties = { margin: 0, fontSize: "clamp(16px,1.5vw,18px)", lineHeight: 1.6, color: "var(--texto-secundario)", textWrap: "pretty" };

/**
 * «Qué es un decant» con la foto de la botella y el decant (sección 8.1): la foto 4:5 a un lado y, del otro, el título, la explicación
 * en la fuente de títulos, la línea del frasco en `--texto-secundario` y el botón. En el celular, el texto arriba y la foto debajo. La leyenda va debajo
 * de la foto, fuera de su caja. La foto puede ser una marcada como ilustrativa (D8 del rediseño), y no lleva la leyenda de las
 * ilustrativas: el sitio de decants no la muestra en ninguna sección.
 *
 * Sin foto en la vista previa (`null`), la silueta guarda el lugar; con un archivo que ya no está, la figura sale entera y el texto
 * queda solo.
 */
export function FotoYExplicacion({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeQueEs>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  const hayFigura = seccion.imagen === null || hayArchivo(seccion.imagen);
  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={cajaDeLaSeccion()}>
      <Hoja />
      <div style={ANCHO}>
        <div className={hayFigura ? "que-es-con-foto" : "que-es-sin-foto"}>
          <Reveal desplazamiento={14} duracion={0.7} style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 22 }}>
            <h2 id={idDelTitulo(ancla)} style={TITULO_CHICO}>
              {seccion.titulo}
            </h2>
            <p data-explicacion="" style={{ ...EXPLICACION, fontSize: "clamp(28px,3.2vw,40px)", lineHeight: 1.2 }}>
              {seccion.explicacion}
            </p>
            {hayTexto(seccion.frasco) ? (
              <p data-frasco="" style={{ ...FRASCO, maxWidth: "46ch" }}>
                {seccion.frasco}
              </p>
            ) : null}
            {seccion.boton === null ? null : (
              <div style={{ marginTop: 10 }}>
                <BotonDeAccion boton={seccion.boton} ajustes={ajustes} variante="principal" estilo={BOTON_QUE_SE_ACHICA} />
              </div>
            )}
          </Reveal>

          {hayFigura ? (
            <Reveal as="figure" desplazamiento={14} duracion={0.7} delay={0.08} className="que-es-foto" style={{ margin: 0, minWidth: 0 }}>
              <div
                data-foto=""
                style={{
                  position: "relative",
                  aspectRatio: "4 / 5",
                  borderRadius: "var(--radio-lg, 20px)",
                  // `clip` y no `hidden`: `hidden` vuelve la caja una de scroll y rompe lo `sticky` del lujo (`tests/sticky.test.tsx`).
                  overflow: "clip",
                  background: "var(--superficie)",
                  boxShadow: "var(--sombra-figura)",
                }}
              >
                <ImagenOSilueta medio={seccion.imagen} forma="retrato" motivo="foto" recorte carga="lazy" />
              </div>
              {hayTexto(seccion.leyenda) ? (
                <figcaption style={{ margin: "12px 0 0", fontSize: 14, lineHeight: 1.45, color: "var(--texto-tenue)", textWrap: "pretty" }}>{seccion.leyenda}</figcaption>
              ) : null}
            </Reveal>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * «Qué es un decant» sin foto (sección 8.1), la variante de partida mientras no haya fotos reales: el título chico arriba, la
 * explicación grande en la fuente de títulos, centrada en una columna de unos 32 caracteres, y la línea del frasco debajo. Aunque el
 * contrato trajera una foto, esta variante no la dibuja.
 */
export function Definicion({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeQueEs>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={cajaDeLaSeccion()}>
      <div style={ANCHO}>
        <Reveal desplazamiento={14} duracion={0.7} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, textAlign: "center" }}>
          <h2 id={idDelTitulo(ancla)} style={TITULO_CHICO}>
            {seccion.titulo}
          </h2>
          <p data-explicacion="" style={{ ...EXPLICACION, fontSize: "clamp(28px,4.2vw,50px)", lineHeight: 1.16, textAlign: "center", maxWidth: "32ch" }}>
            {seccion.explicacion}
          </p>
          {hayTexto(seccion.frasco) ? (
            <p data-frasco="" style={{ ...FRASCO, maxWidth: "42ch" }}>
              {seccion.frasco}
            </p>
          ) : null}
          {seccion.boton === null ? null : (
            <div style={{ marginTop: 10 }}>
              <BotonDeAccion boton={seccion.boton} ajustes={ajustes} variante="principal" estilo={BOTON_QUE_SE_ACHICA} />
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
