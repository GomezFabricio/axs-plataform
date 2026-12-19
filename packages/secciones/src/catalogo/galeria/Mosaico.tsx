import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeGaleria } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { Reveal } from "../../basicos/Reveal";
import { arregloDelMosaico, lugaresEnEscritorio, vaALoAnchoEnElCelular } from "./arreglo";
import { CAJA_DE_LA_FOTO, LEYENDA, SECCION, TITULO, fotosQueSeVen, tonoDeLaSilueta } from "./partes";

/*
 * La grilla del mosaico. En el celular, dos columnas que se llenan en orden, cada foto 4:5 y las que van a lo ancho 3:2.
 * Desde 720 px, tres columnas con filas de alto fijo: cada foto llena su lugar (lo pone `arreglo.ts`, en línea), y la foto
 * se recorta a él. La caja de la foto lleva `contain: size`: el alto natural de la imagen no agranda la fila. Con alguna leyenda, cada celda guarda el lugar de dos líneas debajo de la foto, tenga leyenda o no: así
 * los bordes de las fotos de una misma fila quedan alineados. El lugar en escritorio va en línea; el del celular lo pisa con
 * `!important` (los estilos en línea no admiten media queries). React sube este `<style>` al `<head>` una vez por página.
 */
const ESTILO = `.galeria-mosaico {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(10px, 1.4vw, 18px);
}
.galeria-celda {
  margin: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.galeria-mosaico .galeria-foto {
  aspect-ratio: 4 / 5;
}
.galeria-mosaico .galeria-celda-ancha .galeria-foto {
  aspect-ratio: 3 / 2;
}
.galeria-sin-leyenda {
  display: none;
}
@media (max-width: 719px) {
  .galeria-mosaico .galeria-celda {
    grid-column: auto / span 1 !important;
    grid-row: auto !important;
  }
  .galeria-mosaico .galeria-celda-ancha {
    grid-column: auto / span 2 !important;
  }
}
@media (min-width: 720px) {
  .galeria-mosaico {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-auto-rows: minmax(clamp(140px, 17vw, 240px), auto);
  }
  .galeria-mosaico .galeria-foto,
  .galeria-mosaico .galeria-celda-ancha .galeria-foto {
    aspect-ratio: auto;
    flex: 1 1 auto;
    min-height: 0;
    contain: size;
  }
  .galeria-mosaico[data-con-leyendas] figcaption,
  .galeria-mosaico[data-con-leyendas] .galeria-sin-leyenda {
    display: block;
    min-height: calc(2 * 1.45 * 14px + 10px);
    box-sizing: border-box;
  }
}`;

export function Mosaico({ seccion }: PropiedadesDeSeccion<SeccionDeGaleria>) {
  const fotos = fotosQueSeVen(seccion.fotos);
  const lugares = lugaresEnEscritorio(fotos.length);
  const conLeyendas = fotos.some((foto) => foto.leyenda !== null);
  return (
    <section id={anclaDe(seccion.tipo)} style={SECCION}>
      <style href="axs-galeria-mosaico" precedence="default">
        {ESTILO}
      </style>
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        {seccion.titulo === null ? null : (
          <Reveal desplazamiento={14} duracion={0.7} style={{ marginBottom: "clamp(28px,4vw,48px)" }}>
            <h2 style={TITULO}>{seccion.titulo}</h2>
          </Reveal>
        )}
        <div
          data-arreglo=""
          className={`galeria-mosaico galeria-mosaico-${arregloDelMosaico(fotos.length)}`}
          {...(conLeyendas ? { "data-con-leyendas": "" } : {})}
        >
          {fotos.map((foto, indice) => {
            const lugar = lugares[indice]!;
            return (
              <Reveal
                key={indice}
                as="figure"
                className={vaALoAnchoEnElCelular(indice, fotos.length) ? "galeria-celda galeria-celda-ancha" : "galeria-celda"}
                style={{ gridColumn: `${lugar.columna} / span ${lugar.ancho}`, gridRow: `${lugar.fila} / span ${lugar.alto}` }}
                desplazamiento={14}
                duracion={0.7}
                // Las de un mismo grupo de cinco entran escalonadas, 70 ms una de otra.
                delay={(indice % 5) * 0.07}
              >
                <div data-foto="" className="galeria-foto" style={CAJA_DE_LA_FOTO}>
                  <ImagenOSilueta medio={foto.imagen} forma="paisaje" motivo="foto" recorte carga="lazy" tono={tonoDeLaSilueta(indice)} />
                </div>
                {foto.leyenda !== null ? (
                  <figcaption style={LEYENDA}>{foto.leyenda}</figcaption>
                ) : conLeyendas ? (
                  <div aria-hidden="true" className="galeria-sin-leyenda" />
                ) : null}
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
