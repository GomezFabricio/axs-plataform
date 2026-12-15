import { redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { debeCambiarSuClave } from "../../permisos/persona";
import { RUTA_DE_CLAVE_NUEVA } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * Reemplaza a `unauthorized` de Payload (`admin.components.views.unauthorized`): adonde Payload manda
 * a quien tiene sesión pero no puede entrar al panel. Con la marca de la contraseña provisoria no es
 * un error: le falta elegir la nueva, y se la lleva a elegirla. Con cualquier otra causa, un mensaje
 * claro con una sola salida: "Salir". No ofrece "Volver al inicio": Payload manda acá solo a quien no
 * puede entrar al panel (`canAccessAdmin` falso), así que `/admin` lo traería de vuelta a esta vista.
 * Es una vista de plantilla mínima, como la de Payload: no usa `exigirVista`.
 */
export async function SinAcceso({ initPageResult }: AdminViewServerProps): Promise<React.ReactElement> {
  const { req } = initPageResult;
  const { admin: adminRoute } = req.payload.config.routes;
  const { logout } = req.payload.config.admin.routes;

  if (await debeCambiarSuClave(req)) redirect(formatAdminURL({ adminRoute, path: RUTA_DE_CLAVE_NUEVA }));

  const textos = TEXTOS_DEL_PANEL.axs.sinAcceso;
  return (
    <div className="axs-pantalla">
      <h1 className="axs-pantalla__titulo">{textos.titulo}</h1>
      <div className="axs-pantalla__acciones">
        <a className="axs-boton axs-boton--principal" href={formatAdminURL({ adminRoute, path: logout as `/${string}` })}>
          {textos.salir}
        </a>
      </div>
    </div>
  );
}
