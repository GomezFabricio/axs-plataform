import type { Ajustes, SeccionDePortada } from "@axs/cms-client";
import type { CSSProperties } from "react";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";

/*
 * Las piezas de texto de las dos portadas (diseño, sección 8.1): el hero disciplinado de las reglas anti-IA, a lo sumo
 * cuatro elementos (copete, título, bajada y el grupo de los botones). Cada variante las acomoda a su manera. El texto no
 * tiene entrada: es lo primero que se ve, y tiene que estar en el HTML del servidor visible, sin esperar a que la página
 * hidrate (D69, se aparta del escalonado del diseño 8.1).
 */

/**
 * El tamaño del título según su largo, para que nunca pase de dos líneas (diseño 8.1): un saludo corto («Hola, soy Rocío.»)
 * puede ir grande; uno de 60 caracteres, el tope del campo, entra en dos líneas recién cerca de 44 px en escritorio y de
 * 26 px a 390. El tope de 88 px queda debajo del techo de 96 px para un título de portada.
 */
function tamanoDelTitulo(titulo: string): string {
  if (titulo.length <= 24) return "clamp(44px,6.2vw,88px)";
  if (titulo.length <= 40) return "clamp(32px,4.7vw,68px)";
  return "clamp(25px,3vw,44px)";
}

const COPETE: CSSProperties = {
  margin: "0 0 20px",
  fontSize: 15,
  fontWeight: 600,
  lineHeight: 1.4,
  letterSpacing: ".01em",
  color: "var(--acento-texto)",
};

/** Sin margen de arriba: la separación con el título la pone la clase de cada variante (`claseDeLaBajada`). */
const BAJADA: CSSProperties = {
  marginBottom: 0,
  marginLeft: 0,
  marginRight: 0,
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
      {seccion.copete === null ? null : <p style={COPETE}>{seccion.copete}</p>}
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
      <p className={claseDeLaBajada} style={BAJADA}>
        {seccion.bajada}
      </p>
      <div data-botones="" style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: "clamp(28px,3vw,40px)" }}>
        <BotonDeAccion boton={seccion.botonPrincipal} ajustes={ajustes} variante="principal" />
        {seccion.botonSecundario === null ? null : <BotonDeAccion boton={seccion.botonSecundario} ajustes={ajustes} variante="secundario" />}
      </div>
    </>
  );
}

/**
 * La entrada de la foto de una portada: parte visible y se asienta, de 1,02 a 1, sin subir ni aparecer (D69). Sin parallax.
 */
export const ENTRADA_DE_LA_FOTO = { desplazamiento: 0, escala: 1.02, duracion: 1, opacidadInicial: 1 } as const;
