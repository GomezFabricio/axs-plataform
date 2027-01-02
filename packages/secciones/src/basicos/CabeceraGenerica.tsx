import type { Ajustes } from "@axs/cms-client";
import { BotonDeAccion } from "./BotonDeAccion";

/**
 * El tamaño del nombre según su largo, como el título de la portada: hasta 18 caracteres, el de siempre; más largo, en el
 * celular baja hasta 16 px, así los 30 que acepta el campo entran en dos líneas al lado del botón (a 390 px quedan unos 170 px).
 * En escritorio los dos llegan a 26 px.
 */
function tamanoDelNombre(nombre: string): string {
  return nombre.length <= 18 ? "clamp(20px,2.2vw,26px)" : "clamp(16px,2.2vw,26px)";
}

/**
 * Lo que los estilos en línea no pueden decir: en escritorio el nombre va en dos líneas como mucho y el botón no se achica; debajo
 * de 480 px el botón se achica hasta la mitad de la fila y parte su texto en dos líneas, con menos aire (el `!important` le gana al
 * estilo en línea del botón), y el nombre puede ir en tres. Así el nombre más largo (30) entra entero al lado del botón más largo
 * (20), también en la Bodoni de perfumes, que es más ancha. Sin eso, a 390 px, «Estudio de Fotografía Lucía M.» con «Pedí tu
 * presupuesto» perdía el final del nombre (P3 de la revisión final). Tres líneas de 16 px entran en los 80 px de la cabecera.
 */
const HOJA = `[data-cabecera-generica] > [data-nombre] {
  -webkit-line-clamp: 2;
}
[data-cabecera-generica] > [data-boton-de-accion] {
  flex-shrink: 0;
}
@media (max-width: 479px) {
  [data-cabecera-generica] > [data-nombre] {
    -webkit-line-clamp: 3;
  }
  [data-cabecera-generica] > [data-boton-de-accion] {
    flex-shrink: 1;
    min-width: 0;
    max-width: 50%;
    padding: 10px 14px !important;
    gap: 8px !important;
  }
}`;

/**
 * La cabecera de un sitio genérico (diseño, sección 10): el logo del cliente si lo cargó y, si no, su nombre en la fuente
 * de los títulos; a la derecha, el botón de la cabecera. Sin menú (son de tres a seis secciones y un menú sería ruido) y en
 * el flujo de la página, no fija (D41): en el celular, una cabecera fija solo tapa contenido. Hasta 80 px de alto: el nombre toma
 * lo que deja el botón, en una línea o, si no entra (en el celular, «Perfumería Acosta»), en dos (tres debajo de 480 px), sin
 * cortarse con puntos suspensivos (D59 del molde de perfumerías). El campo acepta hasta 30 caracteres.
 */
export function CabeceraGenerica({ ajustes }: { ajustes: Ajustes }) {
  const { nombre, cabecera } = ajustes;
  return (
    <header
      data-cabecera-generica=""
      style={{
        display: "flex",
        flexWrap: "nowrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        maxHeight: 80,
        boxSizing: "border-box",
        padding: "clamp(10px,1.4vw,14px) clamp(20px,5vw,64px)",
      }}
    >
      {cabecera.logo ? (
        <img src={cabecera.logo.url} alt={cabecera.logo.textoAlternativo} style={{ display: "block", height: "auto", maxHeight: 48, maxWidth: "50%", width: "auto" }} />
      ) : (
        <span
          data-nombre=""
          style={{
            minWidth: 0,
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            textWrap: "balance",
            overflowWrap: "anywhere",
            fontFamily: "var(--fuente-titulos)",
            fontWeight: 500,
            fontSize: tamanoDelNombre(nombre),
            lineHeight: 1.1,
            color: "var(--texto)",
          }}
        >
          {nombre}
        </span>
      )}
      <style href="axs-cabecera-generica" precedence="default">
        {HOJA}
      </style>
      <BotonDeAccion boton={cabecera.boton} ajustes={ajustes} variante="principal" />
    </header>
  );
}
