"use client";

import React from "react";
import type { ClavePaleta } from "@axs/cms-client/claves";
import { TEXTOS_DEL_PANEL } from "../textos";
import type { OpcionDePaleta } from "./opcionesVisuales";

const TEXTOS = TEXTOS_DEL_PANEL.axs.elegir.paleta;

export interface PropsDelGrupo {
  /** El `name` de los radios: el camino del campo, único en el formulario. */
  nombre: string;
  obligatorio: boolean;
  opciones: readonly OpcionDePaleta[];
  elegida: string | null | undefined;
  /** La paleta guardada que el molde ya no ofrece (`paletaRetirada`): se ve marcada, sin poder elegirse y con un aviso. */
  retirada?: OpcionDePaleta | null;
  soloLectura: boolean;
  alElegir: (clave: ClavePaleta) => void;
}

/** Una caja de paleta: sus muestras, su nombre y la marca de la elegida. */
function Paleta({
  opcion,
  nombre,
  elegida,
  deshabilitada,
  alElegir,
}: {
  opcion: OpcionDePaleta;
  nombre: string;
  elegida: boolean;
  deshabilitada: boolean;
  alElegir: (clave: ClavePaleta) => void;
}): React.ReactElement {
  return (
    <label className="axs-paleta">
      <input
        checked={elegida}
        className="axs-elegir__radio"
        disabled={deshabilitada}
        name={nombre}
        onChange={() => alElegir(opcion.clave)}
        type="radio"
        value={opcion.clave}
      />
      <span className="axs-paleta__caja">
        <span aria-hidden="true" className="axs-paleta__muestras">
          {opcion.muestras.map((color, indice) => (
            <span className="axs-paleta__muestra" key={indice} style={{ backgroundColor: color }} />
          ))}
        </span>
        <span className="axs-paleta__nombre">{opcion.etiqueta}</span>
        <i aria-hidden="true" className="ph-fill ph-check-circle axs-paleta__marca" />
      </span>
    </label>
  );
}

/**
 * Las paletas del molde como un grupo de radios (la pestaña «Colores» de la maqueta): una caja por paleta con sus
 * muestras, su nombre y una marca en la elegida. El nombre es el texto del radio, así que se lee aunque no se vean los
 * colores; las muestras son decoración. La elegida se distingue por la forma (borde más grueso y el tilde), no solo
 * por el color. Son radios nativos: Tab entra al grupo y las flechas cambian de paleta. Una paleta guardada que el molde
 * ya no ofrece se muestra al final, marcada y sin poder elegirse, con «Ya no está disponible: elegí otra.».
 */
export function GrupoDePaletas({ nombre, obligatorio, opciones, elegida, retirada = null, soloLectura, alElegir }: PropsDelGrupo): React.ReactElement {
  return (
    <fieldset className="axs-elegir">
      <legend className="field-label axs-elegir__leyenda">
        {TEXTOS.leyenda}
        {obligatorio ? <span className="required">*</span> : null}
      </legend>
      {opciones.length === 0 ? (
        <p className="axs-elegir__ayuda">{TEXTOS.sinMolde}</p>
      ) : (
        <>
          <p className="axs-elegir__ayuda">{TEXTOS.ayuda}</p>
          <div className="axs-elegir__paletas">
            {opciones.map((opcion) => (
              <Paleta alElegir={alElegir} deshabilitada={soloLectura} elegida={elegida === opcion.clave} key={opcion.clave} nombre={nombre} opcion={opcion} />
            ))}
            {retirada ? (
              <div className="axs-paleta-retirada">
                <Paleta alElegir={alElegir} deshabilitada elegida={elegida === retirada.clave} nombre={nombre} opcion={retirada} />
                <p className="axs-paleta-retirada__aviso">
                  <i aria-hidden="true" className="ph ph-warning-circle" />
                  {TEXTOS.retirada}
                </p>
              </div>
            ) : null}
          </div>
        </>
      )}
    </fieldset>
  );
}
