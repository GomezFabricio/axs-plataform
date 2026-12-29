import type { CSSProperties, ReactNode } from "react";
import { Reveal } from "@axs/secciones/basicos";

/*
 * Lo que comparten las tres secciones propias del sitio de decants (sección 8 del diseño): la caja de la sección, el ancho de su
 * contenido y el encabezado de las que lo tienen. Los valores son los de las secciones del catálogo (tokens de la paleta, el
 * mismo aire y el mismo ancho), así una sección propia no se lee como de otro sitio. Ningún texto, color ni fuente está escrito acá.
 */

/**
 * La caja de una sección: el aire de siempre sobre `--fondo`. Quien quiere otro fondo lo pasa en `fondo`, y quien quiere más (o menos) aire
 * arriba y abajo, en `aire`.
 */
export function cajaDeLaSeccion(fondo: "var(--fondo)" | "var(--fondo-alterno)" = "var(--fondo)", aire = "clamp(72px,10vw,128px)"): CSSProperties {
  return { fontFamily: "var(--fuente-texto)", background: fondo, padding: `${aire} clamp(20px,5vw,64px)` };
}

/** El ancho del contenido: 1232 px, el contenedor de 1360 de la maqueta menos sus márgenes, como la cabecera, la vitrina y los enlaces con foto. */
export const ANCHO: CSSProperties = { maxWidth: 1232, margin: "0 auto" };

/** Un texto opcional que llegó en blanco es como no tenerlo: no deja una línea vacía ni un hueco. */
export function hayTexto(texto: string | null): texto is string {
  return texto !== null && texto.trim() !== "";
}

/** El `id` del título de una sección: el que nombra a la sección (`aria-labelledby`). */
export function idDelTitulo(ancla: string): string {
  return `${ancla}-titulo`;
}

/** El título de una sección con su propio lugar en la página: la fuente de títulos, grande y balanceada. */
const TITULO: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 400,
  fontSize: "clamp(30px,4.4vw,52px)",
  lineHeight: 1.08,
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

/** El título y, si la hay, la bajada, a la izquierda: la sección se lee de arriba abajo. */
export function Encabezado({ ancla, titulo, bajada = null }: { ancla: string; titulo: string; bajada?: string | null }): ReactNode {
  const hayBajada = hayTexto(bajada);
  return (
    <Reveal desplazamiento={14} duracion={0.7} style={{ marginBottom: "clamp(32px,5vw,56px)", maxWidth: 720 }}>
      <h2 id={idDelTitulo(ancla)} style={TITULO}>
        {titulo}
      </h2>
      {hayBajada ? (
        <p data-bajada="" style={BAJADA}>
          {bajada}
        </p>
      ) : null}
    </Reveal>
  );
}

/** Un botón que puede achicarse y partir su rótulo: sin eso, un texto largo se sale de su lugar y ensancha la página en el celular. */
export const BOTON_QUE_SE_ACHICA: CSSProperties = { flex: "0 1 auto", minWidth: 0, maxWidth: "100%", overflowWrap: "anywhere" };
