import type { CSSProperties } from "react";
import { PALETA_DECANTS_BOTELLA, variablesDePaleta } from "@axs/secciones/paletas";
import { CLASES_DE_LAS_FUENTES } from "@/lib/fuentes";
import "../globals.css";

// Copiado de `sites/perfumerias/casa-benitez/app/(vista-previa)/layout.tsx` (D18, D36), con la paleta Botella del sitio de decants (D18, D36).

/**
 * El layout raíz de las páginas de la vista previa: la vista al costado del editor (`/vista-previa/en-vivo`) y la que explica que la
 * vista previa venció (`/vista-previa/no-disponible`). No le pide nada al CMS ni mira el modo borrador ni las cookies de la vista
 * previa en una pestaña, que son de otra cosa (D108 del proyecto 3).
 *
 * Solo pone las fuentes, la hoja de estilos y una paleta del sitio en `<html>`, para `body` y para la página que explica que la vista
 * previa venció. La vista al costado trae encima la paleta, el movimiento y el scroll suave del contenido que dibuja
 * (`VistaDelBorrador`).
 */
export default function LayoutDeLaVistaPrevia({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={CLASES_DE_LAS_FUENTES} style={variablesDePaleta(PALETA_DECANTS_BOTELLA) as CSSProperties}>
      <body>{children}</body>
    </html>
  );
}
