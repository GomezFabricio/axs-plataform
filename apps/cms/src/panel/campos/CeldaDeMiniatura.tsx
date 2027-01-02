"use client";

import { Link, useConfig, useListDrawerContext } from "@payloadcms/ui";
import type { DefaultCellComponentProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { esMiniaturaValida } from "../miniaturas";

/**
 * La celda `miniatura` de la lista de videos (tarea 18b, DP27), por `admin.components.Cell`: en lugar del texto del
 * campo, el cuadro del video, o la ficha neutra de siempre (el ícono de reproducir) si todavía no tiene. Es la primera
 * columna, la que Payload convierte en el vínculo de la fila, y al reemplazar su celda hay que hacer lo que hace la
 * suya: en la lista, abrir el video; en el cajón de «elegir uno que ya está subido», elegirlo (`onSelect`).
 *
 * El valor guardado es entrada no confiable: solo se dibuja si es un JPEG válido (`esMiniaturaValida`), nunca otra
 * cosa. El vínculo lleva el nombre del video como nombre accesible, porque la celda no tiene texto.
 */
export const CeldaDeMiniatura: React.FC<DefaultCellComponentProps> = ({ cellData, collectionSlug, link, linkURL, rowData }) => {
  const { config } = useConfig();
  const { drawerSlug, onSelect } = useListDrawerContext();
  const nombre = typeof rowData["nombre"] === "string" ? rowData["nombre"] : "";
  const hayCuadro = typeof cellData === "string" && cellData !== "" && esMiniaturaValida(cellData);

  const imagen = hayCuadro ? (
    // Un `data:` ya validado: `next/image` no aporta nada acá.
    // eslint-disable-next-line @next/next/no-img-element
    <img alt="" className="axs-miniatura-celda__imagen" decoding="async" height={48} loading="lazy" src={cellData} width={72} />
  ) : (
    <span aria-hidden="true" className="axs-miniatura-celda__vacia">
      <i className="ph ph-play-circle" />
    </span>
  );

  if (link === false || link === undefined) return <span className="axs-miniatura-celda">{imagen}</span>;

  // En el cajón de elegir, la fila se elige; fuera de él, abre la ficha del video.
  if (drawerSlug && typeof onSelect === "function") {
    return (
      <button
        aria-label={nombre}
        className="axs-miniatura-celda axs-miniatura-celda--accion"
        onClick={() => onSelect({ collectionSlug, doc: rowData, docID: rowData["id"] })}
        type="button"
      >
        {imagen}
      </button>
    );
  }
  const direccion = linkURL ?? formatAdminURL({ adminRoute: config.routes.admin, path: `/collections/${collectionSlug}/${encodeURIComponent(String(rowData["id"]))}` });
  return (
    <Link aria-label={nombre} className="axs-miniatura-celda axs-miniatura-celda--accion" href={direccion} prefetch={false}>
      {imagen}
    </Link>
  );
};
