import React from "react";
import type { ClientaDeLaLista } from "../datos/personasYClientas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { FilaDeClienta } from "./FilaDeClienta";

const TEXTOS = TEXTOS_DEL_PANEL.axs.clientas;

/**
 * Las clientas, una fila cada una: pulsarla entra a su espacio. La usan la pantalla de Clientas y el inicio
 * de Axs. Es solo presentación: cuáles aparecen lo decide el acceso de quien mira, antes de llegar acá.
 */
export function ListaDeClientas({ clientas, rutaDelAdmin }: { clientas: readonly ClientaDeLaLista[]; rutaDelAdmin: string }): React.ReactElement {
  if (clientas.length === 0) return <p className="axs-lista__vacio">{TEXTOS.vacio}</p>;
  return (
    <ul className="axs-filas" aria-label={TEXTOS.listaEtiqueta}>
      {clientas.map((clienta) => (
        <li key={clienta.id}>
          <FilaDeClienta clienta={clienta} rutaDelAdmin={rutaDelAdmin} />
        </li>
      ))}
    </ul>
  );
}
