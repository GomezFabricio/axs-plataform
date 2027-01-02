import type { CSSProperties } from "react";
import { PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { TIPOGRAFIAS } from "@/lib/tipografias";
import "../../../../globals.css";

/**
 * El layout raíz de las páginas de la vista previa (DP14, D108 del proyecto 3): hoy la que explica que la vista previa venció
 * (`/vista-previa/no-disponible`) y, con la tarea 9b, las de la vista al costado del editor. No le pide nada al CMS ni mira el
 * modo borrador ni las cookies de la vista previa en una pestaña, que son de otra cosa: colgada del layout del sitio, la página
 * de «venció» se dibujaría con el contenido del sitio sin publicar y su error.
 *
 * Solo pone las fuentes de marca personal, la hoja de estilos y la paleta `lapacho` en `<html>`, para `body` y para la página que
 * explica que la vista previa venció: no sabe de qué molde es el sitio, y no lo necesita para un texto.
 */
export default function LayoutDeLaVistaPrevia({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={TIPOGRAFIAS.marcaPersonal.clases} style={variablesDePaleta(PALETA_LAPACHO) as CSSProperties}>
      <body>{children}</body>
    </html>
  );
}
