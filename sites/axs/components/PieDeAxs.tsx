import Link from "next/link";
import type { ReactNode } from "react";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { CONTENEDOR, GRILLA } from "@/components/vidriera/clases";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/** Un enlace del pie: 44 px de alto para el dedo, subrayado suave. Lo usan los del marco y los de la vidriera (`EnlacesDelPie`). */
export const ENLACE_DEL_PIE =
  "inline-flex min-h-11 items-center text-[var(--texto-secundario)] underline decoration-[var(--borde)] underline-offset-4 hover:text-[var(--acento-texto)]";

/** Una lista de enlaces del pie: uno debajo del otro, así ninguno queda solo en un renglón de una fila partida (D102). */
export const LISTA_DEL_PIE = "m-0 grid list-none gap-0 p-0 text-sm";

/**
 * El pie del marco de Axs (D31, D56): los dos enlaces fijos, a las condiciones del alta y al botón de arrepentimiento, fuera del
 * hueco: están también en las páginas del alta, donde la persona paga y que no pasan por ningún layout del proyecto 7. `children`
 * es el hueco para los enlaces del 7, que no repite el de arrepentimiento.
 *
 * Va sobre la grilla de la página, dentro del `CONTENEDOR` (D102), como el pie de la maqueta: la marca en la columna ancha (de la 1 a la
 * 8) y las dos listas en la angosta de la derecha, la del hueco (desde la columna 9, la línea del texto de los rubros) y la de los legales
 * al lado. Sin el hueco (el marco del alta), los legales arrancan en la 9: ninguna columna queda vacía entre la marca y una lista (D120).
 * Hasta 1080 px, la marca arriba a todo el ancho y las dos listas en dos columnas iguales.
 *
 * La vidriera le pasa además el `lema` y la `nota` del pie del CMS (`ajustes.pie.descripcion` y `ajustes.pie.nota`, D114): el lema va
 * debajo de la marca y la nota en su propia fila, al final, sobre un filete, como en la maqueta. El marco del alta se dibuja sin el CMS y
 * no los pasa; un texto vacío tampoco deja un párrafo vacío.
 */
export function PieDeAxs({ children, lema, nota }: { children?: ReactNode; lema?: string; nota?: string }) {
  const conLema = lema !== undefined && lema.trim() !== "";
  const conNota = nota !== undefined && nota.trim() !== "";
  const conHueco = children !== undefined && children !== null;
  return (
    <footer className="border-t border-[var(--borde)] bg-[var(--fondo-alterno)]">
      <div className={`${CONTENEDOR} ${GRILLA} items-start py-10`}>
        <div className="col-span-8 max-[1080px]:col-span-full">
          <span className="block font-[family-name:var(--fuente-titulos)] text-lg leading-11 font-bold tracking-tight text-[var(--texto)]">{TEXTOS_DEL_SITIO.marca}</span>
          {conLema ? (
            <p data-lema="" className="m-0 max-w-[36ch] text-sm leading-relaxed text-pretty text-[var(--texto-secundario)]">
              {lema}
            </p>
          ) : null}
        </div>
        {conHueco ? <div className="col-span-2 col-start-9 max-[1080px]:col-span-6 max-[1080px]:col-start-1">{children}</div> : null}
        <nav
          aria-label={TEXTOS_DEL_SITIO.enlacesLegales}
          className={`col-span-2 ${conHueco ? "col-start-11 max-[1080px]:col-start-7" : "col-start-9 max-[1080px]:col-start-1"} max-[1080px]:col-span-6`}
        >
          <ul className={LISTA_DEL_PIE}>
            <li>
              <Link href="/alta/condiciones" className={ENLACE_DEL_PIE}>
                {TEXTOS_DEL_SITIO.condiciones}
              </Link>
            </li>
            <li>
              <a href={RUTA_DEL_ARREPENTIMIENTO} className={ENLACE_DEL_PIE}>
                {TEXTOS_DEL_SITIO.arrepentimiento}
              </a>
            </li>
          </ul>
        </nav>
        {conNota ? (
          <p data-nota="" className="col-span-full m-0 border-t border-[var(--borde)] pt-5 text-sm text-[var(--texto-tenue)]">
            {nota}
          </p>
        ) : null}
      </div>
    </footer>
  );
}
