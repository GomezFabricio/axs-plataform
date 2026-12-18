import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeFaq } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";

/*
 * Todas las respuestas a la vista, sin nada que abrir: para quien prefiere que se lea todo de una pasada. En escritorio
 * el título queda a la izquierda, quieto mientras se leen las respuestas (`sticky`, no es una animación: con
 * `sin-animacion` también se queda), y las preguntas van a la derecha, separadas por una línea fina. En mobile, una
 * sola columna. La grilla va en CSS porque los estilos en línea no admiten media queries, y va acá porque el paquete no
 * importa CSS: React 19 sube este `<style>` al `<head>` una sola vez por página (`href` + `precedence`). El título se
 * queda quieto debajo de la cabecera fija del sitio: a `--alto-de-cabecera` del borde de arriba, que pone el sitio.
 */
const ESTILO_DE_LAS_PREGUNTAS_ABIERTAS = `.faq-abierta-titulo {
  margin: 0 0 clamp(28px, 4vw, 40px);
}
@media (min-width: 861px) {
  .faq-abierta {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    column-gap: clamp(48px, 7vw, 112px);
    align-items: start;
  }
  .faq-abierta-titulo {
    margin: 0;
    position: sticky;
    top: var(--alto-de-cabecera, 7.5rem);
  }
}`;

export function Abierta({ seccion }: PropiedadesDeSeccion<SeccionDeFaq>) {
  const ultima = seccion.items.length - 1;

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
      <style href="axs-faq-abierta" precedence="default">
        {ESTILO_DE_LAS_PREGUNTAS_ABIERTAS}
      </style>
      <div className="faq-abierta" style={{ maxWidth: 1160, margin: "0 auto" }}>
        <h2
          className="faq-abierta-titulo"
          style={{
            fontFamily: "var(--fuente-titulos)",
            fontWeight: 500,
            fontSize: "clamp(30px,4.8vw,56px)",
            lineHeight: 1.04,
            letterSpacing: "-.01em",
            textWrap: "balance",
            color: "var(--texto)",
          }}
        >
          {seccion.titulo}
        </h2>

        <dl style={{ margin: 0 }}>
          {seccion.items.map((item, i) => (
            <div
              key={i}
              style={{
                borderTop: "1px solid var(--borde-tenue)",
                borderBottom: i === ultima ? "1px solid var(--borde-tenue)" : undefined,
                padding: "clamp(24px,2.8vw,34px) 0",
              }}
            >
              <dt
                style={{
                  fontFamily: "var(--fuente-titulos)",
                  fontWeight: 600,
                  fontSize: "clamp(20px,2.2vw,25px)",
                  lineHeight: 1.25,
                  margin: "0 0 10px",
                  color: "var(--texto)",
                }}
              >
                {item.pregunta}
              </dt>
              <dd
                style={{
                  margin: 0,
                  maxWidth: "62ch",
                  fontSize: "clamp(15px,1.5vw,17px)",
                  lineHeight: 1.75,
                  textWrap: "pretty",
                  color: "var(--texto-secundario)",
                }}
              >
                {item.respuesta}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
