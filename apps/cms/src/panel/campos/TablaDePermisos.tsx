"use client";

import { useField, useFormFields } from "@payloadcms/ui";
import React, { useEffect } from "react";
import type { TipoDePersona } from "../../permisos/tipos";
import { alCambiarCasilla, podarAlCambiarElTipo } from "../tablaDePermisos";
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
  /** El perfil tiene reservados y quien mira no es el Dueño de Axs: ya viene en `readOnly`, y la tabla dice por qué. */
  bloqueadoPorReservados: boolean;
}

/**
 * El campo `permisos` de `perfiles` dentro del formulario de Payload: sigue guardando la misma lista de
 * claves. Marcar una acción marca lo que necesita y desmarcarla desmarca lo que la necesita
 * (`alCambiarCasilla`); el servidor vuelve a completar al guardar. El tipo se lee del formulario: al crear un
 * perfil se elige en la misma pantalla, y al cambiarlo se descartan las claves que la tabla del tipo nuevo
 * no muestra (`podarAlCambiarElTipo`; si no, el servidor las rechazaría sin que se vean). Las decisiones son
 * funciones puras de `tablaDePermisos.ts`: acá solo se las llama.
 */
export function TablaDePermisos({ path, tipoInicial, puedeReservados, readOnly, protegido, bloqueadoPorReservados }: Props): React.ReactElement {
  const { value, setValue, errorMessage, showError } = useField<string[]>({ path });
  const delFormulario = useFormFields(([campos]) => campos["tipo"]?.value);
  const tipo = esTipo(delFormulario) ? delFormulario : tipoInicial;
  const marcadas = Array.isArray(value) ? value : SIN_CLAVES;
  const soloLectura = readOnly || protegido;

  useEffect(() => {
    const quedan = podarAlCambiarElTipo(marcadas, tipo, soloLectura);
    if (quedan !== marcadas) setValue([...quedan]);
  }, [tipo, marcadas, soloLectura, setValue]);

  return (
    <TablaDeCasillas
      bloqueadoPorReservados={bloqueadoPorReservados}
      alCambiar={(clave, marcada) => setValue(alCambiarCasilla(marcadas, clave, marcada))}
      error={showError ? errorMessage : null}
      marcadas={marcadas}
      protegido={protegido}
      puedeReservados={puedeReservados}
      soloLectura={soloLectura}
      tipo={tipo}
    />
  );
}
