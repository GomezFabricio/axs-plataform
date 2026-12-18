import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeSobreMi } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { hayArchivo } from "../../archivos";
import { Reveal } from "../../basicos/Reveal";

/*
 * En mobile el texto lidera y la foto baja, contenida y más chica (mismo criterio que la portada: en una marca de
 * servicios el mensaje abre, la foto acompaña). En escritorio queda intacta. Va en CSS porque los estilos en línea no
 * admiten media queries; y va acá, no en la hoja del sitio, porque el paquete no importa CSS (`sideEffects: false`):
 * React 19 sube este `<style>` al `<head>` una sola vez por página (`href` + `precedence`).
 */
const ESTILO_DE_LA_FIGURA = `@media (max-width: 860px) {
  .sobremi-figura {
    order: 2;
    max-width: 360px;
    margin-left: auto;
    margin-right: auto;
  }
}`;

export function FotoAlCostado({ seccion }: PropiedadesDeSeccion<SeccionDeSobreMi>) {
  // Sin foto (`null` en la vista previa, DP11, o un archivo ausente) no se dibuja la figura. Hasta la tarea 11, que
  // dibuja la silueta con `ImagenOSilueta`, la sección queda solo con el texto: lanzar dejaría muerta la vista al
  // costado (D92 del proyecto 3).
  const imagen = seccion.imagen !== null && hayArchivo(seccion.imagen) ? seccion.imagen : null;
  return (
    <section
      id={anclaDe(seccion.tipo)}
      style={{
        fontFamily: "var(--fuente-texto)",
        position: "relative",
        padding: "clamp(80px,12vw,150px) clamp(20px,5vw,64px)",
        background: "var(--fondo)",
      }}
    >
      <div
        style={{
          maxWidth: 1160,
          margin: "0 auto",
          display: "flex",
          flexWrap: "wrap",
          gap: "clamp(36px,6vw,84px)",
          alignItems: "center",
        }}
      >
        {imagen !== null && (
          <>
            <style href="axs-sobre-mi-figura" precedence="default">
              {ESTILO_DE_LA_FIGURA}
            </style>
            <Reveal className="sobremi-figura" style={{ flex: "1 1 320px", position: "relative", minWidth: 280 }}>
              <div
                style={{
                  position: "relative",
                  borderRadius: "var(--radio-lg, 20px)",
                  background: "linear-gradient(170deg,var(--fondo-tenido-intenso) 0%,var(--marco-foto-fin) 100%)",
                  paddingTop: 18,
                  overflow: "hidden",
                  boxShadow: "var(--sombra-figura)",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 24,
                    left: 24,
                    width: 74,
                    height: 74,
                    borderRadius: "50%",
                    border: "1px solid var(--aro-sobre-mi)",
                  }}
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagen.url}
                  alt={imagen.textoAlternativo}
                  style={{
                    position: "relative",
                    width: "100%",
                    height: "auto",
                    filter: "drop-shadow(var(--sombra-foto-sobre-mi))",
                  }}
                />
              </div>
            </Reveal>
          </>
        )}

        <Reveal style={{ flex: "1 1 360px", minWidth: 300 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: "var(--acento-texto)", marginBottom: 18 }}>
            {seccion.copete}
          </div>
          <h2
            style={{
              fontFamily: "var(--fuente-titulos)",
              fontWeight: 500,
              fontSize: "clamp(30px,4.4vw,52px)",
              lineHeight: 1.06,
              letterSpacing: "-.01em",
              margin: "0 0 26px",
              color: "var(--texto)",
            }}
          >
            {seccion.titulo}
          </h2>
          {seccion.parrafos.map((parrafo, i) => (
            <p
              key={i}
              style={{
                margin: i === 0 ? "0 0 18px" : 0,
                fontSize: "clamp(16px,1.5vw,18px)",
                lineHeight: 1.78,
                color: "var(--texto-secundario)",
              }}
            >
              {parrafo}
            </p>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
