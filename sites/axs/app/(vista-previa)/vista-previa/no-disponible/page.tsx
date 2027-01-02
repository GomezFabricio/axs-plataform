import type { Metadata } from "next";
import { TEXTOS_DE_LA_VISTA_PREVIA } from "@/lib/textosDeLaVistaPrevia";

// Copiado de `sites/perfumerias/decants/app/(vista-previa)/vista-previa/no-disponible/page.tsx` (D23, D57), con las clases del sitio.

export const metadata: Metadata = {
  title: TEXTOS_DE_LA_VISTA_PREVIA.titulo,
  robots: { index: false, follow: false },
};

/**
 * Lo que se ve cuando la vista previa venció o no se pudo abrir: nunca el sitio publicado en lugar del borrador. Los textos son los del
 * sitio (`lib/textosDeLaVistaPrevia.ts`); el color y las fuentes, los de la paleta del marco.
 */
export default function VistaPreviaNoDisponible() {
  return (
    <main className="grid min-h-svh place-items-center bg-[var(--fondo)] p-[clamp(24px,6vw,80px)] text-[var(--texto)]">
      <div className="max-w-[34rem]">
        <h1 className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(30px,4vw,44px)] leading-[1.1] font-semibold tracking-tight text-balance">
          {TEXTOS_DE_LA_VISTA_PREVIA.titulo}
        </h1>
        <p className="mt-4 mb-0 font-[family-name:var(--fuente-texto)] text-[17px] leading-relaxed text-pretty text-[var(--texto-secundario)]">
          {TEXTOS_DE_LA_VISTA_PREVIA.explicacion}
        </p>
      </div>
    </main>
  );
}
