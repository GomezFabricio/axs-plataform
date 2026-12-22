import { ETIQUETAS_DE_RED, anclaDe, type Red } from "@axs/cms-client/claves";
import type { Ajustes, SeccionDe } from "@axs/cms-client";
import type { CSSProperties, ReactNode } from "react";
import { hayArchivo } from "../../archivos";
import { atributosDeAccion } from "../../enlaces";
import { Icono } from "../../basicos/Icono";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { Reveal } from "../../basicos/Reveal";
import { tonoDeLaSilueta } from "../galeria/partes";

/*
 * Lo que comparten las dos formas de la sección de contenidos (diseño, sección 8.6): el encabezado, la pieza (su portada vertical y,
 * debajo, el título y el ícono de la red) y qué piezas se dibujan.
 *
 * La sección no reproduce video: el sitio no aloja los videos del creador, lleva a la publicación. Cada pieza es entera un enlace a
 * su dirección, que se abre en otra pestaña sin pasarle a la página de destino ni la ventana de origen ni este sitio. Lo único
 * que va encima de una portada es la portada misma: el título y el ícono de la red van siempre debajo, nunca como etiqueta sobre
 * la foto.
 */

export type SeccionDeContenidos = SeccionDe<"contenidos">;
export type PiezaDeLaSeccion = SeccionDeContenidos["piezas"][number];

/** Qué ícono lleva cada red (diseño, sección 8.6): el de su marca, y el de un enlace para `otra`. */
export const ICONO_DE_RED: Readonly<Record<Red, string>> = {
  instagram: "instagram-logo",
  tiktok: "tiktok-logo",
  youtube: "youtube-logo",
  otra: "link",
};

/**
 * Las piezas que se dibujan: las que tienen portada y, en la vista previa, las que todavía no la tienen (`null`, su silueta). Una
 * portada cuyo archivo ya no está (la dirección vacía, D74) saca la pieza: dejaría un lugar vacío con un título suelto.
 */
export function piezasQueSeVen(piezas: readonly PiezaDeLaSeccion[]): PiezaDeLaSeccion[] {
  return piezas.filter((pieza) => pieza.portada === null || hayArchivo(pieza.portada));
}

export function idDelTitulo(ancla: string): string {
  return `${ancla}-titulo`;
}

export const SECCION: CSSProperties = {
  fontFamily: "var(--fuente-texto)",
  background: "var(--fondo)",
  padding: "clamp(72px,10vw,128px) clamp(20px,5vw,64px)",
};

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
  margin: "14px 0 0",
  maxWidth: "52ch",
  fontSize: "clamp(16px,1.5vw,18px)",
  lineHeight: 1.6,
  color: "var(--texto-secundario)",
  textWrap: "pretty",
};

/** El título y la bajada, si la hay. Sin envolver en `Reveal`: lo usa la tira, que lo lleva en su encabezado. */
export function TituloYBajada({ seccion }: { seccion: SeccionDeContenidos }): ReactNode {
  return (
    <div style={{ maxWidth: 640 }}>
      <h2 id={idDelTitulo(anclaDe(seccion.tipo))} style={TITULO}>
        {seccion.titulo}
      </h2>
      {seccion.bajada === null ? null : <p style={BAJADA}>{seccion.bajada}</p>}
    </div>
  );
}

/** El título y la bajada con su entrada, para la cuadrícula. */
export function Encabezado({ seccion }: { seccion: SeccionDeContenidos }): ReactNode {
  return (
    <Reveal desplazamiento={14} duracion={0.7} style={{ marginBottom: "clamp(28px,4vw,48px)" }}>
      <TituloYBajada seccion={seccion} />
    </Reveal>
  );
}

/**
 * La hoja de las piezas: el foco del teclado (el enlace es la pieza entera) y el subrayado del título al pasar el puntero,
 * que es lo único que cambia (la portada no se mueve ni se oscurece).
 */
const HOJA = `.contenidos-pieza {
  display: block;
  color: inherit;
  text-decoration: none;
  border-radius: var(--radio-sm, 12px);
}
.contenidos-pieza:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 4px;
}
@media (hover: hover) {
  .contenidos-pieza:hover [data-titulo] {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }
}`;

export function HojaDeLasPiezas() {
  return (
    <style href="axs-contenidos" precedence="default">
      {HOJA}
    </style>
  );
}

/** Oculto a la vista y no a un lector de pantalla: recortado a nada, sin `display:none`. */
const SOLO_PARA_LECTORES: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

/**
 * Una pieza: un enlace a su publicación con la portada y, debajo, el título y el ícono de la red. `forma` es la proporción de la
 * portada (la tira la quiere 9:16; en la cuadrícula la pone la grilla). El nombre del enlace es el título y, después, el nombre de
 * la red (`ETIQUETAS_DE_RED`), oculto a la vista: el ícono no se lee. La portada sin foto es la silueta vertical con su play.
 */
export function PiezaDeContenido({
  pieza,
  ajustes,
  posicion,
  proporcion,
  llenar = false,
}: {
  pieza: PiezaDeLaSeccion;
  ajustes: Ajustes;
  posicion: number;
  /** La proporción de la portada, o nada si la pone la celda que la contiene. */
  proporcion?: string;
  /** La pieza llena la celda de su grilla: la portada ocupa lo que le deja el título. */
  llenar?: boolean;
}): ReactNode {
  const atributos = atributosDeAccion(pieza.accion, ajustes);
  return (
    <a {...atributos} rel="noopener noreferrer" className="contenidos-pieza" style={llenar ? { display: "flex", flex: "1 1 auto", minWidth: 0 } : undefined}>
      <figure style={{ margin: 0, display: "flex", flexDirection: "column", flex: llenar ? "1 1 auto" : undefined, minWidth: 0 }}>
        <div
          data-portada=""
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: "var(--radio-sm, 12px)",
            ...(proporcion === undefined ? { flex: "1 1 auto", minHeight: 0 } : { aspectRatio: proporcion }),
          }}
        >
          <div style={{ position: "absolute", inset: 0 }}>
            <ImagenOSilueta medio={pieza.portada} forma="vertical" motivo="video" recorte carga="lazy" tono={tonoDeLaSilueta(posicion)} />
          </div>
        </div>
        <figcaption style={{ position: "relative", display: "flex", alignItems: "flex-start", gap: 10, paddingTop: 12 }}>
          <span style={{ flex: "none", display: "inline-flex", marginTop: 3 }}>
            <Icono nombre={ICONO_DE_RED[pieza.red]} peso="regular" size={18} color="var(--acento-texto)" />
          </span>
          <span data-titulo="" style={{ minWidth: 0, fontSize: 15, fontWeight: 500, lineHeight: 1.4, color: "var(--texto)", overflowWrap: "anywhere" }}>
            {pieza.titulo}
          </span>{" "}
          <span data-red="" style={SOLO_PARA_LECTORES}>
            {ETIQUETAS_DE_RED[pieza.red]}
          </span>
        </figcaption>
      </figure>
    </a>
  );
}
