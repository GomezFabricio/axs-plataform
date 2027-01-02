import Link from "next/link";
import type { ReactNode } from "react";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * El pie del marco de Axs (D31, D56): los dos enlaces fijos, a las condiciones del alta y al botón de arrepentimiento, fuera del
 * hueco: están también en las páginas del alta, donde la persona paga y que no pasan por ningún layout del proyecto 7. `children`
 * es el hueco para los enlaces del 7, que no repite el de arrepentimiento.
 */
export function PieDeAxs({ children }: { children?: ReactNode }) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-[var(--borde)] bg-[var(--fondo-alterno)] px-[clamp(20px,5vw,56px)] py-8">
      <span className="font-[family-name:var(--fuente-titulos)] text-lg font-bold tracking-tight text-[var(--texto)]">{TEXTOS_DEL_SITIO.marca}</span>
      {children}
      <nav aria-label={TEXTOS_DEL_SITIO.enlacesLegales}>
        <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-0 p-0 text-sm">
          <li>
            <Link href="/alta/condiciones" className="inline-flex min-h-11 items-center text-[var(--texto-secundario)] underline decoration-[var(--borde)] underline-offset-4 hover:text-[var(--acento-texto)]">
              {TEXTOS_DEL_SITIO.condiciones}
            </Link>
          </li>
          <li>
            <a href={RUTA_DEL_ARREPENTIMIENTO} className="inline-flex min-h-11 items-center text-[var(--texto-secundario)] underline decoration-[var(--borde)] underline-offset-4 hover:text-[var(--acento-texto)]">
              {TEXTOS_DEL_SITIO.arrepentimiento}
            </a>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
