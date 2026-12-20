import { anclaDe } from "@axs/cms-client/claves";
import type { Ajustes, SeccionDe } from "@axs/cms-client";
import type { CSSProperties } from "react";
import { atributosDeAccion } from "../../enlaces";
import { Icono } from "../../basicos/Icono";
import { Reveal } from "../../basicos/Reveal";
import { FlechaDeEnlace } from "./FlechaDeEnlace";

/*
 * Lo que comparten las dos formas de la sección de enlaces (diseño, sección 8.3): el encabezado, la fila de cada enlace y la
 * hoja con lo que los estilos en línea no pueden decir.
 */

type SeccionDeEnlaces = SeccionDe<"enlaces">;
type EnlaceDeLaSeccion = SeccionDeEnlaces["enlaces"][number];

/** La duración de la flecha al pasar el puntero (diseño, 8.3): corta, porque la lista se recorre muchas veces. */
const EASE = "cubic-bezier(0.22, 0.61, 0.36, 1)";

/**
 * La hoja de los enlaces. Va acá porque el paquete no importa CSS: React 19 sube este `<style>` al `<head>` una sola vez por
 * página (`href` + `precedence`).
 * - El foco del teclado, con el color del texto de la paleta.
 * - La flecha se corre 2 px en diagonal, con `transform` y 150 ms, solo si la página se mueve (`data-mueve`, que pone
 *   `FlechaDeEnlace`) y solo con un puntero que pasa (`hover: hover`). Es el único efecto de los enlaces.
 * - Las columnas: dos desde 720 px, en el orden de lectura de arriba abajo; debajo, una (sin `column-count`).
 */
const HOJA = `.axs-enlace:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 3px;
}
.axs-enlace-flecha {
  display: inline-flex;
  flex: none;
}
.axs-enlace-flecha[data-mueve] {
  transition: transform 150ms ${EASE};
}
@media (hover: hover) {
  .axs-enlace:hover .axs-enlace-flecha[data-mueve] {
    transform: translate(2px, -2px);
  }
}
.axs-enlaces-lista > li {
  break-inside: avoid;
}
@media (min-width: 720px) {
  .axs-enlaces-lista[data-columnas="2"] {
    column-count: 2;
    column-gap: clamp(32px, 5vw, 72px);
  }
}`;

export function HojaDeLosEnlaces() {
  return (
    <style href="axs-enlaces" precedence="default">
      {HOJA}
    </style>
  );
}

export const SECCION: CSSProperties = {
  fontFamily: "var(--fuente-texto)",
  background: "var(--fondo)",
  padding: "clamp(64px,9vw,112px) clamp(20px,5vw,64px)",
};

const TITULO: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 500,
  fontSize: "clamp(28px,3.8vw,46px)",
  lineHeight: 1.08,
  letterSpacing: "-.01em",
  color: "var(--texto)",
  textWrap: "balance",
};

const BAJADA: CSSProperties = {
  margin: "14px 0 0",
  maxWidth: "52ch",
  fontSize: "clamp(16px,1.5vw,18px)",
  lineHeight: 1.6,
  color: "var(--texto-secundario)",
  textWrap: "pretty",
};

export function idDelTitulo(ancla: string): string {
  return `${ancla}-titulo`;
}

/** El título y la bajada, si los hay. Centrados o a la izquierda, según la forma de la sección. */
export function Encabezado({ seccion, alineacion }: { seccion: SeccionDeEnlaces; alineacion: "center" | "left" }) {
  if (seccion.titulo === null && seccion.bajada === null) return null;
  return (
    <Reveal
      desplazamiento={14}
      duracion={0.7}
      style={{ textAlign: alineacion, marginBottom: "clamp(28px,4vw,44px)", ...(alineacion === "center" ? { marginInline: "auto", maxWidth: 560 } : {}) }}
    >
      {seccion.titulo === null ? null : (
        <h2 id={idDelTitulo(anclaDe(seccion.tipo))} style={TITULO}>
          {seccion.titulo}
        </h2>
      )}
      {seccion.bajada === null ? null : <p style={{ ...BAJADA, ...(alineacion === "center" ? { marginInline: "auto" } : {}) }}>{seccion.bajada}</p>}
    </Reveal>
  );
}

const FILA: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 16,
  minHeight: 60,
  padding: "16px 4px",
  fontFamily: "var(--fuente-texto)",
  fontSize: 18,
  fontWeight: 500,
  lineHeight: 1.3,
  color: "var(--texto)",
  textDecoration: "none",
};

/** El relleno del destacado: el del botón principal (`BotonDeAccion`, D94 del proyecto 3), con el texto que va sobre el acento. */
const FILA_DESTACADA: CSSProperties = {
  padding: "16px 22px",
  borderRadius: "var(--radio-lg, 20px)",
  background: "var(--acento-texto)",
  color: "var(--texto-sobre-acento)",
  fontWeight: 600,
  boxShadow: "var(--sombra-acento)",
};

/**
 * Un enlace de la lista: ícono, texto y `arrow-up-right`, entero un enlace a donde dice su acción. Lo que abre en otra pestaña
 * (WhatsApp y las direcciones) lleva `rel="noopener noreferrer"`: la página de destino no recibe ni la ventana de origen ni la
 * dirección de este sitio. El nombre del enlace es su texto; el ícono y la flecha no se leen. Las filas comunes van separadas
 * por una línea fina de `--borde-tenue`; el destacado va relleno y sin línea, con aire arriba y abajo.
 */
export function FilaDeEnlace({ enlace, ajustes, posicion }: { enlace: EnlaceDeLaSeccion; ajustes: Ajustes; posicion: number }) {
  const atributos = atributosDeAccion(enlace.accion, ajustes);
  const colorDelTexto = enlace.destacado ? "var(--texto-sobre-acento)" : "var(--texto)";
  return (
    <li
      style={{
        margin: 0,
        padding: 0,
        listStyle: "none",
        ...(enlace.destacado ? { margin: "12px 0" } : { borderBottom: "1px solid var(--borde-tenue)" }),
      }}
    >
      <Reveal desplazamiento={14} duracion={0.7} delay={Math.min(posicion, 6) * 0.06}>
        <a
          {...atributos}
          {...(atributos.target === undefined ? {} : { rel: "noopener noreferrer" })}
          className="axs-enlace"
          style={{ ...FILA, ...(enlace.destacado ? FILA_DESTACADA : {}) }}
        >
          <Icono nombre={enlace.icono} size={24} peso="regular" color={enlace.destacado ? colorDelTexto : "var(--acento-texto)"} />
          <span style={{ flex: "1 1 auto", minWidth: 0, overflowWrap: "anywhere" }}>{enlace.texto}</span>
          <FlechaDeEnlace color={enlace.destacado ? colorDelTexto : "var(--texto-tenue)"} />
        </a>
      </Reveal>
    </li>
  );
}
