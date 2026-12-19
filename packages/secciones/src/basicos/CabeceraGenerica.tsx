import type { Ajustes } from "@axs/cms-client";
import { BotonDeAccion } from "./BotonDeAccion";

/**
 * La cabecera de un sitio genérico (diseño, sección 10): el logo del cliente si lo cargó y, si no, su nombre en la fuente
 * de los títulos; a la derecha, el botón de la cabecera. Sin menú (son de tres a seis secciones y un menú sería ruido) y en
 * el flujo de la página, no fija (D41): en el celular, una cabecera fija solo tapa contenido. Una sola línea de hasta 80 px.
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
          style={{
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontFamily: "var(--fuente-titulos)",
            fontWeight: 500,
            fontSize: "clamp(20px,2.2vw,26px)",
            lineHeight: 1.1,
            color: "var(--texto)",
          }}
        >
          {nombre}
        </span>
      )}
      <BotonDeAccion boton={cabecera.boton} ajustes={ajustes} variante="principal" />
    </header>
  );
}
