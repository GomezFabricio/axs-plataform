import { ETIQUETAS_DE_LOS_FILTROS } from "@axs/cms-client/claves";
import type { ReactNode } from "react";
import type { Filtro, OpcionDeFiltro } from "./partes";

/**
 * Los filtros del catálogo (diseño del molde de perfumerías, sección 6.1): «Todos», los géneros y las familias de los productos,
 * en una sola línea con un filete arriba y otro abajo, que en el celular se recorre de costado. Son botones de texto: el elegido
 * se subraya en el acento del texto y lo dice `aria-pressed`. Un género y una familia se combinan; tocar el elegido lo suelta y
 * «Todos» suelta los dos, por eso va antes de los grupos y fuera de ellos (P9 de la revisión final). Filtran en el navegador, sin
 * pedir nada. Los nombres vienen del contrato (las etiquetas de cada clave) y «Todos», de los textos de la sección; cada grupo
 * lleva el nombre de su campo en el catálogo (`ETIQUETAS_DE_LOS_FILTROS`), que es lo que anuncia un lector de pantalla.
 */
export function Filtros({
  generos,
  familias,
  filtro,
  todos,
  alElegir,
}: {
  generos: readonly OpcionDeFiltro[];
  familias: readonly OpcionDeFiltro[];
  filtro: Filtro;
  todos: string;
  alElegir: (campo: keyof Filtro, clave: string | null) => void;
}): ReactNode {
  const sinFiltro = filtro.genero === null && filtro.familia === null;
  return (
    <div data-filtros="" className="catalogo-filtros">
      <Boton elegido={sinFiltro} alTocar={() => alElegir("genero", null)}>
        {todos}
      </Boton>
      <div role="group" aria-label={ETIQUETAS_DE_LOS_FILTROS.genero}>
        {generos.map((genero) => (
          <Boton key={genero.clave} elegido={filtro.genero === genero.clave} alTocar={() => alElegir("genero", genero.clave)}>
            {genero.etiqueta}
          </Boton>
        ))}
      </div>
      {familias.length === 0 ? null : (
        <div role="group" aria-label={ETIQUETAS_DE_LOS_FILTROS.familia}>
          {familias.map((familia) => (
            <Boton key={familia.clave} elegido={filtro.familia === familia.clave} alTocar={() => alElegir("familia", familia.clave)}>
              {familia.etiqueta}
            </Boton>
          ))}
        </div>
      )}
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
