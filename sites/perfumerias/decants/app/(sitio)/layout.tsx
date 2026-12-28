import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import { LenisProvider } from "@/components/LenisProvider";
import { contenidoParaMostrar } from "@/lib/contenido";
import { CLASES_DE_LAS_FUENTES } from "@/lib/fuentes";
import { metadatosDe, paletaDe, viewportDe } from "@/lib/metadatos";
import "../globals.css";

// Copiado de `sites/perfumerias/casa-benitez/app/(sitio)/layout.tsx` (D18, D36).
//
// El layout raíz del sitio público (la portada). Las páginas de la vista previa tienen el suyo (`app/(vista-previa)`): este mira el
// modo borrador y la cookie de la vista previa en una pestaña, y sin modo borrador pide lo publicado.
//
// Lo que el sitio dice de sí mismo (título, descripciones, dirección, color de la barra) sale de los ajustes del CMS.
// `contenidoParaMostrar` se pide en cada función con la misma dirección y Next la responde una sola vez. Es lo publicado o, en la
// vista previa, el borrador: la paleta, el estilo de animación y los metadatos son los mismos que los de la página.
export async function generateMetadata(): Promise<Metadata> {
  return metadatosDe((await contenidoParaMostrar()).ajustes);
}

export async function generateViewport(): Promise<Viewport> {
  return viewportDe((await contenidoParaMostrar()).ajustes);
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { ajustes } = await contenidoParaMostrar();
  // La paleta del sitio y, con la clave, su banda de estudio (D7 del rediseño). Sus variables van en <html> para que `body` y `::selection` también las vean.
  return (
    <html lang="es" className={CLASES_DE_LAS_FUENTES} style={estiloDeLaRaiz(paletaDe(ajustes), ajustes.paleta) as CSSProperties}>
      <body>
        <ProveedorDeMovimiento estilo={ajustes.estiloDeAnimacion}>
          <LenisProvider>{children}</LenisProvider>
        </ProveedorDeMovimiento>
      </body>
    </html>
  );
}
