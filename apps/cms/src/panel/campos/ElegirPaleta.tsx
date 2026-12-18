"use client";

import { FieldDescription, FieldError, useField, useFormFields } from "@payloadcms/ui";
import type { SelectFieldClientComponent } from "payload";
import React, { useMemo } from "react";
import type { ClaveMolde } from "@axs/cms-client/claves";
import { GrupoDePaletas } from "./GrupoDePaletas";
import { paletaRetirada, paletasParaElegir } from "./opcionesVisuales";

/**
 * El campo `paleta` de `sitios` (`admin.components.Field`): en lugar del select de nombres, las paletas del molde del
 * sitio con sus muestras (`GrupoDePaletas`). Lee el `molde` del formulario, así que al crear un sitio las paletas
 * aparecen apenas se elige el molde. Guarda la misma clave de siempre. Es presentación: la regla 1 (solo paletas del
 * molde) la hace cumplir el servidor en cada guardado.
 */
export const ElegirPaleta: SelectFieldClientComponent = ({ field, path: caminoDeLasPropiedades, readOnly }) => {
  const { disabled, path, setValue, showError, value } = useField<string | null>({ potentiallyStalePath: caminoDeLasPropiedades });
  const molde = useFormFields(([campos]) => campos["molde"]?.value);
  const opciones = useMemo(() => paletasParaElegir(typeof molde === "string" ? (molde as ClaveMolde) : null), [molde]);

  return (
    <div className={["field-type", "axs-campo-visual", showError ? "error" : null].filter(Boolean).join(" ")}>
      <FieldError path={path} showError={showError} />
      <GrupoDePaletas
        alElegir={(clave) => setValue(clave)}
        elegida={value}
        nombre={path}
        obligatorio={field.required === true}
        opciones={opciones}
        retirada={paletaRetirada(opciones, value)}
        soloLectura={readOnly === true || disabled}
      />
      <FieldDescription description={field.admin?.description} path={path} />
    </div>
  );
};
