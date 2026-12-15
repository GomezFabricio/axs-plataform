import React from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.acceso;

/**
 * La fila de la contraseña del bloque «Acceso»: el ícono, el título, lo que se puede hacer y, a la derecha,
 * la acción. Es solo presentación y no usa ganchos: la dibujan el servidor (la ficha propia) y el cliente
 * (`FilaDeRestablecer`, que actualiza la nota de la provisoria pendiente).
 */
export function FilaDeAcceso({
  detalle,
  pendiente,
  children,
}: {
  detalle: string;
  /** Lo que dice la ficha de una provisoria sin estrenar, si hay. */
  pendiente?: string | null;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="axs-acceso__fila">
      <i aria-hidden="true" className="ph ph-key" />
      <span className="axs-fila__texto">
        <span className="axs-fila__titulo">{TEXTOS.contrasena}</span>
        <span className="axs-fila__detalle">{detalle}</span>
        {pendiente ? <span className="axs-fila__detalle">{pendiente}</span> : null}
      </span>
      {children}
    </div>
  );
}
