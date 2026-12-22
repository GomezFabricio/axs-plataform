import { anclaDe } from "@axs/cms-client/claves";
import type { Ajustes, SeccionDe } from "@axs/cms-client";
import type { CSSProperties, ReactNode } from "react";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { Icono } from "../../basicos/Icono";
import { Precio } from "../../basicos/Precio";
import { Reveal } from "../../basicos/Reveal";

/*
 * Lo que comparten las dos formas de la sección de propuestas (diseño, sección 8.5): el encabezado, lo que incluye cada una, su
 * precio y su botón, y la hoja con lo que los estilos en línea no pueden decir.
 *
 * Qué le ofrece a una marca y, si quiere, cuánto cuesta. El precio lo dibuja `Precio` con los textos del sitio («Desde», «A consultar»):
 * una propuesta con el precio vacío dice «A consultar», porque el CMS no manda `precio: null` (D54 del molde de perfumerías, D80). La que va destacada lleva el botón principal y las demás, el secundario. Nada va
 * encima de nada: sin tarjetas iguales en fila, sin etiquetas, sin sombra en las filas.
 */

export type SeccionDePropuestas = SeccionDe<"propuestas">;
export type PropuestaDeLaSeccion = SeccionDePropuestas["propuestas"][number];

/**
 * La hoja de las propuestas. Va acá porque el paquete no importa CSS: React 19 sube este `<style>` al `<head>` una sola vez por
 * página (`href` + `precedence`).
 * - La destacada y la lista: el panel a la izquierda y las filas al costado; debajo de 900 px una columna y las filas bajo el panel.
 * - Las filas de la tabla editorial: una línea fina entre ellas y, en escritorio, tres columnas (nombre y descripción, lo que
 *   incluye, precio y botón); debajo de 900 px todo en una columna.
 * - Las filas al costado de la destacada: el precio a la derecha y, debajo de 900 px, debajo del nombre.
 */
const HOJA = `.propuestas-destacada {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: clamp(28px, 4vw, 56px);
  align-items: start;
}
.propuestas-filas > li {
  border-top: 1px solid var(--borde);
}
.propuestas-filas > li:last-child {
  border-bottom: 1px solid var(--borde);
}
.propuestas-filas > li[data-destacada],
.propuestas-filas > li[data-destacada] + li {
  border-top-color: transparent;
}
.propuestas-filas > li[data-destacada]:last-child {
  border-bottom-color: transparent;
}
.propuestas-fila-completa {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 4fr) minmax(0, 3fr);
  gap: 20px clamp(24px, 4vw, 56px);
  align-items: start;
}
.propuestas-fila-corta {
  grid-template-columns: minmax(0, 1fr) auto;
}
.propuestas-lugar-del-precio {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 16px;
  text-align: right;
}
@media (max-width: 899px) {
  .propuestas-destacada {
    grid-template-columns: minmax(0, 1fr);
  }
  .propuestas-fila-completa {
    grid-template-columns: minmax(0, 1fr);
  }
  .propuestas-fila-corta {
    grid-template-columns: minmax(0, 1fr);
  }
  .propuestas-lugar-del-precio {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    text-align: left;
  }
}`;

export function HojaDeLasPropuestas() {
  return (
    <style href="axs-propuestas" precedence="default">
      {HOJA}
    </style>
  );
}

export const SECCION: CSSProperties = {
  fontFamily: "var(--fuente-texto)",
  background: "var(--fondo)",
  padding: "clamp(72px,10vw,128px) clamp(20px,5vw,64px)",
};

export const ANCHO: CSSProperties = { maxWidth: 1160, margin: "0 auto" };

const TITULO: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 500,
  fontSize: "clamp(30px,4.4vw,52px)",
  lineHeight: 1.06,
  letterSpacing: "-.01em",
  color: "var(--texto)",
  textWrap: "balance",
};

const BAJADA: CSSProperties = {
  margin: "16px 0 0",
  maxWidth: "56ch",
  fontSize: "clamp(16px,1.5vw,18px)",
  lineHeight: 1.6,
  color: "var(--texto-secundario)",
  textWrap: "pretty",
};

export function idDelTitulo(ancla: string): string {
  return `${ancla}-titulo`;
}

/** El título y la bajada, si la hay, a la izquierda: la sección se lee de arriba abajo. */
export function Encabezado({ seccion }: { seccion: SeccionDePropuestas }): ReactNode {
  return (
    <Reveal desplazamiento={14} duracion={0.7} style={{ marginBottom: "clamp(32px,5vw,56px)", maxWidth: 720 }}>
      <h2 id={idDelTitulo(anclaDe(seccion.tipo))} style={TITULO}>
        {seccion.titulo}
      </h2>
      {seccion.bajada === null ? null : <p style={BAJADA}>{seccion.bajada}</p>}
    </Reveal>
  );
}

/** El nombre de una propuesta: un título de tercer nivel, en la tipografía de títulos. */
export function Nombre({ propuesta, tamano }: { propuesta: PropuestaDeLaSeccion; tamano: string }): ReactNode {
  return (
    <h3 style={{ margin: 0, fontFamily: "var(--fuente-titulos)", fontWeight: 500, fontSize: tamano, lineHeight: 1.12, letterSpacing: "-.005em", color: "var(--texto)", textWrap: "balance" }}>
      {propuesta.nombre}
    </h3>
  );
}

export function Descripcion({ propuesta, color = "var(--texto-secundario)" }: { propuesta: PropuestaDeLaSeccion; color?: string }): ReactNode {
  return <p style={{ margin: "10px 0 0", maxWidth: "52ch", fontSize: 16, lineHeight: 1.55, color, textWrap: "pretty" }}>{propuesta.descripcion}</p>;
}

/**
 * Lo que incluye una propuesta: una lista con una tilde delante de cada línea. La tilde es del color del texto del acento y no se
 * lee (`aria-hidden`); `role="list"` le devuelve la lista a Safari y VoiceOver, que se la quitan a `list-style: none`.
 */
export function Incluye({ propuesta }: { propuesta: PropuestaDeLaSeccion }): ReactNode {
  if (propuesta.incluye.length === 0) return null;
  return (
    <ul data-incluye="" role="list" style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
      {propuesta.incluye.map((texto, posicion) => (
        <li key={posicion} style={{ display: "flex", alignItems: "flex-start", gap: 12, fontSize: 15, lineHeight: 1.5, color: "var(--texto)" }}>
          <span style={{ flex: "none", display: "inline-flex", marginTop: 3 }}>
            <Icono nombre="check" peso="regular" size={16} color="var(--acento-texto)" />
          </span>
          <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{texto}</span>
        </li>
      ))}
    </ul>
  );
}

/** El precio de una propuesta en el tamaño que pide su lugar; con `null` (que el CMS hoy no manda, D54) no dibuja nada. */
export function PrecioDeLaPropuesta({ propuesta, ajustes, tamano }: { propuesta: PropuestaDeLaSeccion; ajustes: Ajustes; tamano: string }): ReactNode {
  if (propuesta.precio === null) return null;
  return (
    <span style={{ fontFamily: "var(--fuente-titulos)", fontSize: tamano, fontWeight: 500, lineHeight: 1.15, fontVariantNumeric: "lining-nums" }}>
      <Precio precio={propuesta.precio} textos={ajustes.textosDePrecios} />
    </span>
  );
}

/**
 * El botón de una propuesta, si lo tiene: el principal para la destacada y el secundario para las demás. `principal` lo fuerza
 * para la que ocupa un panel ella sola, que es el foco de la sección aunque no esté marcada. El botón puede achicarse y partir su
 * rótulo (hasta 40 caracteres, con el ícono): sin eso, en el celular se sale de su lugar y ensancha la página.
 */
export function BotonDeLaPropuesta({ propuesta, ajustes, principal = propuesta.destacada }: { propuesta: PropuestaDeLaSeccion; ajustes: Ajustes; principal?: boolean }): ReactNode {
  if (propuesta.boton === null) return null;
  return <BotonDeAccion boton={propuesta.boton} ajustes={ajustes} variante={principal ? "principal" : "secundario"} estilo={{ flex: "0 1 auto", minWidth: 0, maxWidth: "100%", overflowWrap: "anywhere" }} />;
}
