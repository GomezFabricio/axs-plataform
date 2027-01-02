import React from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * El ícono chico de la marca de Axs: un cuadrado redondeado con la "a", como el de la maqueta. Es
 * solo texto (sin SVG); decorativo, así que se esconde a los lectores de pantalla. El estilo está en
 * `panel.css` (`.axs-icono`). Reemplaza a `graphics.Icon` de Payload.
 */
export function Icono(): React.ReactElement {
  return (
    <span className="axs-icono" aria-hidden="true">
      {TEXTOS_DEL_PANEL.axs.inicial}
    </span>
  );
}
