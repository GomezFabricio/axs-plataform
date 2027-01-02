import type { Metadata } from "next";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

// Copia de `sites/influencers/sabrina/app/(vista-previa)/vista-previa/no-disponible/page.tsx` (DP16, D50), con los textos de la
// aplicación (DP13).

export const metadata: Metadata = {
  title: TEXTOS_DE_LA_APLICACION.tituloDeLaVistaPrevia,
  robots: { index: false, follow: false },
};

/**
 * Lo que se ve cuando la vista previa venció o no se pudo abrir: nunca el sitio publicado en lugar del borrador. Los textos son
 * los de la aplicación (`lib/textosDeLaAplicacion.ts`); el color y las fuentes, los de su paleta.
 */
export default function VistaPreviaNoDisponible() {
  return (
    <main
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        padding: "clamp(24px,6vw,80px)",
        background: "var(--fondo)",
        color: "var(--texto)",
      }}
    >
      <div style={{ maxWidth: "34rem" }}>
        <h1 style={{ margin: 0, fontFamily: "var(--fuente-titulos)", fontWeight: 500, fontSize: "clamp(30px,4vw,44px)", lineHeight: 1.1 }}>
          {TEXTOS_DE_LA_APLICACION.tituloDeLaVistaPrevia}
        </h1>
        <p style={{ margin: "16px 0 0", fontFamily: "var(--fuente-texto)", color: "var(--texto-secundario)", fontSize: 17, lineHeight: 1.6 }}>
          {TEXTOS_DE_LA_APLICACION.explicacionDeLaVistaPrevia}
        </p>
      </div>
    </main>
  );
}
