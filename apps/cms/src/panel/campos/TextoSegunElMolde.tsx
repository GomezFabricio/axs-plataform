"use client";

import { FieldDescription, FieldLabel, useFormFields, useRowLabel } from "@payloadcms/ui";
import React from "react";
import { elegirTexto, llevaMarcaDeObligatorio, textoDeLaFila, type OpcionesDelTexto } from "../textoSegunElMolde";

/**
 * Un rótulo, una descripción, el nombre de cada fila de una lista o el título de una lista que dice una cosa u otra según el molde (DP5):
 * lee del formulario el campo del molde (`molde` en `sitios`, `moldeDelCliente` en `productos`) y escribe el texto que elige
 * `elegirTexto`, con la marca de obligatorio si la pide (`llevaMarcaDeObligatorio`). Lo arma `textoSegunElMolde`, que le pasa las
 * opciones por `clientProps`. Es presentación: lo que se guarda lo juzga el servidor con el molde leído de la base.
 */
export function TextoSegunElMolde({
  opciones,
  path,
  field,
}: {
  opciones: OpcionesDelTexto;
  path?: string;
  field?: { required?: boolean };
}): React.ReactElement | null {
  const molde = useFormFields(([campos]) => campos[opciones.campoDelMolde]?.value);
  const { rowNumber } = useRowLabel();
  const texto = elegirTexto(opciones, molde);

  switch (opciones.como) {
    case "rotulo":
      return <FieldLabel label={texto} path={path} required={field?.required === true || llevaMarcaDeObligatorio(opciones, molde)} />;
    case "titulo":
      // Como el título de Payload para una lista: el rótulo como `span` dentro de su `h3` (`@payloadcms/ui`, `fields/Array`).
      return <FieldLabel as="span" label={texto} path={path} required={field?.required === true || llevaMarcaDeObligatorio(opciones, molde)} />;
    case "descripcion":
      return <FieldDescription description={texto} path={path ?? ""} />;
    case "fila":
      return (
        <span className="row-label" style={{ pointerEvents: "none" }}>
          {textoDeLaFila(texto, rowNumber ?? 0)}
        </span>
      );
  }
}
