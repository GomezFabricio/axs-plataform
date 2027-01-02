import React from "react";

/** Lo que la fila necesita de una foto: su dirección y su texto alternativo. */
export interface FotoDeLaFila {
  url: string;
  texto: string;
}

export interface PropsDeLaFila {
  texto: string;
  /** El ícono de Phosphor del tipo, sin `ph-`: se ve cuando la sección no tiene fotos. */
  icono: string;
  foto: FotoDeLaFila | null;
  oculta: boolean;
}

/**
 * Cómo se ve la cabecera de una sección en la lista (presentación): su primera foto, o el ícono de su tipo si no
 * tiene, y su nombre con «(oculta)» si el público no la ve. La foto es decoración (el nombre ya dice qué sección es).
 */
export function VistaDeLaFila({ texto, icono, foto, oculta }: PropsDeLaFila): React.ReactElement {
  return (
    <span className={`axs-fila-de-seccion${oculta ? " axs-fila-de-seccion--oculta" : ""}`}>
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" className="axs-fila-de-seccion__foto" decoding="async" height={40} loading="lazy" src={foto.url} width={40} />
      ) : (
        <span aria-hidden="true" className="axs-fila-de-seccion__icono">
          <i className={`ph ph-${icono}`} />
        </span>
      )}
      <span className="axs-fila-de-seccion__texto">{texto}</span>
    </span>
  );
}
