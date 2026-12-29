import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { SitioNoDisponible } from "@axs/cms-client";
import { ProveedorDeMovimiento, SitioNoDisponible as PaginaNoDisponible } from "@axs/secciones/basicos";
import { PALETA_NEUTRA, estiloDeLaRaiz } from "@axs/secciones/paletas";
import { LenisProvider } from "@/components/LenisProvider";
import { contenidoParaMostrar } from "@/lib/contenido";
import { CLASES_DE_LAS_FUENTES } from "@/lib/fuentes";
import { VIEWPORT_SIN_SERVICIO, metadatosDe, metadatosSinServicio, paletaDe, viewportDe } from "@/lib/metadatos";
import { sitioNoDisponibleDe } from "@/lib/sitioNoDisponible";
import "../globals.css";

// Copiado de `sites/perfumerias/casa-benitez/app/(sitio)/layout.tsx` (D18, D36).
//
// El layout raíz del sitio público (la portada). Las páginas de la vista previa tienen el suyo (`app/(vista-previa)`): este mira el
// modo borrador y la cookie de la vista previa en una pestaña, y sin modo borrador pide lo publicado.
//
// Lo que el sitio dice de sí mismo (título, descripciones, dirección, color de la barra) sale de los ajustes del CMS.
// `contenidoParaMostrar` se pide en cada función con la misma dirección y Next la responde una sola vez. Es lo publicado o, en la
// vista previa, el borrador: la paleta, el estilo de animación y los metadatos son los mismos que los de la página.
//
// Si el cliente no tiene el servicio disponible (el CMS responde `noDisponible`, sección 18 del diseño de cobros), el layout no pinta
// nada del sitio: dibuja la página neutra con la paleta neutra, sin la página, la cabecera ni el pie, con `noindex` y el color neutro
// en la barra del navegador. La página responde 200: una página del App Router no fija su estado (D61).
export async function generateMetadata(): Promise<Metadata> {
  const sitio = await contenidoParaMostrar().catch(sitioNoDisponibleDe);
  return sitio instanceof SitioNoDisponible ? metadatosSinServicio(sitio.mensaje) : metadatosDe(sitio.ajustes);
}

export async function generateViewport(): Promise<Viewport> {
  const sitio = await contenidoParaMostrar().catch(sitioNoDisponibleDe);
  return sitio instanceof SitioNoDisponible ? VIEWPORT_SIN_SERVICIO : viewportDe(sitio.ajustes);
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const sitio = await contenidoParaMostrar().catch(sitioNoDisponibleDe);
  if (sitio instanceof SitioNoDisponible) {
    return (
      <html lang="es" className={CLASES_DE_LAS_FUENTES} style={estiloDeLaRaiz(PALETA_NEUTRA) as CSSProperties}>
        <body>
          <PaginaNoDisponible mensaje={sitio.mensaje} />
        </body>
      </html>
    );
  }
  const { ajustes } = sitio;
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
