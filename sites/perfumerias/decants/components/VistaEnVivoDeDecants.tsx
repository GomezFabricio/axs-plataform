"use client";

import { useCallback } from "react";
import type { ContenidoDeSitio } from "@axs/cms-client";
import { VistaEnVivo } from "@axs/secciones/vista-previa";
import { pedirElContenidoEnVivo } from "@/lib/vistaEnVivo";
import { VistaDelBorrador } from "./VistaDelBorrador";

// Copiado de `sites/perfumerias/casa-benitez/components/VistaEnVivoDeCasaBenitez.tsx` (D18, D36).

/**
 * La vista al costado del editor (DP26), en el navegador: arranca con lo guardado (`inicial`, que ya llegó armado del servidor) y,
 * cuando el panel manda lo que se escribe sin guardar, le pide al sitio el contenido armado (y el sitio, al CMS) y lo dibuja con la
 * misma página que el público. Solo habla con el origen exacto del panel.
 */
export function VistaEnVivoDeDecants({ inicial, token, origenDelPanel }: { inicial: ContenidoDeSitio; token: string; origenDelPanel: string }) {
  const pedirContenido = useCallback((datos: unknown) => pedirElContenidoEnVivo(token, datos), [token]);
  return <VistaEnVivo inicial={inicial} origenDelPanel={origenDelPanel} pedirContenido={pedirContenido} dibujar={(contenido) => <VistaDelBorrador contenido={contenido} />} />;
}
