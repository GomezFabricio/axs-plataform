"use client";

import { SelectField, useFormFields } from "@payloadcms/ui";
import type { SelectFieldClientProps } from "payload";
import React, { useMemo } from "react";
import { rotulosSegunElMolde, type OpcionesDeLosRotulos } from "../textoSegunElMolde";

/**
 * Un `select` de Payload cuyas opciones se llaman distinto según el molde del sitio (los grupos de filtros del catálogo: «Casa» en
 * perfumes y decants, «Marca» en comercios). Lee del formulario el campo del molde y le pasa al `SelectField` de siempre las mismas
 * opciones con el rótulo del molde; el valor guardado y el filtro de las que se ofrecen (`filterOptions`) no cambian. Lo arma
 * `rotulosDeOpcionesSegunElMolde`, que le pasa los rótulos por `clientProps`. Es presentación: lo que se guarda lo juzga el servidor.
 */
export function SelectSegunElMolde({ rotulos, ...propiedades }: SelectFieldClientProps & { rotulos: OpcionesDeLosRotulos }): React.ReactElement {
  const molde = useFormFields(([campos]) => campos[rotulos.campoDelMolde]?.value);
  const campo = propiedades.field;
  const opciones = useMemo(() => {
    const delMolde = rotulosSegunElMolde(rotulos, molde);
    return campo.options.map((opcion) => (typeof opcion === "string" || delMolde[opcion.value] === undefined ? opcion : { ...opcion, label: delMolde[opcion.value]! }));
  }, [campo.options, rotulos, molde]);

  return <SelectField {...propiedades} field={{ ...campo, options: opciones }} />;
}
