"use client";

import { FieldDescription, FieldError, useField } from "@payloadcms/ui";
import type { SelectFieldClientComponent } from "payload";
import React, { useState } from "react";
import { GrillaDeIconos } from "./GrillaDeIconos";
import { iconosParaElegir } from "./opcionesVisuales";

/**
 * Todo campo de ícono (`campoIcono` de `secciones/bloques/comunes.ts`: el del propósito, los pilares, las experiencias
 * y los enlaces del pie), por `admin.components.Field`: en lugar del select de nombres, la grilla con el glifo de cada
 * ícono (`GrillaDeIconos`) y un buscador. Guarda el mismo nombre de siempre. Usa el camino del contexto de Payload
 * (`potentiallyStalePath`), que sigue a la fila cuando se reordena una lista. Es presentación: la regla 7 (íconos de
 * la lista) la hace cumplir el servidor en cada guardado.
 */
export const ElegirIcono: SelectFieldClientComponent = ({ field, path: caminoDeLasPropiedades, readOnly }) => {
  const { disabled, path, setValue, showError, value } = useField<string | null>({ potentiallyStalePath: caminoDeLasPropiedades });
  const [busqueda, setBusqueda] = useState("");

  return (
    <div className={["field-type", "axs-campo-visual", showError ? "error" : null].filter(Boolean).join(" ")}>
      <FieldError path={path} showError={showError} />
      <GrillaDeIconos
        alBuscar={setBusqueda}
        alElegir={(icono) => setValue(icono)}
        busqueda={busqueda}
        elegido={value}
        leyenda={typeof field.label === "string" ? field.label : field.name}
        nombre={path}
        obligatorio={field.required === true}
        opciones={iconosParaElegir()}
        // El buscador depende solo de si el campo es de solo lectura: `disabled` vale también mientras se guarda, y con él
        // el buscador desaparecía y se perdía lo escrito.
        deshabilitada={disabled}
        soloLectura={readOnly === true}
      />
      <FieldDescription description={field.admin?.description} path={path} />
    </div>
  );
};
