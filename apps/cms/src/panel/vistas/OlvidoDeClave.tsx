import { redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * Reemplaza a `forgot` de Payload (`admin.components.views.forgot`): la pantalla de "¿Te olvidaste la
 * contraseña?". Mientras el panel no envíe correos, el formulario de Payload (correo y "Enviar") no
 * lleva a nada, así que acá queda solo el texto que manda a pedir la contraseña provisoria y el enlace
 * para volver al ingreso. La ruta `/admin/forgot` sigue andando, y el endpoint de olvido de Payload
 * (`POST /api/usuarios/forgot-password`) no se toca: del recorte solo depende la pantalla.
 *
 * Quien ya tiene sesión no tiene nada que hacer acá: va al panel (si le falta elegir la contraseña
 * nueva, el panel lo lleva ahí).
 */
export function OlvidoDeClave({ initPageResult }: AdminViewServerProps): React.ReactElement {
  const { req } = initPageResult;
  const { admin: adminRoute } = req.payload.config.routes;
  const { login } = req.payload.config.admin.routes;

  if (req.user) redirect(formatAdminURL({ adminRoute }));

  const textos = TEXTOS_DEL_PANEL.authentication;
  return (
    <div className="axs-pantalla">
      <div>
        <h1 className="axs-pantalla__titulo">{textos.forgotPassword}</h1>
        <p className="axs-pantalla__descripcion">{textos.forgotPasswordEmailInstructions}</p>
      </div>
      <div className="axs-pantalla__acciones">
        <a className="axs-boton axs-boton--principal" href={formatAdminURL({ adminRoute, path: login as `/${string}` })}>
          {textos.backToLogin}
        </a>
      </div>
    </div>
  );
}
