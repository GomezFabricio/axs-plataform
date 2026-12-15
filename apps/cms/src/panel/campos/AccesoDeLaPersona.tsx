import type { UIFieldServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { puedeRestablecerA } from "../../claves/endpoints";
import { nombreVisible } from "../personas";
import { textoDeLaProvisoriaPendiente } from "../restablecer";
import { TEXTOS_DEL_PANEL } from "../textos";
import { FilaDeAcceso } from "./FilaDeAcceso";
import { FilaDeRestablecer } from "./FilaDeRestablecer";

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
 * - En la de otra persona, «Restablecer» (genera una provisoria) solo si `puedeRestablecerA` da verdadero, que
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
  let fila: React.ReactElement;

  if (String(req.user.id) === String(idDeLaPersona)) {
    fila = (
      <FilaDeAcceso detalle={TEXTOS.propia}>
        <a className="axs-boton axs-boton--secundario" href={formatAdminURL({ adminRoute: rutaDelAdmin, path: req.payload.config.admin.routes.account as `/${string}` })}>
          {TEXTOS.cambiar}
        </a>
      </FilaDeAcceso>
    );
  } else {
    if (!(await puedeRestablecerA(req, idDeLaPersona))) return null;
    fila = (
      <FilaDeRestablecer
        // Guarda la nota de la provisoria en su estado: con otra persona, otra instancia.
        key={idDeLaPersona}
        nombre={nombreVisible({ nombre: texto(data, "nombre"), email: texto(data, "email") })}
        // Con la marca puesta, el vencimiento dice hasta cuándo sirve la provisoria; sin ella, es un dato viejo.
        pendiente={
          data?.["debeCambiarClave"] === true ? textoDeLaProvisoriaPendiente(texto(data, "vencimientoDeClaveProvisoria"), new Date()) : null
        }
        urlDelEndpoint={`${formatAdminURL({ apiRoute: rutaDeLaApi })}/usuarios/${idDeLaPersona}/clave-provisoria`}
      />
    );
  }

  return (
    <section aria-labelledby="axs-acceso-titulo" className="axs-acceso">
      <h2 className="axs-acceso__titulo" id="axs-acceso-titulo">
        {TEXTOS.titulo}
      </h2>
      {fila}
    </section>
  );
}
