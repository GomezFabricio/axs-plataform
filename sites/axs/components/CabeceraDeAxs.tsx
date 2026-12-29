import type { ReactNode } from "react";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * La cabecera del marco de Axs (D31, D61): la marca y, a la derecha, el botón de arrepentimiento. Mínima y sin navegación propia:
 * `children` es el hueco donde el proyecto 7 pone la suya. El enlace de arrepentimiento está fuera del hueco y va siempre, para que
 * esté en la primera pantalla de cada página, también las del alta, donde la persona paga (Resolución 424/2020).
 */
export function CabeceraDeAxs({ children }: { children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-[clamp(20px,5vw,56px)] py-5">
      <a
        href="/"
        aria-label={TEXTOS_DEL_SITIO.irAlInicio}
        className="font-[family-name:var(--fuente-titulos)] text-2xl font-bold tracking-tight text-[var(--texto)] no-underline"
      >
        {TEXTOS_DEL_SITIO.marca}
      </a>
      {children}
      <a
        href={RUTA_DEL_ARREPENTIMIENTO}
        className="inline-flex min-h-11 items-center rounded-[var(--radio-sm)] border border-[var(--borde)] px-4 text-sm font-medium text-[var(--acento-texto)] no-underline transition-colors duration-150 ease-out hover:bg-[var(--acento-suave)]"
      >
        {TEXTOS_DEL_SITIO.arrepentimiento}
      </a>
    </header>
  );
}
