"use client";

import { FieldLabel, useDocumentInfo, useField, useFormFields } from "@payloadcms/ui";
import type { TextFieldClientComponent } from "payload";
import React, { useEffect, useEffectEvent, useRef, useState } from "react";
import { esMiniaturaValida } from "../miniaturas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { tomarMiniatura } from "./tomarMiniatura";

const TEXTOS = TEXTOS_DEL_PANEL.axs.miniatura;

/** La dirección del archivo sin el origen: se pide al mismo origen en que está abierto el panel (ver `rutaDelArchivo`). */
function rutaDelMismoOrigen(url: string): string {
  const { pathname, search } = new URL(url, window.location.href);
  return `${pathname}${search}`;
}

/**
 * El campo `miniatura` de un video (tarea 18b, DP27), por `admin.components.Field`: en lugar de un campo de texto, el
 * cuadro del video que se va a guardar. Lo toma el navegador, sin que la persona haga nada:
 *
 * - al elegir el archivo (la ficha de un video nuevo, o cada archivo de la subida en lote: cada uno tiene su propio
 *   formulario, y el archivo elegido es el valor del campo `file` de ese formulario);
 * - al abrir la ficha de un video ya subido que todavía no tiene miniatura: la toma del archivo servido y la deja lista
 *   para guardar (cambia el formulario: Payload pide confirmar si se sale sin guardar, y lo dice debajo).
 *
 * Si el cuadro no se pudo tomar, el video se guarda igual, sin miniatura. Es presentación: el servidor solo acepta un
 * JPEG de un largo acotado (`esMiniaturaValida`) y el campo vuelve a mirarlo antes de dibujarlo.
 */
export const MiniaturaDelVideo: TextFieldClientComponent = ({ field, path: caminoDeLasPropiedades }) => {
  const { path, setValue, value } = useField<string | null>({ potentiallyStalePath: caminoDeLasPropiedades });
  const archivoElegido = useFormFields(([campos]) => campos["file"]?.value);
  const { data, hasSavePermission } = useDocumentInfo();
  // Qué cuadro terminó de buscarse y si se encontró: la fuente es la que lo pidió (un archivo o una dirección).
  const [terminado, setTerminado] = useState<{ fuente: File | string; fallo: boolean } | null>(null);

  const urlGuardada = typeof data?.["url"] === "string" ? data["url"] : null;
  const miniaturaGuardada = typeof data?.["miniatura"] === "string" ? data["miniatura"] : null;
  const hayArchivoElegido = archivoElegido instanceof File;

  // Quien no puede guardar el video (sin permiso de editarlo o de subirlo) no toma ningún cuadro: no habría dónde
  // guardarlo y el formulario quedaría con cambios sin guardar. Se mira esto y no la propiedad `readOnly` del campo:
  // en la subida en lote Payload arma el formulario sin permisos y le pasa `readOnly: true` a todo campo propio.
  const puedeGuardar = hasSavePermission !== false;

  // De dónde se toma el cuadro: el archivo recién elegido (si es un video) o, sin archivo nuevo, el video ya subido
  // que todavía no tiene miniatura.
  let fuente: File | string | null = null;
  if (puedeGuardar) {
    if (archivoElegido instanceof File) fuente = archivoElegido.type.startsWith("video/") ? archivoElegido : null;
    else if (urlGuardada !== null && miniaturaGuardada === null) fuente = urlGuardada;
  }

  // Quitar el archivo elegido deja el cuadro de ese archivo sin dueño: vuelve el que tenía el video guardado.
  const restaurar = useEffectEvent(() => setValue(miniaturaGuardada));
  const habiaArchivoElegido = useRef(false);
  useEffect(() => {
    if (!hayArchivoElegido && habiaArchivoElegido.current && puedeGuardar) restaurar();
    habiaArchivoElegido.current = hayArchivoElegido;
  }, [hayArchivoElegido, puedeGuardar]);

  const guardarCuadro = useEffectEvent((cuadro: string | null) => setValue(cuadro));
  useEffect(() => {
    if (fuente === null) return;
    let vigente = true;
    const direccion = fuente instanceof File ? URL.createObjectURL(fuente) : rutaDelMismoOrigen(fuente);
    void tomarMiniatura(direccion).then((cuadro) => {
      if (!vigente) return;
      setTerminado({ fuente, fallo: cuadro === null });
      guardarCuadro(cuadro);
    });
    return () => {
      vigente = false;
      if (fuente instanceof File) URL.revokeObjectURL(direccion);
    };
  }, [fuente]);

  const tomando = fuente !== null && terminado?.fuente !== fuente;
  const sinCuadro = fuente !== null && terminado?.fuente === fuente && terminado.fallo;
  // Un video ya subido al que se le tomó el cuadro al abrirlo: queda sin guardar hasta que la persona guarde.
  const listaParaGuardar = typeof fuente === "string" && terminado?.fuente === fuente && !terminado.fallo;
  const hayCuadro = typeof value === "string" && value !== "" && esMiniaturaValida(value);
  const sinArchivo = archivoElegido === undefined && urlGuardada === null;

  return (
    <div className="field-type axs-miniatura">
      <FieldLabel label={field.label} path={path} />
      <div className="axs-miniatura__cuerpo">
        {hayCuadro ? (
          // Un `data:` que ya se validó: `next/image` no aporta nada acá.
          // eslint-disable-next-line @next/next/no-img-element
          <img alt={TEXTOS.alternativo} className="axs-miniatura__imagen" src={value} />
        ) : (
          <span aria-hidden="true" className="axs-miniatura__vacia">
            <i className="ph ph-play-circle" />
          </span>
        )}
        <p className="axs-miniatura__estado" role="status">
          {tomando
            ? TEXTOS.tomando
            : sinCuadro
              ? TEXTOS.sinCuadro
              : listaParaGuardar
                ? TEXTOS.listaParaGuardar
                : !hayCuadro && sinArchivo
                  ? TEXTOS.sinArchivo
                  : ""}
        </p>
      </div>
      <p className="axs-miniatura__ayuda">{TEXTOS.descripcion}</p>
    </div>
  );
};
