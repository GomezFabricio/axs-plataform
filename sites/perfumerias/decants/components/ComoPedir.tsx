import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDe } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { BotonDeAccion } from "@axs/secciones/basicos";
import type { CSSProperties, ReactNode } from "react";
import { ANCHO, BOTON_QUE_SE_ACHICA, cajaDeLaSeccion, hayTexto, idDelTitulo } from "./partesDeSeccion";

type SeccionDeComoPedir = SeccionDe<"decantsComoPedir">;

/**
 * La hoja de «Cómo pedir» (la sección de la maqueta aprobada `direccion-a-v5.html`; los estilos en línea no admiten consultas de medios
 * y React 19 sube este `<style>` al `<head>` una sola vez):
 * - Desde 900 px, los tres pasos en una línea, unidos por un filete fino de 1 px que pasa por la mitad de los números: cada número
 *   tapa el filete con el fondo de la página, así el filete se lee entre uno y otro. Es el recurso de la maqueta: la secuencia no son
 *   tres tarjetas, es una línea con tres paradas.
 * - Debajo, uno debajo del otro con el filete en vertical al costado de los números, que los une de arriba a abajo.
 * - Cada paso sube y aparece al entrar con la línea de tiempo `view()` (solo `translate` y `opacity`); donde no la hay, o con menos
 *   movimiento pedido, está quieto y entero. Sin JavaScript se ve igual: no hay nada que hidratar.
 * Sin tarjetas: ni el paso ni el filete llevan fondo, sombra ni radio (el único fondo es el del número, que es el de la página).
 */
const HOJA = `.como-pedir {
  border-top: 1px solid var(--borde);
  padding-block: clamp(88px, 10vw, 152px);
}
.como-pedir-pasos {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(24px, 4vw, 64px);
  margin: clamp(40px, 5vw, 72px) 0 0;
  padding: 0;
  list-style: none;
}
.como-pedir-pasos::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 2.3rem;
  border-top: 1px solid var(--borde);
}
.como-pedir-paso {
  position: relative;
  min-width: 0;
}
.como-pedir-numero {
  display: inline-block;
  padding-right: 0.9rem;
  background: var(--fondo);
  font-size: 5rem;
  line-height: 0.9;
  color: var(--acento-texto);
}
.como-pedir-paso h3 {
  margin: 1.25rem 0 0;
  font-family: var(--fuente-texto);
  font-size: var(--tamano-lg);
  font-weight: 620;
  line-height: 1.25;
  letter-spacing: 0;
  color: var(--texto);
  text-wrap: balance;
}
.como-pedir-paso p {
  margin: 0.4rem 0 0;
  max-width: 30ch;
  color: var(--texto-secundario);
  text-wrap: pretty;
}
.como-pedir-boton {
  --sombra-acento: none;
  margin-top: clamp(40px, 5vw, 64px);
}
@media (max-width: 899px) {
  .como-pedir-pasos {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.5rem;
  }
  .como-pedir-pasos::before {
    left: 1.4rem;
    right: auto;
    top: 1rem;
    bottom: 1rem;
    border-top: 0;
    border-left: 1px solid var(--borde);
  }
  .como-pedir-paso {
    display: grid;
    grid-template-columns: 3.5rem minmax(0, 1fr);
    column-gap: 1rem;
  }
  .como-pedir-numero {
    grid-row: span 2;
    padding: 0 0 0.4rem;
    font-size: 3rem;
    text-align: center;
  }
  .como-pedir-paso h3 {
    margin-top: 0.35rem;
  }
}
@media (prefers-reduced-motion: no-preference) {
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    .como-pedir-paso {
      animation: como-pedir-subir auto linear both;
      animation-timeline: view();
      animation-range: entry 10% entry 90%;
    }
  }
}
@media (prefers-reduced-motion: reduce) {
  .como-pedir-paso {
    animation: none;
  }
}
@keyframes como-pedir-subir {
  from {
    opacity: 0;
    translate: 0 18px;
  }
}`;

/** El título de la sección, en la fuente de títulos y el acento del texto: es el encabezado que la nombra. */
const TITULO: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 560,
  fontSize: "var(--tamano-2xl)",
  lineHeight: 1.15,
  letterSpacing: "-.012em",
  color: "var(--acento-texto)",
  textWrap: "balance",
};

/**
 * «Cómo pedir» (sección 8.2): los tres pasos con su número, su título y su texto, unidos por un filete fino, y debajo, cuando el
 * cliente los cargó, los medios de pago y la zona de entrega como dos datos con su rótulo, y el botón. El número es una cifra
 * (`data-cifra`: el sitio la dibuja angosta y gruesa) y lo calcula la posición, así que si el paso cambia de lugar el número lo sigue; va
 * `aria-hidden`: la lista ordenada ya le dice al lector de pantalla «uno de tres». Un dato que falta no deja su lugar: sin ninguno no hay
 * fila, y con uno solo se dibuja solo ese. Los rótulos son de `textos`: ningún texto está escrito acá.
 */
export function ComoPedir({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeComoPedir>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  const datos = [
    { rotulo: seccion.textos.mediosDePago, valor: seccion.mediosDePago },
    { rotulo: seccion.textos.zonaDeEntrega, valor: seccion.zonaDeEntrega },
  ].filter((dato): dato is { rotulo: string; valor: string } => hayTexto(dato.valor));

  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={cajaDeLaSeccion(undefined, "0px")}>
      <style href="axs-como-pedir" precedence="default">
        {HOJA}
      </style>
      <div style={ANCHO} className="como-pedir">
        <h2 id={idDelTitulo(ancla)} style={TITULO}>
          {seccion.titulo}
        </h2>

        <ol role="list" className="como-pedir-pasos">
          {seccion.pasos.map((paso, posicion) => (
            <li key={posicion} data-paso="" className="como-pedir-paso">
              <span data-cifra="" data-numero="" aria-hidden="true" className="como-pedir-numero">
                {posicion + 1}
              </span>
              <h3>{paso.titulo}</h3>
              <p>{paso.texto}</p>
            </li>
          ))}
        </ol>

        {datos.length === 0 ? null : (
          <dl
            data-datos=""
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: "28px clamp(24px,4vw,56px)", margin: "clamp(48px,6vw,80px) 0 0" }}
          >
            {datos.map((dato) => (
              <div key={dato.rotulo} style={{ minWidth: 0 }}>
                <dt style={{ fontWeight: 620, fontSize: "var(--tamano-sm)", lineHeight: 1.3, color: "var(--acento-texto)" }}>{dato.rotulo}</dt>
                <dd style={{ margin: "6px 0 0", maxWidth: "40ch", fontSize: "var(--tamano-base)", lineHeight: 1.55, color: "var(--texto)", textWrap: "pretty" }}>{dato.valor}</dd>
              </div>
            ))}
          </dl>
        )}

        {seccion.boton === null ? null : (
          <div className="como-pedir-boton">
            <BotonDeAccion boton={seccion.boton} ajustes={ajustes} variante="principal" icono="soloWhatsApp" estilo={BOTON_QUE_SE_ACHICA} />
          </div>
        )}
      </div>
    </section>
  );
}
