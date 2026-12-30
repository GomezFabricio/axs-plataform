"use client";

import type { CSSProperties } from "react";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import { FUENTES_DE_AXS } from "@/lib/fuentes";
import { PALETA_DE_AXS } from "@/lib/paleta";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

// Lo que se ve si falla un layout raíz (el de la vidriera lanza cuando el CMS responde 500 y no hay caché): Next dibuja este archivo
// entero, con su <html>, en lugar del layout que falló; sin él, dibujaba su página de fábrica, en inglés. No pide nada al CMS, que puede
// ser lo que falló: la frase y el botón son de `lib/textos.ts`, con la paleta clara del marco (D89, el patrón de decants). No muestra qué
// falló. El botón de arrepentimiento sigue en su propia página, que no depende del CMS.
export default function ErrorGlobal({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-AR" className={FUENTES_DE_AXS} style={estiloDeLaRaiz(PALETA_DE_AXS) as CSSProperties}>
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "var(--fondo)",
          color: "var(--texto)",
          fontFamily: "var(--fuente-texto), system-ui, sans-serif",
        }}
      >
        <main style={{ textAlign: "center" }}>
          <h1 style={{ margin: "0 0 24px", fontFamily: "var(--fuente-titulos), system-ui, sans-serif", fontSize: "clamp(1.5rem, 3.5vw, 2.25rem)", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
            {TEXTOS_DEL_SITIO.errorGlobal.mensaje}
          </h1>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              minHeight: 48,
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
            {TEXTOS_DEL_SITIO.errorGlobal.reintentar}
          </button>
        </main>
      </body>
    </html>
  );
}
