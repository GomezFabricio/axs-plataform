"use client";

import { useConfig } from "@payloadcms/ui";
import React, { useState } from "react";
import type { Espacio } from "../eleccionDelEspacio";
import { cambiarDeEspacio } from "../preferencias";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.editor.avisoDelEspacio;

/**
 * El botón del aviso del espacio en el editor del sitio: guarda el espacio del cliente del sitio y, solo si el
 * servidor lo aceptó, vuelve a cargar el mismo editor, que ya se arma en ese espacio (el cajón de fotos y videos, el
 * menú). Recarga la página entera: si hay cambios sin guardar, el navegador lo pregunta antes.
 */
export function PasarAlEspacio({ espacio, nombre }: { espacio: Espacio; nombre: string }): React.ReactElement {
  const { config } = useConfig();
  const [pasando, setPasando] = useState(false);
  const [fallo, setFallo] = useState(false);

  async function pasar(): Promise<void> {
    setPasando(true);
    setFallo(false);
    const paso = await cambiarDeEspacio(
      { rutaDeLaApi: config.routes.api, rutaDelAdmin: `${window.location.pathname}${window.location.search}`, ir: (ruta) => window.location.assign(ruta) },
      espacio,
    );
    if (!paso) {
      setFallo(true);
      setPasando(false);
    }
  }

  return (
    <>
      <button className="axs-boton axs-boton--secundario axs-aviso__accion" disabled={pasando} onClick={() => void pasar()} type="button">
        {TEXTOS.boton.replace("{{clienta}}", nombre)}
      </button>
      {fallo ? (
        <p className="axs-campo__error" role="alert">
          {TEXTOS.error}
        </p>
      ) : null}
    </>
  );
}
