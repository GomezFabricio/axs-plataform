"use client";

import type { ReactNode } from "react";
import type { ClaveEstilo } from "@axs/cms-client";
import { ContextoDeMovimiento } from "./seMueve";

/**
 * Le dice a todo lo que dibuja adentro el estilo de animación del sitio. Pone `data-movimiento` en un contenedor
 * que no ocupa lugar (`display: contents`): con el mismo valor la hoja de estilos del sitio apaga animaciones y
 * transiciones de CSS, igual que con el pedido de menos movimiento del dispositivo.
 */
export function ProveedorDeMovimiento({ estilo, children }: { estilo: ClaveEstilo; children: ReactNode }): ReactNode {
  return (
    <ContextoDeMovimiento value={estilo}>
      <div data-movimiento={estilo} style={{ display: "contents" }}>
        {children}
      </div>
    </ContextoDeMovimiento>
  );
}
