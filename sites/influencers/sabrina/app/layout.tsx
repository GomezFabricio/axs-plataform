import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Mulish } from "next/font/google";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { variablesDePaleta } from "@axs/secciones/paletas";
import { LenisProvider } from "@/components/LenisProvider";
import { contenidoParaMostrar } from "@/lib/contenido";
import { metadatosDe, paletaDe, viewportDe } from "@/lib/metadatos";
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
// CMS. `contenidoParaMostrar` se pide en cada función con la misma dirección y Next la responde una sola vez. Es lo
// publicado o, en la vista previa, el borrador: la paleta, el estilo de animación y los metadatos son los mismos
// que los de la página.
export async function generateMetadata(): Promise<Metadata> {
  return metadatosDe((await contenidoParaMostrar()).ajustes);
}

export async function generateViewport(): Promise<Viewport> {
  return viewportDe((await contenidoParaMostrar()).ajustes);
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { ajustes } = await contenidoParaMostrar();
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
