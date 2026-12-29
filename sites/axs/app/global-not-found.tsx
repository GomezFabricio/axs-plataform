import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import { CabeceraDeAxs } from "@/components/CabeceraDeAxs";
import { PieDeAxs } from "@/components/PieDeAxs";
import { FUENTES_DE_AXS } from "@/lib/fuentes";
import { PALETA_DE_AXS } from "@/lib/paleta";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import "./globals.css";

// El 404 de todo el sitio (D61): sin layout común, Next dibuja este archivo entero, con su <html>. Lleva el marco de Axs (la cabecera con
// el botón de arrepentimiento y el pie), con la misma tipografía y paleta que el layout del grupo `(marco)`.
export const metadata: Metadata = { title: TEXTOS_DEL_SITIO.marca, robots: { index: false, follow: false } };

export default function GlobalNotFound() {
  return (
    <html lang="es-AR" className={FUENTES_DE_AXS} style={estiloDeLaRaiz(PALETA_DE_AXS) as CSSProperties}>
      <body>
        <CabeceraDeAxs />
        <main id="contenido" className="grid place-items-center px-[clamp(20px,5vw,56px)] py-16">
          <p className="m-0 max-w-[24ch] text-center font-[family-name:var(--fuente-titulos)] text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight tracking-tight text-[var(--texto)]">
            {TEXTOS_DEL_SITIO.noEncontrado}
          </p>
        </main>
        <PieDeAxs />
      </body>
    </html>
  );
}
