import { ETIQUETAS_DE_LOS_FILTROS, type GrupoDeFiltro } from "@axs/cms-client/claves";
import type { SeccionDeCatalogo } from "@axs/cms-client";
import type { ReactNode } from "react";
import type { Filtro, GrupoConOpciones } from "./partes";

/**
 * Los filtros del catálogo (diseño del molde de perfumerías, sección 6.1, y del sitio de decants, sección 9): «Todos» y, uno
 * detrás del otro, los grupos que la sección ofrece (género, familia, casa, momento, estación), en una sola línea con un filete
 * arriba y otro abajo, que en el celular se recorre de costado. Con tres grupos ya no entran en una línea: en el celular cada grupo
 * es una fila que se recorre de costado (`data-grupos`). Son botones de texto: el elegido se subraya en el acento del texto y lo
 * dice `aria-pressed`. Se combina un valor por grupo; tocar el elegido lo suelta y «Todos» suelta todo, por eso va antes de los
 * grupos y fuera de ellos (P9 de la revisión final). Filtran en el navegador, sin pedir nada, y los botones se ven sin JavaScript.
 * Los nombres vienen del contrato (las etiquetas de cada clave) y «Todos», de los textos de la sección; cada grupo lleva el nombre
 * que le da la sección (`etiquetasDeLosFiltros`, según el molde: «Marca» en un comercio, «Casa» en perfumes), que es lo que anuncia un
 * lector de pantalla. Un grupo que la sección no nombra lleva el de siempre del catálogo (`ETIQUETAS_DE_LOS_FILTROS`).
 */
export function Filtros({
  grupos,
  etiquetas,
  filtro,
  todos,
  alElegir,
  alSoltar,
}: {
  grupos: readonly GrupoConOpciones[];
  etiquetas: SeccionDeCatalogo["etiquetasDeLosFiltros"];
  filtro: Filtro;
  todos: string;
  alElegir: (grupo: GrupoDeFiltro, clave: string) => void;
  alSoltar: () => void;
}): ReactNode {
  const sinFiltro = grupos.every(({ grupo }) => filtro[grupo] === undefined);
  return (
    <div data-filtros="" data-grupos={grupos.length} className="catalogo-filtros">
      <Boton elegido={sinFiltro} alTocar={alSoltar}>
        {todos}
      </Boton>
      {grupos.map(({ grupo, opciones }) => (
        <div key={grupo} role="group" aria-label={etiquetaDelGrupo(etiquetas, grupo)}>
          {opciones.map((opcion) => (
            <Boton key={opcion.clave} elegido={filtro[grupo] === opcion.clave} alTocar={() => alElegir(grupo, opcion.clave)}>
              {opcion.etiqueta}
            </Boton>
          ))}
        </div>
      ))}
    </div>
  );
}

function Boton({ elegido, alTocar, children }: { elegido: boolean; alTocar: () => void; children: ReactNode }): ReactNode {
  return (
    <button type="button" className="catalogo-control catalogo-filtro" aria-pressed={elegido} onClick={alTocar}>
      {children}
    </button>
  );
}

/** El nombre de un grupo de filtros: el que le da la sección o, si no lo nombra, el de siempre del catálogo. */
export function etiquetaDelGrupo(etiquetas: SeccionDeCatalogo["etiquetasDeLosFiltros"], grupo: GrupoDeFiltro): string {
  return etiquetas[grupo] ?? ETIQUETAS_DE_LOS_FILTROS[grupo];
}
