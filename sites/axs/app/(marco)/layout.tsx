import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import { CabeceraDeAxs } from "@/components/CabeceraDeAxs";
import { PieDeAxs } from "@/components/PieDeAxs";
import { FUENTES_DE_AXS } from "@/lib/fuentes";
import { PALETA_DE_AXS } from "@/lib/paleta";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import "../globals.css";

// Sin `app/layout.tsx` común, un layout raíz por grupo de rutas (D61): este es el del marco de Axs, donde viven `/alta/**` y la página
// de arrepentimiento del proyecto 7, que así se dibujan aunque el CMS no responda. No le pide nada al CMS. El 7 suma los suyos
// (`(vidriera)`, `(vista-previa)`), con sus propias paletas.
export const metadata: Metadata = { title: TEXTOS_DEL_SITIO.marca };

export default function MarcoDeAxs({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR" className={FUENTES_DE_AXS} style={estiloDeLaRaiz(PALETA_DE_AXS) as CSSProperties}>
      <body>
        <a href="#contenido" className="saltar-al-contenido">
          {TEXTOS_DEL_SITIO.saltarAlContenido}
        </a>
        <CabeceraDeAxs />
        <main id="contenido">{children}</main>
        <PieDeAxs />
      </body>
    </html>
  );
}
