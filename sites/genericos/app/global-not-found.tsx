import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { PaginaNoEncontrada } from "@/components/PaginaNoEncontrada";
import { METADATOS_DEL_404 } from "@/lib/metadatos";
import { TIPOGRAFIAS } from "@/lib/tipografias";
import "./globals.css";

// El 404 de lo que no llega a ninguna ruta (DP14): un host sin sitio o una ruta que el proxy no sirve, que el proxy manda a un
// camino que no existe. Con un layout raíz por grupo de rutas no hay layout común: Next dibuja este archivo entero, con su
// <html>. Lo que una ruta de un sitio o del muestrario rechaza con `notFound()` lo dibuja el `not-found.tsx` de su grupo (D65).
export const metadata: Metadata = METADATOS_DEL_404;

export default function GlobalNotFound() {
  return (
    <html lang="es" className={TIPOGRAFIAS.marcaPersonal.clases} style={variablesDePaleta(PALETA_LAPACHO) as CSSProperties}>
      <body>
        <PaginaNoEncontrada />
      </body>
    </html>
  );
}
