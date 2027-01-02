import { ETIQUETAS_DE_TIPO, anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeGaleria } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { Reveal } from "../../basicos/Reveal";
import { PistaDeLaTira } from "./PistaDeLaTira";
import { CAJA_DE_LA_FOTO, LEYENDA, SECCION, TITULO, fotosQueSeVen, idDelTitulo, tonoDeLaSilueta } from "./partes";

/**
 * La galería en tira (diseño, sección 8.2): una fila horizontal de fotos 4:5, cada una con su leyenda debajo. El título y las
 * fotos los dibuja el servidor; la pista y sus dos botones (`PistaDeLaTira`) son lo único de cliente. La tira entra entera,
 * de una vez: sus fotos de más a la derecha se ven recién al recorrerla.
 */
export function Tira({ seccion }: PropiedadesDeSeccion<SeccionDeGaleria>) {
  const ancla = anclaDe(seccion.tipo);
  const fotos = fotosQueSeVen(seccion.fotos);
  const titulo = seccion.titulo === null ? undefined : idDelTitulo(ancla);
  return (
    <section id={ancla} style={SECCION}>
      <Reveal desplazamiento={14} duracion={0.7} style={{ maxWidth: 1160, margin: "0 auto" }}>
        <PistaDeLaTira
          idDelTitulo={titulo}
          // Sin título, la pista se llama como la sección en el panel («Galería»): un texto del catálogo, no del componente.
          nombre={ETIQUETAS_DE_TIPO[seccion.tipo]}
          encabezado={
            seccion.titulo === null ? null : (
              <h2 id={titulo} style={TITULO}>
                {seccion.titulo}
              </h2>
            )
          }
        >
          {fotos.map((foto, indice) => (
            <figure key={indice}>
              <div data-foto="" style={{ ...CAJA_DE_LA_FOTO, aspectRatio: "4 / 5" }}>
                <ImagenOSilueta medio={foto.imagen} forma="retrato" motivo="foto" recorte carga="lazy" tono={tonoDeLaSilueta(indice)} />
              </div>
              {foto.leyenda === null ? null : <figcaption style={LEYENDA}>{foto.leyenda}</figcaption>}
            </figure>
          ))}
        </PistaDeLaTira>
      </Reveal>
    </section>
  );
}
