import React from "react";

/**
 * El encabezado de una vista de lista del panel: el título, una línea que dice qué hay en la pantalla y,
 * a la derecha, la acción principal (si la persona puede hacerla). El estilo está en `panel.css`.
 */
export function EncabezadoDeLaVista({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  /** La acción principal, si la hay. */
  children?: React.ReactNode;
}): React.ReactElement {
  return (
    <header className="axs-encabezado axs-encabezado--con-accion">
      <div>
        <h1 className="axs-encabezado__titulo" tabIndex={-1}>
          {titulo}
        </h1>
        {descripcion ? <p className="axs-encabezado__descripcion">{descripcion}</p> : null}
      </div>
      {children}
    </header>
  );
}
