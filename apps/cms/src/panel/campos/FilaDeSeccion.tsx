"use client";

import { useConfig, useRowLabel } from "@payloadcms/ui";
import { formatAdminURL } from "payload/shared";
import React, { useEffect, useState } from "react";
import { iconoDeLaFila, primeraFotoEn, textoDeLaFila } from "../editorDelSitio";
import { VistaDeLaFila, type FotoDeLaFila } from "./VistaDeLaFila";

/** Las fotos ya pedidas, por id: la lista pide una vez cada foto aunque se dibuje de nuevo. */
const PEDIDAS = new Map<string, Promise<FotoDeLaFila | null>>();

/**
 * Pide una foto de la biblioteca con la sesión de quien mira: quien no puede ver las fotos (`fotos.ver`) recibe un
 * 403 y la fila queda con el ícono. Solo se piden la dirección y el texto alternativo.
 */
function pedirFoto(rutaDeLaApi: string, id: number): Promise<FotoDeLaFila | null> {
  const clave = `${rutaDeLaApi}|${id}`;
  let pedida = PEDIDAS.get(clave);
  if (!pedida) {
    const consulta = "depth=0&select[url]=true&select[filename]=true&select[textoAlternativo]=true";
    pedida = fetch(formatAdminURL({ apiRoute: rutaDeLaApi, path: `/medios/${id}?${consulta}` }), { credentials: "same-origin" })
      .then(async (respuesta) => {
        if (!respuesta.ok) return null;
        const foto = (await respuesta.json()) as { url?: unknown; textoAlternativo?: unknown };
        return typeof foto.url === "string" && foto.url !== "" ? { url: foto.url, texto: typeof foto.textoAlternativo === "string" ? foto.textoAlternativo : "" } : null;
      })
      .catch(() => null);
    PEDIDAS.set(clave, pedida);
  }
  return pedida;
}

/**
 * La etiqueta de cada fila de `secciones` (`admin.components.Label` de cada bloque, DP28). Lee la fila del formulario
 * (`useRowLabel`): lo que se cambia sin guardar (ocultar la sección, cambiar la foto) se ve enseguida en la lista.
 */
export function FilaDeSeccion(): React.ReactElement {
  const { data } = useRowLabel<Record<string, unknown>>();
  const { config } = useConfig();
  const blockType = typeof data?.["blockType"] === "string" ? data["blockType"] : "";
  const visible = data?.["visible"] as boolean | null | undefined;
  const idDeLaFoto = primeraFotoEn(data);
  // La foto pedida, con el id que se pidió: si la fila ya usa otra (o ninguna), no se muestra la de antes.
  const [pedida, setPedida] = useState<{ id: number; foto: FotoDeLaFila | null } | null>(null);
  const foto = idDeLaFoto !== null && pedida?.id === idDeLaFoto ? pedida.foto : null;

  useEffect(() => {
    if (idDeLaFoto === null) return undefined;
    let vigente = true;
    void pedirFoto(config.routes.api, idDeLaFoto).then((respuesta) => {
      if (vigente) setPedida({ id: idDeLaFoto, foto: respuesta });
    });
    return () => {
      vigente = false;
    };
  }, [config.routes.api, idDeLaFoto]);

  return <VistaDeLaFila foto={foto} icono={iconoDeLaFila(blockType)} oculta={visible === false} texto={textoDeLaFila({ blockType, visible })} />;
}
