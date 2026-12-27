import type { Metadata } from "next";
import { TEXTOS_DE_LA_VISTA_PREVIA } from "@/lib/textosDeLaVistaPrevia";

// Copiado de `sites/perfumerias/casa-benitez/app/(vista-previa)/vista-previa/no-disponible/page.tsx` (D18, D36).

export const metadata: Metadata = {
  title: TEXTOS_DE_LA_VISTA_PREVIA.titulo,
  robots: { index: false, follow: false },
};

/**
 * Lo que se ve cuando la vista previa venció o no se pudo abrir: nunca el sitio publicado en lugar del borrador. Los
 * textos son los del sitio (`lib/textosDeLaVistaPrevia.ts`); el color y las fuentes, los de su paleta.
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
          {TEXTOS_DE_LA_VISTA_PREVIA.titulo}
        </h1>
        <p style={{ margin: "16px 0 0", fontFamily: "var(--fuente-texto)", color: "var(--texto-secundario)", fontSize: 17, lineHeight: 1.6 }}>
          {TEXTOS_DE_LA_VISTA_PREVIA.explicacion}
        </p>
      </div>
    </main>
  );
}
