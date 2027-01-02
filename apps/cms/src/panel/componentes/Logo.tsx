import React from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * La marca de Axs en la pantalla de ingreso: la palabra en Onest 700 con el acento. Es solo texto
 * (sin SVG); el estilo está en `panel.css` (`.axs-logo`). Reemplaza a `graphics.Logo` de Payload.
 */
export function Logo(): React.ReactElement {
  return <span className="axs-logo">{TEXTOS_DEL_PANEL.axs.marca}</span>;
}
