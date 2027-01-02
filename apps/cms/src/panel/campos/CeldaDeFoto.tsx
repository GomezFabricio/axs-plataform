"use client";

import { DefaultCell, useListDrawerContext } from "@payloadcms/ui";
import type { DefaultCellComponentProps } from "payload";
import React from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * La celda `filename` de la lista de fotos (tarea 2 del sitio de decants), por `admin.components.Cell`: la de siempre de Payload,
 * con su miniatura y su vínculo, y debajo la línea «Ilustrativa» si la foto está marcada como ilustrativa. En una foto sin marcar
 * es la celda de Payload y nada más: no agrega ni un nodo. Es la misma línea que dice la biblioteca (`Biblioteca.tsx`), así la
 * persona la ve también al elegir la foto de un producto.
 *
 * Payload solo le da la acción de elegir a su propia celda (`RenderDefaultCell`); con una celda propia, `renderCell` le pasa
 * `link: true` y nada más, y dentro del cajón de «elegir una que ya está subida» el clic abriría la foto en lugar de elegirla.
 * Por eso hace lo mismo que `RenderDefaultCell`: dentro del cajón, sin vínculo y con un clic que llama a `onSelect`; fuera, la
 * celda recibe lo que Payload le pasó.
 */
export const CeldaDeFoto: React.FC<DefaultCellComponentProps> = (props) => {
  const { drawerSlug, onSelect } = useListDrawerContext();
  const paraElegir =
    drawerSlug && props.link !== false
      ? {
          className: "default-cell__first-cell",
          link: false,
          onClick: () => {
            if (typeof onSelect === "function") onSelect({ collectionSlug: props.collectionSlug, doc: props.rowData, docID: props.rowData["id"] });
          },
        }
      : {};
  const celda = <DefaultCell {...props} {...paraElegir} />;
  if (props.rowData?.["esIlustrativa"] !== true) return celda;
  return (
    <div className="axs-celda-de-foto">
      {celda}
      <span className="axs-celda-de-foto__marca">{TEXTOS_DEL_PANEL.axs.biblioteca.ilustrativa}</span>
    </div>
  );
};
