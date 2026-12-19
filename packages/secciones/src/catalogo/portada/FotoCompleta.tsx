import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDePortada } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { hayArchivo } from "../../archivos";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { Reveal } from "../../basicos/Reveal";
import { BajadaYBotones, CopeteYTitulo, ENTRADA_DE_LA_FOTO } from "./partes";

/*
 * La foto de borde a borde y debajo el texto en dos columnas: el título a la izquierda; la bajada y los botones a la derecha.
 * El texto nunca va encima de la foto, así ninguna paleta tiene un problema de contraste con ella. La portada entera entra en
 * la primera pantalla (D69): ocupa el alto de la pantalla menos la cabecera (hasta 80 px) y un respiro de 24 px, el texto
 * toma lo que necesita y la foto el resto, recortada, nunca más alta que 16:9 (4:5 en el celular) ni más baja que 200 px. En
 * el celular, una columna. Va en un `<style>` que React sube al `<head>`: los estilos en línea no admiten media queries.
 */
const ESTILO = `.portada-completa {
  display: flex;
  flex-direction: column;
  min-height: calc(100svh - 80px - 24px);
}
.portada-completa[data-sin-foto] {
  min-height: 0;
}
.portada-completa-figura {
  flex: 1 1 0;
  min-height: 220px;
  max-height: 56.25vw;
}
.portada-completa-foto {
  width: 100%;
  height: 100%;
  overflow: hidden;
  contain: size;
}
.portada-completa-textos {
  box-sizing: border-box;
  width: 100%;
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
  .portada-completa-figura {
    min-height: 200px;
    max-height: 125vw;
  }
  .portada-completa-textos {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
    padding-top: 28px;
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
      <div className="portada-completa" {...(hayFigura ? {} : { "data-sin-foto": "" })}>
        {hayFigura ? (
          <Reveal className="portada-completa-figura" {...ENTRADA_DE_LA_FOTO}>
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
      </div>
    </section>
  );
}
