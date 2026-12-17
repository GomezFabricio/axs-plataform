import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Mulish } from "next/font/google";
import { obtenerSitio } from "@axs/cms-client";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { variablesDePaleta } from "@axs/secciones/paletas";
import { LenisProvider } from "@/components/LenisProvider";
import { metadatosDe, paletaDe, viewportDe } from "@/lib/metadatos";
import { SLUG_DEL_SITIO } from "@/lib/sitio";
import "./globals.css";

// Serif editorial especifico (no Fraunces ni Instrument Serif, regla anti-IA).
const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--fuente-titulos",
  display: "swap",
});

// Sans humanista (no Inter, regla anti-IA).
const sans = Mulish({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--fuente-texto",
  display: "swap",
});

// Lo que el sitio dice de sí mismo (título, descripciones, dirección, color de la barra) sale de los ajustes del
// CMS. `obtenerSitio` se pide en cada función con la misma dirección y Next la responde una sola vez.
export async function generateMetadata(): Promise<Metadata> {
  return metadatosDe((await obtenerSitio(SLUG_DEL_SITIO)).ajustes);
}

export async function generateViewport(): Promise<Viewport> {
  return viewportDe((await obtenerSitio(SLUG_DEL_SITIO)).ajustes);
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { ajustes } = await obtenerSitio(SLUG_DEL_SITIO);
  // La paleta del sitio. Sus variables van en <html> para que `body` y `::selection` también las vean.
  return (
    <html lang="es" className={`${serif.variable} ${sans.variable}`} style={variablesDePaleta(paletaDe(ajustes)) as CSSProperties}>
      <body>
        <ProveedorDeMovimiento estilo={ajustes.estiloDeAnimacion}>
          <LenisProvider>{children}</LenisProvider>
        </ProveedorDeMovimiento>
      </body>
    </html>
  );
}
