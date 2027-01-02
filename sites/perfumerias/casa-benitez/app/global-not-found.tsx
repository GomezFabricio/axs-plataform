import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { PALETA_CASA_BENITEZ_PIEDRA, variablesDePaleta } from "@axs/secciones/paletas";
import { CLASES_DE_LAS_FUENTES } from "@/lib/fuentes";
import { TEXTOS_DEL_SITIO } from "@/lib/textosDelSitio";
import "./globals.css";

// Como `sites/genericos/app/global-not-found.tsx` (DP14 y D65 del proyecto 4), con la paleta Piedra y las fuentes de la demo.
//
// El 404 de una dirección que no existe. Con un layout raíz por grupo de rutas no hay layout común: Next dibuja este archivo entero,
// con su <html>. No le pide nada al CMS: la paleta es la Piedra del molde y la frase, la de `lib/textosDelSitio.ts` (D68).
export const metadata: Metadata = {
  title: TEXTOS_DEL_SITIO.noEncontrado,
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="es" className={CLASES_DE_LAS_FUENTES} style={variablesDePaleta(PALETA_CASA_BENITEZ_PIEDRA) as CSSProperties}>
      <body>
        <main
          style={{
            minHeight: "100svh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "clamp(24px,6vw,64px)",
            background: "var(--fondo)",
          }}
        >
          <p style={{ margin: 0, fontFamily: "var(--fuente-titulos)", fontSize: "clamp(26px,3.2vw,36px)", lineHeight: 1.2, color: "var(--texto)", textAlign: "center" }}>
            {TEXTOS_DEL_SITIO.noEncontrado}
          </p>
        </main>
      </body>
    </html>
  );
}
