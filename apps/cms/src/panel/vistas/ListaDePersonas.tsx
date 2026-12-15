import { formatAdminURL } from "payload/shared";
import React from "react";
import type { PersonaDeLaLista } from "../datos/personasYClientas";
import { lineaDeLaPersona } from "../personas";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs;

/**
 * La lista de personas del Equipo y de Personas: cada una con su inicial, su nombre ("(vos)" junto a la
 * propia), sus perfiles y, donde la lista mezcla clientas, a cuáles pertenece. Una fila abre la ficha de
 * la persona. Es solo presentación: quién aparece lo decide el acceso de quien mira, antes de llegar acá.
 */
export function ListaDePersonas({
  personas,
  rutaDelAdmin,
  mostrarClientas,
  etiqueta = TEXTOS.equipo.listaEtiqueta,
  textoVacio = TEXTOS.equipo.vacio,
}: {
  personas: readonly PersonaDeLaLista[];
  rutaDelAdmin: string;
  mostrarClientas: boolean;
  etiqueta?: string;
  textoVacio?: string;
}): React.ReactElement {
  if (personas.length === 0) return <p className="axs-lista__vacio">{textoVacio}</p>;
  return (
    <ul className="axs-filas" aria-label={etiqueta}>
      {personas.map((persona) => {
        const linea = lineaDeLaPersona(persona, mostrarClientas);
        return (
          <li key={persona.id}>
            <a className="axs-fila" href={formatAdminURL({ adminRoute: rutaDelAdmin, path: `/collections/usuarios/${persona.id}` })}>
              <span className="axs-avatar" aria-hidden="true">
                {persona.nombre.charAt(0).toLocaleUpperCase("es")}
              </span>
              <span className="axs-fila__texto">
                <span className="axs-fila__titulo">
                  {persona.nombre}
                  {persona.esVos ? <span className="axs-fila__vos"> {TEXTOS.persona.vos}</span> : null}
                </span>
                {linea === "" ? null : <span className="axs-fila__detalle">{linea}</span>}
              </span>
              <i className="ph ph-caret-right axs-fila__flecha" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
