"use client";

import { COLORES_DE_LAS_PALETAS_DEL_ALTA, ETIQUETAS_DE_PALETA, PALETAS_DEL_ALTA, type ClaveMoldeGenerico, type PaletaDelAlta } from "@axs/cms-client/claves";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * Las paletas del molde (diseño, sección 5): la persona elige entre las que están diseñadas, nunca arma una. Una por opción, con su
 * muestra (el fondo y el acento de la paleta) y su nombre del catálogo. Cada una es un botón de opción: se llega con el teclado, las
 * flechas cambian de una a otra. Lo que pasa al elegir (pedirlo al CMS, recargar el marco) es de quien la usa.
 *
 * Mientras una paleta cambia, las opciones no se deshabilitan (`disabled` le saca el foco a la que se usó y cae al `<body>`): quedan con
 * `aria-disabled` y una elección nueva se ignora hasta que termine.
 *
 * La región de estado está siempre dibujada y vacía hasta que hay algo que decir: lo que se escribe en una región que ya existe se anuncia.
 */
export function Paletas({
  rubro,
  paleta,
  ocupada,
  anuncio,
  error,
  alElegir,
}: {
  rubro: ClaveMoldeGenerico;
  paleta: PaletaDelAlta;
  ocupada: boolean;
  anuncio: string | null;
  error: string | null;
  alElegir: (paleta: PaletaDelAlta) => void;
}) {
  const T = TEXTOS_DEL_SITIO.alta.vista;
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" aria-busy={ocupada}>
      <legend className="mb-2 p-0 text-sm font-medium text-[var(--texto)]">{T.paletas.leyenda}</legend>
      <div className="flex flex-wrap gap-2">
        {PALETAS_DEL_ALTA[rubro].map((clave) => {
          const colores = COLORES_DE_LAS_PALETAS_DEL_ALTA[clave];
          return (
            <label
              key={clave}
              className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-[var(--radio-sm)] border border-[var(--borde)] bg-[var(--superficie)] py-2 pl-2.5 pr-4 text-sm text-[var(--texto)] has-[:checked]:border-[var(--acento)] has-[:checked]:bg-[var(--acento-suave)] has-[[aria-disabled=true]]:cursor-progress has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--acento-texto)]"
            >
              <input
                type="radio"
                name="paleta"
                value={clave}
                checked={paleta === clave}
                aria-disabled={ocupada || undefined}
                onChange={() => {
                  if (!ocupada) alElegir(clave);
                }}
                className="sr-only"
              />
              <span aria-hidden="true" className="relative block size-7 shrink-0 overflow-hidden rounded-full border border-[var(--borde)]" style={{ background: colores.fondo }}>
                <span className="absolute inset-x-0 bottom-0 block h-1/2" style={{ background: colores.acento }} />
              </span>
              {ETIQUETAS_DE_PALETA[clave]}
            </label>
          );
        })}
      </div>
      <p role="status" className="sr-only">
        {ocupada ? T.paletaCambiando : anuncio}
      </p>
      <p aria-live="polite" className="m-0 mt-2 text-sm font-medium text-[var(--acento-texto)] empty:mt-0">
        {error}
      </p>
    </fieldset>
  );
}
