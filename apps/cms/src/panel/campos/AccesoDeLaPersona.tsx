import type { UIFieldServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { personaGuardada, puedeRestablecer } from "../../claves/endpoints";
import { resolverPersona } from "../../permisos/persona";
import { nombreVisible } from "../personas";
import { textoDeLaProvisoriaPendiente } from "../restablecer";
import { TEXTOS_DEL_PANEL } from "../textos";
import { DialogoRestablecer } from "./DialogoRestablecer";

const TEXTOS = TEXTOS_DEL_PANEL.axs.acceso;

/** El texto de un campo del documento, o `""` si no es un texto. */
function texto(data: Record<string, unknown> | undefined, campo: string): string {
  const valor = data?.[campo];
  return typeof valor === "string" ? valor : "";
}

/**
 * El bloque «Acceso» de la ficha de una persona (campo `ui` `acceso` de `usuarios`): lo que se hace con su
 * contraseña. Es un componente de servidor, y es él quien decide qué botón se ve:
 *
 * - En la ficha propia, «Cambiar»: lleva a la cuenta, donde Payload cambia la contraseña.
 * - En la de otra persona, «Restablecer» (genera una provisoria) solo si `puedeRestablecer` da verdadero, que
 *   es la misma comprobación del endpoint: `personas.editar`, no ser ella misma y poder administrarla. Si no,
 *   el bloque no se dibuja.
 * - En el alta, o sin sesión, nada.
 *
 * El botón es solo presentación: aunque se mostrara de más, quien decide es `POST /api/usuarios/:id/clave-provisoria`.
 * El botón «Cambiar contraseña» de Payload, que está más arriba en la ficha, no se toca (DP12).
 */
export async function AccesoDeLaPersona({ id, data, req }: UIFieldServerProps): Promise<React.ReactElement | null> {
  const idDeLaPersona = typeof id === "number" ? id : typeof id === "string" && /^\d+$/.test(id) ? Number(id) : undefined;
  if (idDeLaPersona === undefined || !req.user) return null;

  const { admin: rutaDelAdmin, api: rutaDeLaApi } = req.payload.config.routes;
  const esPropia = String(req.user.id) === String(idDeLaPersona);
  let detalle: string = TEXTOS.propia;
  let pendiente: string | null = null;
  let accion: React.ReactElement;

  if (esPropia) {
    accion = (
      <a className="axs-boton axs-boton--secundario" href={formatAdminURL({ adminRoute: rutaDelAdmin, path: "/account" })}>
        {TEXTOS.cambiar}
      </a>
    );
  } else {
    const actor = await resolverPersona(req);
    const objetivo = actor ? await personaGuardada(req, idDeLaPersona) : null;
    if (!actor || !objetivo || !puedeRestablecer(actor, objetivo)) return null;
    detalle = TEXTOS.deOtra;
    // Con la marca puesta, el vencimiento dice hasta cuándo sirve la provisoria; sin ella, es un dato viejo.
    pendiente = data?.["debeCambiarClave"] === true ? textoDeLaProvisoriaPendiente(texto(data, "vencimientoDeClaveProvisoria"), new Date()) : null;
    accion = (
      <DialogoRestablecer
        nombre={nombreVisible({ nombre: texto(data, "nombre"), email: texto(data, "email") })}
        urlDelEndpoint={`${formatAdminURL({ apiRoute: rutaDeLaApi })}/usuarios/${idDeLaPersona}/clave-provisoria`}
      />
    );
  }

  return (
    <section aria-labelledby="axs-acceso-titulo" className="axs-acceso">
      <h2 className="axs-acceso__titulo" id="axs-acceso-titulo">
        {TEXTOS.titulo}
      </h2>
      <div className="axs-acceso__fila">
        <i aria-hidden="true" className="ph ph-key" />
        <span className="axs-fila__texto">
          <span className="axs-fila__titulo">{TEXTOS.contrasena}</span>
          <span className="axs-fila__detalle">{detalle}</span>
          {pendiente ? <span className="axs-fila__detalle">{pendiente}</span> : null}
        </span>
        {accion}
      </div>
    </section>
  );
}
