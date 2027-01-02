import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import { FUENTES_DE_AXS } from "@/lib/fuentes";
import { PALETA_DE_AXS } from "@/lib/paleta";
import "../globals.css";
import "../(vidriera)/vidriera.css";

// Copiado de `sites/perfumerias/decants/app/(vista-previa)/layout.tsx` (D23, D57), con las fuentes y la paleta del marco de Axs.

/** Nada de la vista previa se indexa: es el borrador de una persona (`robots.txt` bloquea además todo `/vista-previa`, D109 f). */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * El layout raíz de las páginas de la vista previa (D34): la pestaña (`/vista-previa/borrador`), la vista al costado del editor
 * (`/vista-previa/en-vivo`) y la que explica que la vista previa venció (`/vista-previa/no-disponible`). No le pide nada al CMS ni mira el
 * modo borrador ni las cookies, y no dibuja la cabecera ni el pie del marco: la vista previa es el contenido solo.
 *
 * Pone las fuentes, las hojas de estilos (la del sitio y la de la vidriera, que usan sus secciones) y la paleta del marco en `<html>`, para
 * `body` y para la página que explica que la vista previa venció. Cada vista trae encima la paleta y el movimiento del contenido que dibuja
 * (`VistaDelBorrador`).
 */
export default function LayoutDeLaVistaPrevia({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR" className={FUENTES_DE_AXS} style={estiloDeLaRaiz(PALETA_DE_AXS) as CSSProperties}>
      <body>{children}</body>
    </html>
  );
}
