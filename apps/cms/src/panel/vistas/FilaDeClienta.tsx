"use client";

import { useConfig } from "@payloadcms/ui";
import { useRouter } from "next/navigation";
import { formatAdminURL } from "payload/shared";
import React, { useState } from "react";
import type { ClientaDeLaLista } from "../datos/personasYClientas";
import { cambiarDeEspacio, type DondeGuardar } from "../preferencias";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.clientas;

/**
 * Entra al espacio de una clienta: guarda la preferencia `espacio` de la persona y, solo si el servidor la
 * aceptó, va al inicio del panel, que ya se arma en ese espacio (lo mismo que el selector del menú, con
 * `cambiarDeEspacio`). Devuelve false, sin ir a ningún lado, si no se pudo guardar. El servidor valida la
 * preferencia en cada pedido: una clienta fuera del alcance de la persona se ignora. Está aparte del
 * componente para probarla sin navegador.
 */
export async function entrarAlEspacio(
  donde: DondeGuardar & { rutaDelAdmin: string; ir: (ruta: string) => void },
  clienta: Pick<ClientaDeLaLista, "id">,
): Promise<boolean> {
  return cambiarDeEspacio(donde, { tipo: "clienta", clienta: clienta.id });
}

/**
 * La fila de una clienta en la lista de Clientas: su nombre, su dominio, si está activa y, para quien ve los cobros, si no tiene una
 * suscripción viva («Sin suscripción», D57: su sitio no sale al público). Pulsarla (o
 * Enter, o espacio) entra a su espacio. Es un botón y no un enlace: guarda algo antes de navegar.
 */
export function FilaDeClienta({ clienta, rutaDelAdmin }: { clienta: ClientaDeLaLista; rutaDelAdmin: string }): React.ReactElement {
  const router = useRouter();
  const { config } = useConfig();
  const [entrando, setEntrando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const estado = clienta.activa ? TEXTOS.activa : TEXTOS.enPausa;

  async function entrar(): Promise<void> {
    setEntrando(true);
    setFallo(false);
    const salio = await entrarAlEspacio(
      {
        rutaDeLaApi: config.routes.api,
        rutaDelAdmin: formatAdminURL({ adminRoute: rutaDelAdmin }),
        ir: (ruta) => {
          router.push(ruta);
          router.refresh();
        },
      },
      clienta,
    );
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
        aria-label={[TEXTOS.entrar.replace("{{clienta}}", clienta.nombre), estado, ...(clienta.sinSuscripcion ? [TEXTOS.sinSuscripcion] : [])].join(", ")}
        onClick={() => void entrar()}
      >
        <span className="axs-avatar" aria-hidden="true">
          {clienta.nombre.charAt(0).toLocaleUpperCase("es")}
        </span>
        <span className="axs-fila__texto">
          <span className="axs-fila__titulo">{clienta.nombre}</span>
          <span className="axs-fila__detalle">{clienta.dominio ?? TEXTOS.sinDominio}</span>
        </span>
        {clienta.sinSuscripcion ? (
          <span className="axs-marca axs-marca--alerta">
            <i className="ph ph-receipt-x" aria-hidden="true" />
            {TEXTOS.sinSuscripcion}
          </span>
        ) : null}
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
