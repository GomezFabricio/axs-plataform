import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDePortada } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { hayArchivo } from "../../archivos";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { Reveal } from "../../basicos/Reveal";
import { BajadaYBotones, CopeteYTitulo, ENTRADA_DE_LA_FOTO } from "./partes";

/*
 * Texto a la izquierda y la foto 4:5 a la derecha, del alto útil de la primera pantalla: la foto nunca empuja el texto
 * debajo del pliegue (su ancho sale del alto de la pantalla). En el celular, la foto arriba y el texto debajo, los dos en la
 * primera pantalla: la portada ocupa el alto de la pantalla menos la cabecera (hasta 80 px) y su aire de arriba, el texto
 * toma lo que necesita y la foto el resto, recortada, nunca más alta que 4:5 ni más baja que 200 px (D69). Va en CSS porque
 * los estilos en línea no admiten media queries, y en un `<style>` que React sube al `<head>` una sola vez por página: el
 * paquete no importa CSS.
 */
const ESTILO = `.portada-retrato {
  box-sizing: border-box;
  max-width: 1240px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: clamp(32px, 5vw, 88px);
  align-items: center;
}
.portada-retrato[data-sin-foto] {
  grid-template-columns: minmax(0, 1fr);
  max-width: 860px;
}
.portada-retrato-bajada {
  margin-top: clamp(20px, 2.2vw, 28px);
}
.portada-retrato-figura {
  justify-self: end;
  width: min(100%, calc((100svh - 190px) * 0.8));
  min-width: 260px;
}
.portada-retrato-foto {
  aspect-ratio: 4 / 5;
}
@media (max-width: 860px) {
  .portada-retrato {
    display: flex;
    flex-direction: column;
    gap: 28px;
    min-height: calc(100svh - 80px - clamp(16px, 3vw, 40px) - 24px);
  }
  .portada-retrato[data-sin-foto] {
    min-height: 0;
  }
  .portada-retrato-figura {
    order: -1;
    flex: 1 1 0;
    width: 100%;
    min-width: 0;
    min-height: 200px;
    max-height: calc((100vw - 2 * clamp(20px, 5vw, 64px)) * 1.25);
  }
  .portada-retrato-foto {
    aspect-ratio: auto;
    height: 100%;
    contain: size;
  }
}`;

export function RetratoAlCostado({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDePortada>) {
  // Sin foto (`null`, solo en la vista previa) va la silueta en su lugar. Un archivo que ya no está (la dirección vacía,
  // D74) saca la figura: la portada queda de texto, en una columna, sin un hueco donde iba la foto.
  const hayFigura = seccion.imagen === null || hayArchivo(seccion.imagen);
  return (
    <section
      id={anclaDe(seccion.tipo)}
      style={{
        fontFamily: "var(--fuente-texto)",
        background: "var(--fondo)",
        padding: "clamp(16px,3vw,40px) clamp(20px,5vw,64px) clamp(72px,10vw,128px)",
      }}
    >
      <style href="axs-portada-retrato" precedence="default">
        {ESTILO}
      </style>
      <div className="portada-retrato" {...(hayFigura ? {} : { "data-sin-foto": "" })}>
        <div>
          <CopeteYTitulo seccion={seccion} />
          <BajadaYBotones seccion={seccion} ajustes={ajustes} claseDeLaBajada="portada-retrato-bajada" />
        </div>
        {hayFigura ? (
          <Reveal className="portada-retrato-figura" {...ENTRADA_DE_LA_FOTO}>
            <div
              data-foto=""
              className="portada-retrato-foto"
              style={{
                overflow: "hidden",
                borderRadius: "var(--radio-lg, 20px)",
                // La sombra tintada es de la foto; la silueta queda quieta, con su borde y sin sombra (D66).
                boxShadow: seccion.imagen === null ? undefined : "var(--sombra-figura)",
              }}
            >
              <ImagenOSilueta medio={seccion.imagen} forma="retrato" motivo="persona" recorte prioridad />
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
