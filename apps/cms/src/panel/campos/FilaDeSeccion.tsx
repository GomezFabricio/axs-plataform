"use client";

import { useAuth, useConfig, useRowLabel } from "@payloadcms/ui";
import React, { useEffect, useState } from "react";
import { iconoDeLaFila, primeraFotoEn, textoDeLaFila } from "../editorDelSitio";
import { pedidoDeFotos } from "./fotosDeLasFilas";
import { VistaDeLaFila, type FotoDeLaFila } from "./VistaDeLaFila";

/** Las fotos de las filas, pedidas una vez por persona (`fotosDeLasFilas.ts`). */
const pedirFoto = pedidoDeFotos();

/**
 * La etiqueta de cada fila de `secciones` (`admin.components.Label` de cada bloque, DP28). Lee la fila del formulario
 * (`useRowLabel`): lo que se cambia sin guardar (ocultar la sección, cambiar la foto) se ve enseguida en la lista.
 */
export function FilaDeSeccion(): React.ReactElement {
  const { data } = useRowLabel<Record<string, unknown>>();
  const { config } = useConfig();
  const { user } = useAuth();
  const persona = String(user?.id ?? "");
  const blockType = typeof data?.["blockType"] === "string" ? data["blockType"] : "";
  const visible = data?.["visible"] as boolean | null | undefined;
  const idDeLaFoto = primeraFotoEn(data);
  // La foto pedida, con el id que se pidió: si la fila ya usa otra (o ninguna), no se muestra la de antes.
  const [pedida, setPedida] = useState<{ id: number; foto: FotoDeLaFila | null } | null>(null);
  const foto = idDeLaFoto !== null && pedida?.id === idDeLaFoto ? pedida.foto : null;

  useEffect(() => {
    if (idDeLaFoto === null) return undefined;
    let vigente = true;
    void pedirFoto(config.routes.api, persona, idDeLaFoto).then((respuesta) => {
      if (vigente) setPedida({ id: idDeLaFoto, foto: respuesta });
    });
    return () => {
      vigente = false;
    };
  }, [config.routes.api, persona, idDeLaFoto]);

  return <VistaDeLaFila foto={foto} icono={iconoDeLaFila(blockType)} oculta={visible === false} texto={textoDeLaFila({ blockType, visible })} />;
}
