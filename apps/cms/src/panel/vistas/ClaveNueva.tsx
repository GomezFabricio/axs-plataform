import { MinimalTemplate } from "@payloadcms/next/templates";
import { redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { LARGO_MINIMO_DE_CLAVE } from "../../claves/claveProvisoria";
import { debeCambiarSuClave } from "../../permisos/persona";
import { Logo } from "../componentes/Logo";
import { FormularioClaveNueva } from "./FormularioClaveNueva";

/**
 * La pantalla donde elige su contraseña nueva quien entró con una provisoria (`/admin/clave-nueva`).
 *
 * Excepción declarada a dos reglas del panel (L12 del preflight): no usa `exigirVista`, porque
 * `exigirVista` manda a esta misma pantalla a quien tiene la marca y se redirigiría a sí misma; y va en
 * `MinimalTemplate` y no en `DefaultTemplate`, porque quien tiene la marca todavía no tiene panel (ni
 * menú, ni espacio). Hace las tres comprobaciones que le tocan: sin sesión, al ingreso; sin la marca
 * (que `debeCambiarSuClave` lee de la base), al panel; con la marca, el formulario. No decide ninguna
 * seguridad: el servidor ya rechaza todo menos `POST /api/usuarios/clave-nueva` y salir.
 *
 * Una vista propia que no reemplaza a una de Payload sale sin plantilla
 * (`@payloadcms/next/dist/views/Root/getRouteData.js:113-127`): por eso se envuelve acá.
 */
export async function ClaveNueva({ initPageResult }: AdminViewServerProps): Promise<React.ReactElement> {
  const { req } = initPageResult;
  const { admin: adminRoute, api: apiRoute } = req.payload.config.routes;
  const { login, logout } = req.payload.config.admin.routes;
  const coleccionDePersonas = req.payload.config.admin.user;

  if (!req.user) redirect(formatAdminURL({ adminRoute, path: login as `/${string}` }));
  if (!(await debeCambiarSuClave(req))) redirect(formatAdminURL({ adminRoute }));

  return (
    <MinimalTemplate className="axs-clave-nueva">
      <div className="axs-pantalla">
        <Logo />
        <FormularioClaveNueva
          destino={formatAdminURL({ adminRoute })}
          largoMinimo={LARGO_MINIMO_DE_CLAVE}
          rutaDeSalir={formatAdminURL({ adminRoute, path: logout as `/${string}` })}
          urlDelEndpoint={`${formatAdminURL({ apiRoute })}/${coleccionDePersonas}/clave-nueva`}
        />
      </div>
    </MinimalTemplate>
  );
}
