"use client";

import { DefaultCell } from "@payloadcms/ui";
import type { DefaultCellComponentProps } from "payload";
import React from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * La celda `filename` de la lista de fotos (tarea 2 del sitio de decants), por `admin.components.Cell`: la de siempre de Payload,
 * con su miniatura y su vínculo (en la lista abre la foto; en el cajón de «elegir una que ya está subida», la elige), y debajo la
 * línea «Ilustrativa» si la foto está marcada como ilustrativa. En una foto sin marcar es la celda de Payload y nada más: no
 * agrega ni un nodo. Es la misma línea que dice la biblioteca (`Biblioteca.tsx`), así la persona la ve también al elegir la foto
 * de un producto.
 */
export const CeldaDeFoto: React.FC<DefaultCellComponentProps> = (props) => {
  const celda = <DefaultCell {...props} />;
  if (props.rowData?.["esIlustrativa"] !== true) return celda;
  return (
    <div className="axs-celda-de-foto">
      {celda}
      <span className="axs-celda-de-foto__marca">{TEXTOS_DEL_PANEL.axs.biblioteca.ilustrativa}</span>
    </div>
  );
};
