"use client";

import { usePreferences } from "@payloadcms/ui";
import { useRouter } from "next/navigation";
import { formatAdminURL } from "payload/shared";
import React, { useState } from "react";
import type { ClientaDeLaLista } from "../datos/personasYClientas";
import { CLAVE_DE_PREFERENCIA_DEL_ESPACIO } from "../eleccionDelEspacio";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.clientas;

/**
 * Entra al espacio de una clienta: guarda la preferencia `espacio` de la persona y va al inicio del
 * panel, que ya se arma en ese espacio. Devuelve false, sin ir a ningún lado, si no se pudo guardar. El
 * servidor valida la preferencia en cada pedido: una clienta fuera del alcance de la persona se ignora.
 * Está aparte del componente para probarla sin navegador.
 */
export async function entrarAlEspacio(
  { setPreference, ir, rutaDelAdmin }: { setPreference: (clave: string, valor: unknown) => Promise<void>; ir: (ruta: string) => void; rutaDelAdmin: string },
  clienta: Pick<ClientaDeLaLista, "id">,
): Promise<boolean> {
  try {
    await setPreference(CLAVE_DE_PREFERENCIA_DEL_ESPACIO, { tipo: "clienta", clienta: clienta.id });
  } catch {
    return false;
  }
  ir(formatAdminURL({ adminRoute: rutaDelAdmin }));
  return true;
}

/**
 * La fila de una clienta en la lista de Clientas: su nombre, su dominio y si está activa. Pulsarla (o
 * Enter, o espacio) entra a su espacio. Es un botón y no un enlace: guarda algo antes de navegar.
 */
export function FilaDeClienta({ clienta, rutaDelAdmin }: { clienta: ClientaDeLaLista; rutaDelAdmin: string }): React.ReactElement {
  const router = useRouter();
  const { setPreference } = usePreferences();
  const [entrando, setEntrando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const estado = clienta.activa ? TEXTOS.activa : TEXTOS.enPausa;

  async function entrar(): Promise<void> {
    setEntrando(true);
    setFallo(false);
    const salio = await entrarAlEspacio({ setPreference, ir: (ruta) => router.push(ruta), rutaDelAdmin }, clienta);
    if (!salio) {
      setFallo(true);
      setEntrando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="axs-fila"
        disabled={entrando}
        aria-label={`${TEXTOS.entrar.replace("{{clienta}}", clienta.nombre)}, ${estado}`}
        onClick={() => void entrar()}
      >
        <span className="axs-avatar" aria-hidden="true">
          {clienta.nombre.charAt(0).toLocaleUpperCase("es")}
        </span>
        <span className="axs-fila__texto">
          <span className="axs-fila__titulo">{clienta.nombre}</span>
          <span className="axs-fila__detalle">{clienta.dominio ?? TEXTOS.sinDominio}</span>
        </span>
        <span className={`axs-estado${clienta.activa ? "" : " axs-estado--pausa"}`}>
          <i className={`ph ${clienta.activa ? "ph-check-circle" : "ph-pause-circle"}`} aria-hidden="true" />
          {estado}
        </span>
        <i className="ph ph-caret-right axs-fila__flecha" aria-hidden="true" />
      </button>
      {fallo ? (
        <p className="axs-campo__error" role="alert">
          {TEXTOS.errorAlElegir}
        </p>
      ) : null}
    </>
  );
}
