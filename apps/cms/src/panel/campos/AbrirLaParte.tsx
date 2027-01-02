"use client";

import { useDocumentInfo, usePreferences } from "@payloadcms/ui";
import { useSearchParams } from "next/navigation";
import React, { useLayoutEffect, useRef } from "react";
import { CONSULTA_DE_LA_PARTE, parteDeLaConsulta, preferenciasConLaParte } from "../editorDelSitio";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.editor;

/** La dirección actual sin `?parte=`: abierta la parte, recargar la página no la vuelve a forzar. */
function sinLaParte(direccion: string): string {
  const url = new URL(direccion);
  url.searchParams.delete(CONSULTA_DE_LA_PARTE);
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Arriba de las pestañas del editor del sitio: la línea que dice cómo se usa («Elegí una parte, cambiá lo que quieras y
 * guardá.») y, si la dirección pide una parte (`?parte=colores`, los atajos del resumen), esa pestaña abierta.
 *
 * Payload 3.93.0 no tiene una forma de elegir la pestaña de un `tabs` desde el código: la pestaña elegida vive en las
 * preferencias del documento y `Tabs` la lee una vez, al dibujarse, con `getPreference`
 * (`@payloadcms/ui/dist/fields/Tabs/index.js:107-126`). Este componente deja esas preferencias, con la pestaña pedida,
 * en la memoria de las preferencias del panel antes de que `Tabs` las lea: `setPreference` sin mezclar las escribe ahí
 * en el momento (`providers/Preferences/index.js:72-79`) y un efecto de diseño corre antes que los efectos de `Tabs`, que
 * se dibuja en la misma pasada. No toca el DOM de Payload. Necesita las preferencias completas del documento (para no
 * perder, por ejemplo, las secciones plegadas): se las pasa el servidor (`preferencias`).
 */
export function AbrirLaParte({ preferencias, rutaDeLasPestanas }: { preferencias: unknown; rutaDeLasPestanas: string }): React.ReactElement {
  const consulta = useSearchParams();
  const { preferencesKey } = useDocumentInfo();
  const { setPreference } = usePreferences();
  const aplicada = useRef(false);
  const parte = parteDeLaConsulta(consulta.get(CONSULTA_DE_LA_PARTE));

  useLayoutEffect(() => {
    if (aplicada.current || parte === null || !preferencesKey) return;
    aplicada.current = true;
    void setPreference(preferencesKey, preferenciasConLaParte(preferencias, rutaDeLasPestanas, parte));
    window.history.replaceState(window.history.state, "", sinLaParte(window.location.href));
  }, [parte, preferencesKey, preferencias, rutaDeLasPestanas, setPreference]);

  return <p className="axs-editor__introduccion">{TEXTOS.introduccion}</p>;
}
