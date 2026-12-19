import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";
import { TIPOGRAFIAS } from "@/lib/tipografias";
import "./globals.css";

// El 404 de la aplicación genérica (DP14): un host sin sitio, un slug que el CMS no tiene, un sitio a medida o una ruta que el
// proxy no sirve. Con un layout raíz por grupo de rutas no hay layout común del cual colgar un `not-found.tsx` (D108 del
// proyecto 3): Next dibuja este archivo entero, con su <html>. Una página neutra con una sola frase, con la paleta `lapacho` y
// las fuentes del molde de marca personal; no hay sitio del cual leer un texto (D37).

export const metadata: Metadata = {
  title: TEXTOS_DE_LA_APLICACION.noEncontrado,
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="es" className={TIPOGRAFIAS.marcaPersonal.clases} style={variablesDePaleta(PALETA_LAPACHO) as CSSProperties}>
      <body>
        <main style={{ minHeight: "100svh", display: "flex", alignItems: "center", justifyContent: "center", padding: "clamp(24px,6vw,64px)" }}>
          <p style={{ margin: 0, fontFamily: "var(--fuente-titulos)", fontSize: "clamp(24px,3vw,32px)", lineHeight: 1.25, color: "var(--texto-secundario)", textAlign: "center" }}>
            {TEXTOS_DE_LA_APLICACION.noEncontrado}
          </p>
        </main>
      </body>
    </html>
  );
}
