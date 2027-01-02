import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDe } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { BotonDeAccion, Reveal } from "@axs/secciones/basicos";
import type { CSSProperties, ReactNode } from "react";
import { ANCHO, BOTON_QUE_SE_ACHICA, Encabezado, cajaDeLaSeccion, hayTexto, idDelTitulo } from "./partesDeSeccion";

type SeccionDeComoPedir = SeccionDe<"decantsComoPedir">;

/**
 * La hoja de «Cómo pedir» (los estilos en línea no admiten consultas de medios; React 19 sube este `<style>` al `<head>` una sola vez):
 * - En escritorio, los tres pasos en una línea: cada uno abre con un filete fino de 1 px, y como no hay espacio entre las columnas las
 *   tres líneas se leen como una sola que los une.
 * - Debajo de 720 px, uno debajo del otro con el filete en vertical al costado, que los une de arriba abajo.
 * Sin tarjetas: ni fondo, ni sombra ni radio.
 */
const HOJA = `.como-pedir-pasos {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
}
.como-pedir-paso {
  min-width: 0;
  border-top: 1px solid var(--borde);
  padding: clamp(24px, 3vw, 34px) clamp(20px, 3vw, 44px) 0 0;
}
@media (max-width: 719px) {
  .como-pedir-pasos {
    grid-template-columns: minmax(0, 1fr);
  }
  .como-pedir-paso {
    border-top: 0;
    border-left: 1px solid var(--borde);
    padding: 0 0 clamp(28px, 9vw, 40px) 24px;
  }
  .como-pedir-paso:last-child {
    padding-bottom: 0;
  }
}`;

/**
 * El número del paso, en la fuente de títulos: es el contenido de la secuencia (qué va primero), no un numerito de sección. Lo calcula
 * la posición, así que si el paso cambia de lugar el número lo sigue. Va `aria-hidden`: la lista ordenada ya le dice al lector de
 * pantalla «uno de tres».
 */
const NUMERO: CSSProperties = {
  display: "block",
  margin: "0 0 16px",
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 400,
  fontSize: "clamp(44px,5.4vw,68px)",
  lineHeight: 1,
  color: "var(--acento-texto)",
  fontVariantNumeric: "lining-nums",
};

const TITULO_DEL_PASO: CSSProperties = {
  margin: 0,
  fontWeight: 600,
  fontSize: "clamp(19px,1.8vw,22px)",
  lineHeight: 1.25,
  color: "var(--texto)",
  textWrap: "balance",
};

const TEXTO_DEL_PASO: CSSProperties = { margin: "10px 0 0", maxWidth: "34ch", fontSize: "clamp(15px,1.4vw,17px)", lineHeight: 1.6, color: "var(--texto-secundario)", textWrap: "pretty" };

/**
 * «Cómo pedir» (sección 8.2): los tres pasos con su número, su título y su texto, unidos por un filete fino, y debajo, cuando el
 * cliente los cargó, los medios de pago y la zona de entrega como dos datos con su rótulo. Un dato que falta no deja su lugar: sin
 * ninguno no hay fila, y con uno solo se dibuja solo ese. Los rótulos son de `textos`: ningún texto está escrito acá.
 */
export function ComoPedir({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeComoPedir>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  const datos = [
    { rotulo: seccion.textos.mediosDePago, valor: seccion.mediosDePago },
    { rotulo: seccion.textos.zonaDeEntrega, valor: seccion.zonaDeEntrega },
  ].filter((dato): dato is { rotulo: string; valor: string } => hayTexto(dato.valor));

  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={cajaDeLaSeccion("var(--fondo-alterno)")}>
      <style href="axs-como-pedir" precedence="default">
        {HOJA}
      </style>
      <div style={ANCHO}>
        <Encabezado ancla={ancla} titulo={seccion.titulo} />

        <ol role="list" className="como-pedir-pasos">
          {seccion.pasos.map((paso, posicion) => (
            <li key={posicion} data-paso="" className="como-pedir-paso">
              <Reveal desplazamiento={14} duracion={0.7} delay={posicion * 0.08}>
                <span data-numero="" aria-hidden="true" style={NUMERO}>
                  {posicion + 1}
                </span>
                <h3 style={TITULO_DEL_PASO}>{paso.titulo}</h3>
                <p style={TEXTO_DEL_PASO}>{paso.texto}</p>
              </Reveal>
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
                <dt style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.3, color: "var(--acento-texto)" }}>{dato.rotulo}</dt>
                <dd style={{ margin: "6px 0 0", maxWidth: "40ch", fontSize: 17, lineHeight: 1.55, color: "var(--texto)", textWrap: "pretty" }}>{dato.valor}</dd>
              </div>
            ))}
          </dl>
        )}

        {seccion.boton === null ? null : (
          <div style={{ marginTop: "clamp(36px,5vw,56px)" }}>
            <BotonDeAccion boton={seccion.boton} ajustes={ajustes} variante="principal" estilo={BOTON_QUE_SE_ACHICA} />
          </div>
        )}
      </div>
    </section>
  );
}
