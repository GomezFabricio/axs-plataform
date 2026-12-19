import type { Ajustes } from "@axs/cms-client";
import { BotonDeAccion } from "./BotonDeAccion";

/**
 * La cabecera de un sitio genérico (diseño, sección 10): el logo del cliente si lo cargó y, si no, su nombre en la fuente
 * de los títulos; a la derecha, el botón de la cabecera. Sin menú (son de tres a seis secciones y un menú sería ruido) y en
 * el flujo de la página, no fija (D41): en el celular, una cabecera fija solo tapa contenido. Hasta 80 px de alto: el botón no se
 * achica y el nombre toma lo que queda, en una línea o, si no entra (en el celular, «Perfumería Acosta»), en dos, sin cortarse
 * con puntos suspensivos (D59 del molde de perfumerías). El campo acepta hasta 30 caracteres, que en dos líneas entran.
 */
/**
 * El tamaño del nombre según su largo, como el título de la portada: hasta 18 caracteres, el de siempre; más largo, en el
 * celular baja hasta 16 px, así los 30 que acepta el campo entran en dos líneas al lado del botón (a 390 px quedan unos 170 px).
 * En escritorio los dos llegan a 26 px.
 */
function tamanoDelNombre(nombre: string): string {
  return nombre.length <= 18 ? "clamp(20px,2.2vw,26px)" : "clamp(16px,2.2vw,26px)";
}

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
          style={{
            minWidth: 0,
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 2,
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
      <BotonDeAccion boton={cabecera.boton} ajustes={ajustes} variante="principal" estilo={{ flexShrink: 0 }} />
    </header>
  );
}
