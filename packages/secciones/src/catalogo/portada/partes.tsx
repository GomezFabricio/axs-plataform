import type { Ajustes, SeccionDePortada } from "@axs/cms-client";
import type { CSSProperties } from "react";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { Reveal } from "../../basicos/Reveal";

/*
 * Las piezas de texto de las dos portadas (diseño, sección 8.1): el hero disciplinado de las reglas anti-IA, a lo sumo
 * cuatro elementos (copete, título, bajada y el grupo de los botones). Cada variante las acomoda a su manera; el texto
 * entra escalonado, 70 ms entre una pieza y la siguiente, subiendo 14 px.
 */

/** La entrada del texto: más corta y más cerca que la de siempre (diseño, sección 8). */
const ENTRADA = { desplazamiento: 14, duracion: 0.7 } as const;
const ESCALON = 0.07;

/**
 * El tamaño del título según su largo: un saludo corto («Hola, soy Rocío.») puede ir grande; uno de 60 caracteres, en ese
 * tamaño, pasaría de tres líneas. El tope de 88 px queda debajo del techo de 96 px para un título de portada.
 */
function tamanoDelTitulo(titulo: string): string {
  if (titulo.length <= 24) return "clamp(44px,6.2vw,88px)";
  if (titulo.length <= 40) return "clamp(40px,4.9vw,68px)";
  return "clamp(34px,3.9vw,54px)";
}

const COPETE: CSSProperties = {
  margin: "0 0 20px",
  fontSize: 15,
  fontWeight: 600,
  lineHeight: 1.4,
  letterSpacing: ".01em",
  color: "var(--acento-texto)",
};

const BAJADA: CSSProperties = {
  margin: 0,
  maxWidth: "34em",
  fontSize: "clamp(17px,1.45vw,20px)",
  lineHeight: 1.6,
  color: "var(--texto-secundario)",
  textWrap: "pretty",
};

/** El copete y el título, en ese orden. Sin copete, el título sube y abre la portada. */
export function CopeteYTitulo({ seccion }: { seccion: SeccionDePortada }) {
  return (
    <>
      {seccion.copete === null ? null : (
        <Reveal {...ENTRADA}>
          <p style={COPETE}>{seccion.copete}</p>
        </Reveal>
      )}
      <Reveal {...ENTRADA} delay={ESCALON}>
        <h1
          style={{
            margin: 0,
            fontFamily: "var(--fuente-titulos)",
            fontWeight: 400,
            fontSize: tamanoDelTitulo(seccion.titulo),
            lineHeight: 1.04,
            letterSpacing: "-.02em",
            color: "var(--texto)",
            textWrap: "balance",
          }}
        >
          {seccion.titulo}
        </h1>
      </Reveal>
    </>
  );
}

/**
 * La bajada y los botones. Los botones van en un solo grupo: cuenta como un elemento aunque traiga dos. La separación entre
 * el título y la bajada la pone cada variante con `claseDeLaBajada` (cambia entre el escritorio y el celular).
 */
export function BajadaYBotones({ seccion, ajustes, claseDeLaBajada }: { seccion: SeccionDePortada; ajustes: Ajustes; claseDeLaBajada: string }) {
  return (
    <>
      <Reveal {...ENTRADA} delay={ESCALON * 2} className={claseDeLaBajada}>
        <p style={BAJADA}>{seccion.bajada}</p>
      </Reveal>
      <Reveal {...ENTRADA} delay={ESCALON * 3}>
        <div data-botones="" style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: "clamp(28px,3vw,40px)" }}>
          <BotonDeAccion boton={seccion.botonPrincipal} ajustes={ajustes} variante="principal" />
          {seccion.botonSecundario === null ? null : <BotonDeAccion boton={seccion.botonSecundario} ajustes={ajustes} variante="secundario" />}
        </div>
      </Reveal>
    </>
  );
}

/** La entrada de la foto de una portada: aparece y se asienta, de 1,02 a 1, sin subir. Sin parallax. */
export const ENTRADA_DE_LA_FOTO = { desplazamiento: 0, escala: 1.02, duracion: 1 } as const;
