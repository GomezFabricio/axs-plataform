"use client";

import { FieldLabel, useConfig, useDocumentInfo, useField, useFormFields } from "@payloadcms/ui";
import type { TextFieldClientComponent } from "payload";
import React, { useEffect, useEffectEvent, useRef, useState } from "react";
import { esMiniaturaValida } from "../miniaturas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { guardarMiniaturaEnElVideo } from "./guardarMiniaturaEnElVideo";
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
 * - al abrir la ficha de un video ya subido que todavía no tiene miniatura: la toma del archivo servido y la guarda sola,
 *   con un `PATCH` de la API REST que solo lleva `miniatura` y la sesión de la persona (mismo acceso, mismos hooks y misma
 *   validación que al guardar la ficha), y deja el valor en el formulario sin marcarlo como modificado: nadie tiene que
 *   guardar ni responde «Salir sin guardar» por algo que no tocó. Si el servidor no la acepta (sin red, sin permiso), la
 *   deja en el formulario como cambio sin guardar y lo dice debajo.
 *
 * Si el cuadro no se pudo tomar, el video se guarda igual, sin miniatura. Es presentación: el servidor solo acepta un
 * JPEG de un largo acotado (`esMiniaturaValida`) y el campo vuelve a mirarlo antes de dibujarlo.
 */
export const MiniaturaDelVideo: TextFieldClientComponent = ({ field, path: caminoDeLasPropiedades }) => {
  const { path, setValue, value } = useField<string | null>({ potentiallyStalePath: caminoDeLasPropiedades });
  const archivoElegido = useFormFields(([campos]) => campos["file"]?.value);
  const { collectionSlug, data, hasSavePermission, id } = useDocumentInfo();
  const { config } = useConfig();
  // Cómo terminó de buscarse el cuadro de una fuente (un archivo o una dirección): sin cuadro, o con cuadro (de un
  // archivo recién elegido), o con cuadro que ya se guardó solo, o con cuadro que quedó sin guardar.
  const [terminado, setTerminado] = useState<{
    fuente: File | string;
    resultado: "sinCuadro" | "conCuadro" | "guardado" | "sinGuardar";
  } | null>(null);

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

  const guardarCuadro = useEffectEvent((cuadro: string | null, sinMarcarElFormulario: boolean) => setValue(cuadro, sinMarcarElFormulario));
  // La dirección de la API del video que se está editando; nada en un video nuevo.
  const rutaDelVideo = id === undefined || id === null || !collectionSlug ? null : `${config.routes.api}/${collectionSlug}/${encodeURIComponent(String(id))}`;
  const guardarEnElServidor = useEffectEvent((cuadro: string) => (rutaDelVideo === null ? Promise.resolve(false) : guardarMiniaturaEnElVideo(rutaDelVideo, cuadro)));
  useEffect(() => {
    if (fuente === null) return;
    let vigente = true;
    const direccion = fuente instanceof File ? URL.createObjectURL(fuente) : rutaDelMismoOrigen(fuente);
    const busqueda = tomarMiniatura(direccion);
    // La dirección local se suelta cuando la búsqueda termina, no cuando el efecto se limpia: soltarla antes cortaba la
    // carga del video y el navegador avisaba con un error de recurso no encontrado en la consola.
    if (fuente instanceof File) void busqueda.finally(() => URL.revokeObjectURL(direccion));
    void busqueda.then(async (cuadro) => {
      if (!vigente) return;
      if (cuadro === null) {
        setTerminado({ fuente, resultado: "sinCuadro" });
        guardarCuadro(null, false);
      } else if (fuente instanceof File) {
        // Un archivo recién elegido: el cuadro viaja con el formulario cuando la persona lo guarde.
        setTerminado({ fuente, resultado: "conCuadro" });
        guardarCuadro(cuadro, false);
      } else {
        // Un video ya subido: se guarda solo y el formulario no se marca como modificado.
        const guardado = await guardarEnElServidor(cuadro);
        if (!vigente) return;
        setTerminado({ fuente, resultado: guardado ? "guardado" : "sinGuardar" });
        guardarCuadro(cuadro, guardado);
      }
    });
    return () => {
      vigente = false;
    };
  }, [fuente]);

  const tomando = fuente !== null && terminado?.fuente !== fuente;
  const resultado = fuente !== null && terminado?.fuente === fuente ? terminado.resultado : null;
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
            : resultado === "sinCuadro"
              ? TEXTOS.sinCuadro
              : resultado === "guardado"
                ? TEXTOS.guardada
                : resultado === "sinGuardar"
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
