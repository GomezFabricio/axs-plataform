"use client";

import type { CSSProperties } from "react";
import { PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

/**
 * Lo que se ve si falla el layout raíz (S2 de la revisión final): Next dibuja este archivo entero, con su `<html>`, en lugar del
 * layout que falló; sin él, dibujaba su página en inglés. No pide nada al CMS (puede ser lo que falló): es la excepción a «todo texto
 * sale del CMS» (D104), una frase neutra y un botón que vuelve a intentar, con la paleta clara del sitio y las fuentes del sistema.
 * No muestra qué falló.
 */
export default function ErrorGlobal({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es" style={variablesDePaleta(PALETA_LAPACHO) as CSSProperties}>
      <body style={{ margin: 0, minHeight: "100svh", display: "grid", placeItems: "center", padding: 24, background: "var(--fondo)", color: "var(--texto)", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ textAlign: "center" }}>
          <p style={{ margin: "0 0 20px", fontSize: 18, lineHeight: 1.5 }}>{TEXTOS_DE_LA_APLICACION.errorGlobal}</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              padding: "14px 24px",
              border: 0,
              borderRadius: "var(--radio-pill, 999px)",
              background: "var(--acento-texto)",
              color: "var(--texto-sobre-acento)",
              font: "inherit",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {TEXTOS_DE_LA_APLICACION.volverAIntentar}
          </button>
        </main>
      </body>
    </html>
  );
}
