"use client";

import React, { useState } from "react";
import { textoDeLaProvisoriaPendiente } from "../restablecer";
import { TEXTOS_DEL_PANEL } from "../textos";
import { DialogoRestablecer } from "./DialogoRestablecer";
import { FilaDeAcceso } from "./FilaDeAcceso";

/**
 * La fila de la contraseña en la ficha de otra persona, para quien puede restablecérsela: el botón con su
 * diálogo y, si hay una provisoria sin estrenar, hasta cuándo vale. Al restablecer, la nota se actualiza acá
 * mismo: releer la página (`router.refresh`) descartaría lo que se editó en la ficha y todavía no se guardó.
 */
export function FilaDeRestablecer({
  nombre,
  urlDelEndpoint,
  pendiente,
}: {
  nombre: string;
  urlDelEndpoint: string;
  /** La nota que arma el servidor al dibujar la ficha. */
  pendiente: string | null;
}): React.ReactElement {
  const [nota, setNota] = useState(pendiente);
  return (
    <FilaDeAcceso detalle={TEXTOS_DEL_PANEL.axs.acceso.deOtra} pendiente={nota}>
      <DialogoRestablecer
        alRestablecer={({ vence }) => setNota(textoDeLaProvisoriaPendiente(vence, new Date()))}
        nombre={nombre}
        urlDelEndpoint={urlDelEndpoint}
      />
    </FilaDeAcceso>
  );
}
