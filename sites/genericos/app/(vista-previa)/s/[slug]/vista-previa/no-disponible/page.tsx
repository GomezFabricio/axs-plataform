import type { Metadata } from "next";
import { VistaNoDisponible } from "@/components/VistaNoDisponible";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

// Copia de `sites/influencers/sabrina/app/(vista-previa)/vista-previa/no-disponible/page.tsx` (DP16, D50), con los textos de la
// aplicación (DP13).

export const metadata: Metadata = {
  title: TEXTOS_DE_LA_APLICACION.tituloDeLaVistaPrevia,
  robots: { index: false, follow: false },
};

/**
 * Lo que se ve cuando la vista previa del panel venció o no se pudo abrir (`VistaNoDisponible`): nunca el sitio publicado en lugar del
 * borrador. Los textos son los de la aplicación (`lib/textosDeLaAplicacion.ts`).
 */
export default function VistaPreviaNoDisponible() {
  return <VistaNoDisponible titulo={TEXTOS_DE_LA_APLICACION.tituloDeLaVistaPrevia} explicacion={TEXTOS_DE_LA_APLICACION.explicacionDeLaVistaPrevia} />;
}
