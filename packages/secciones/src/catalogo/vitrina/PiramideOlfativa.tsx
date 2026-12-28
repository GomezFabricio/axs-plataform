import type { Producto, SeccionDeCatalogo } from "@axs/cms-client";
import type { ReactNode } from "react";
import { Icono } from "../../basicos/Icono";
import { iconoDeLaNota } from "./iconosDeLasNotas";
import { notasDeLaCapa } from "./piramide";

/** Los textos de la pirámide: el rótulo, el nombre de cada capa, cuándo se siente y la fuente. Todos del CMS (DP13). */
export type TextosDeLaPiramide = Pick<
  SeccionDeCatalogo["textos"],
  "piramide" | "salida" | "corazon" | "fondo" | "salidaCuando" | "corazonCuando" | "fondoCuando" | "fuenteDeLaPiramide"
>;

const CAPAS = ["salida", "corazon", "fondo"] as const;
const CUANDO = { salida: "salidaCuando", corazon: "corazonCuando", fondo: "fondoCuando" } as const;

/**
 * La pirámide olfativa de la ficha de la vitrina (tarea 11 del rediseño de los sitios, la ficha de `direccion-a-v5.html`): el rótulo
 * («Pirámide olfativa») y las tres capas apiladas, salida, corazón y fondo, que se ensanchan hacia abajo como se va asentando el
 * perfume, cada una con un verde un poco más hondo (la hoja de la ficha). Cada capa dice su nombre y cuándo se siente («lo primero que
 * olés») y sus notas una por una (`notasDeLaCapa`), con el ícono de Phosphor de la nota si alguno la nombra (`iconoDeLaNota`, escondido
 * del lector). Debajo, la fuente de la pirámide si el sitio la escribió («Pirámide según Fragrantica.»).
 *
 * Una capa sin notas no se dibuja; sin ninguna, no hay pirámide: ni el rótulo ni la fuente. Al abrirse la ficha, las que se dibujan
 * entran en escalera, de arriba abajo (la hoja, por su posición).
 */
export function PiramideOlfativa({ producto, textos }: { producto: Producto; textos: TextosDeLaPiramide }): ReactNode {
  const capas = CAPAS.map((capa) => ({ capa, notas: notasDeLaCapa(producto.notas[capa]) })).filter(({ notas }) => notas.length > 0);
  if (capas.length === 0) return null;
  const fuente = textos.fuenteDeLaPiramide.trim();
  return (
    <div className="vitrina-piramide" data-piramide="">
      <p className="vitrina-rotulo" data-rotulo="">
        {textos.piramide}
      </p>
      <ol className="vitrina-capas">
        {capas.map(({ capa, notas }) => (
          <li key={capa} className="vitrina-capa" data-capa={capa}>
            <p className="vitrina-capa-nombre" data-nombre-de-la-capa="">
              {textos[capa]} <span className="vitrina-capa-cuando">{textos[CUANDO[capa]]}</span>
            </p>
            <ul className="vitrina-notas-de-la-capa">
              {notas.map((nota) => {
                const icono = iconoDeLaNota(nota);
                return (
                  <li key={nota} data-nota="">
                    {icono === null ? null : <Icono nombre={icono} peso="regular" size={18} color="var(--acento-texto)" />}
                    {nota}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
      {fuente === "" ? null : (
        <p className="vitrina-piramide-fuente" data-fuente="">
          {textos.fuenteDeLaPiramide}
        </p>
      )}
    </div>
  );
}
