import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDePortada } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { hayArchivo } from "../../archivos";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { Reveal } from "../../basicos/Reveal";
import { BajadaYBotones, CopeteYTitulo, ENTRADA_DE_LA_FOTO } from "./partes";

/*
 * La foto de borde a borde, 16:9 en escritorio y 4:5 en el celular, y debajo el texto en dos columnas: el título a la
 * izquierda; la bajada y los botones a la derecha. El texto nunca va encima de la foto, así ninguna paleta tiene un problema
 * de contraste con ella. La foto no pasa del 66 % del alto de la pantalla, para que el título entre en la primera. En el
 * celular, una columna. Va en un `<style>` que React sube al `<head>`: los estilos en línea no admiten media queries.
 */
const ESTILO = `.portada-completa-foto {
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: 66svh;
  overflow: hidden;
}
.portada-completa-textos {
  box-sizing: border-box;
  max-width: 1240px;
  margin: 0 auto;
  padding: clamp(32px, 4.5vw, 64px) clamp(20px, 5vw, 64px) 0;
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: clamp(28px, 6vw, 96px);
  align-items: start;
}
.portada-completa-bajada {
  margin-top: 10px;
}
@media (max-width: 860px) {
  .portada-completa-bajada {
    margin-top: 20px;
  }
  .portada-completa-foto {
    aspect-ratio: 4 / 5;
    max-height: 72svh;
  }
  .portada-completa-textos {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
}`;

export function FotoCompleta({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDePortada>) {
  // Como en la otra portada: sin foto, la silueta; un archivo que ya no está saca la figura y queda el texto.
  const hayFigura = seccion.imagen === null || hayArchivo(seccion.imagen);
  return (
    <section
      id={anclaDe(seccion.tipo)}
      style={{
        fontFamily: "var(--fuente-texto)",
        background: "var(--fondo)",
        paddingBottom: "clamp(72px,10vw,128px)",
        // La foto entra con una escala de 1,02: lo que se pasa del ancho de la pantalla no la ensancha.
        overflowX: "clip",
      }}
    >
      <style href="axs-portada-completa" precedence="default">
        {ESTILO}
      </style>
      {hayFigura ? (
        <Reveal {...ENTRADA_DE_LA_FOTO}>
          <div data-foto="" className="portada-completa-foto">
            <ImagenOSilueta medio={seccion.imagen} forma="panoramica" motivo="foto" recorte prioridad />
          </div>
        </Reveal>
      ) : null}
      <div className="portada-completa-textos">
        <div>
          <CopeteYTitulo seccion={seccion} />
        </div>
        <div>
          <BajadaYBotones seccion={seccion} ajustes={ajustes} claseDeLaBajada="portada-completa-bajada" />
        </div>
      </div>
    </section>
  );
}
