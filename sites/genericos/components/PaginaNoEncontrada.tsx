import type { CSSProperties } from "react";
import { PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

/**
 * El 404 de la aplicación genérica: una página neutra con una sola frase (D37), con la paleta `lapacho` y la tipografía del
 * molde de marca personal. Trae su paleta consigo porque se dibuja en tres lugares: en `app/global-not-found.tsx` (un host sin
 * sitio o una ruta que el proxy no sirve) y en el `not-found.tsx` del sitio y del muestrario (un slug que el CMS no tiene, un
 * sitio a medida, un parámetro del muestrario que no existe), que cuelgan de layouts con otra paleta o sin ninguna.
 */
export function PaginaNoEncontrada() {
  return (
    <main
      style={{
        ...(variablesDePaleta(PALETA_LAPACHO) as CSSProperties),
        minHeight: "100svh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "clamp(24px,6vw,64px)",
        background: "var(--fondo)",
      }}
    >
      <p style={{ margin: 0, fontFamily: "var(--fuente-titulos)", fontSize: "clamp(24px,3vw,32px)", lineHeight: 1.25, color: "var(--texto-secundario)", textAlign: "center" }}>
        {TEXTOS_DE_LA_APLICACION.noEncontrado}
      </p>
    </main>
  );
}
