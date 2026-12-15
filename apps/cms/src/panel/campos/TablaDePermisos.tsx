"use client";

import { useField, useFormFields } from "@payloadcms/ui";
import React, { useEffect } from "react";
import type { TipoDePersona } from "../../permisos/tipos";
import { alDesmarcar, alMarcar, conLoDelTipo } from "../tablaDePermisos";
import { TablaDeCasillas } from "./TablaDeCasillas";

const SIN_CLAVES: readonly string[] = [];

const esTipo = (valor: unknown): valor is TipoDePersona => valor === "axs" || valor === "clienta";

interface Props {
  /** El camino del campo en el formulario (`permisos`). */
  path: string;
  /** El tipo que tiene el perfil guardado; sin él, el del formulario. */
  tipoInicial: TipoDePersona | undefined;
  puedeReservados: boolean;
  /** Payload lo marca cuando quien mira no puede editar el documento. */
  readOnly: boolean;
  protegido: boolean;
}

/**
 * El campo `permisos` de `perfiles` dentro del formulario de Payload: sigue guardando la misma lista de
 * claves. Marcar una acción marca lo que necesita y desmarcarla desmarca lo que la necesita (`alMarcar` y
 * `alDesmarcar`); el servidor vuelve a completar al guardar. El tipo se lee del formulario: al crear un
 * perfil se elige en la misma pantalla, y al cambiarlo se descartan las claves que la tabla del tipo nuevo
 * no muestra (si no, el servidor las rechazaría sin que se vean).
 */
export function TablaDePermisos({ path, tipoInicial, puedeReservados, readOnly, protegido }: Props): React.ReactElement {
  const { value, setValue, errorMessage, showError } = useField<string[]>({ path });
  const delFormulario = useFormFields(([campos]) => campos["tipo"]?.value);
  const tipo = esTipo(delFormulario) ? delFormulario : tipoInicial;
  const marcadas = Array.isArray(value) ? value : SIN_CLAVES;
  const soloLectura = readOnly || protegido;

  useEffect(() => {
    if (!tipo || soloLectura) return;
    const quedan = conLoDelTipo(marcadas, tipo);
    if (quedan.length !== marcadas.length) setValue(quedan);
  }, [tipo, marcadas, soloLectura, setValue]);

  return (
    <TablaDeCasillas
      alCambiar={(clave, marcada) => setValue(marcada ? alMarcar(marcadas, clave) : alDesmarcar(marcadas, clave))}
      error={showError ? errorMessage : null}
      marcadas={marcadas}
      protegido={protegido}
      puedeReservados={puedeReservados}
      soloLectura={soloLectura}
      tipo={tipo}
    />
  );
}
