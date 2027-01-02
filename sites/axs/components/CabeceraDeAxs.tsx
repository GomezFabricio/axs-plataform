import type { ReactNode } from "react";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { CONTENEDOR } from "@/components/vidriera/clases";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * La cabecera del marco de Axs (D31, D61): la marca y, a la derecha, el botón de arrepentimiento. Mínima y sin navegación propia:
 * `children` es el hueco donde el proyecto 7 pone la suya, y `acciones` lo que va después del botón de arrepentimiento, al final de la
 * fila (el botón lleno al alta, como en la maqueta, D100). El enlace de arrepentimiento está fuera de los huecos y va siempre, para que
 * esté en la primera pantalla de cada página, también las del alta, donde la persona paga (Resolución 424/2020).
 *
 * Lo de adentro va en el `CONTENEDOR` de las secciones (D102): en una pantalla ancha la marca y los botones siguen la columna del
 * contenido y no se van a los bordes.
 */
export function CabeceraDeAxs({ children, acciones }: { children?: ReactNode; acciones?: ReactNode }) {
  return (
    <header>
      <div className={`${CONTENEDOR} flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5`}>
        <a
          href="/"
          aria-label={TEXTOS_DEL_SITIO.irAlInicio}
          className="font-[family-name:var(--fuente-titulos)] text-2xl font-bold tracking-tight text-[var(--texto)] no-underline"
        >
          {TEXTOS_DEL_SITIO.marca}
        </a>
        {children}
        <div className="ml-auto flex items-center gap-2.5">
          <a
            href={RUTA_DEL_ARREPENTIMIENTO}
            className="inline-flex min-h-11 items-center rounded-[var(--radio-boton)] border border-[var(--borde)] px-4 text-sm font-medium text-[var(--acento-texto)] no-underline hover:bg-[var(--acento-suave)]"
          >
            {TEXTOS_DEL_SITIO.arrepentimiento}
          </a>
          {acciones}
        </div>
      </div>
    </header>
  );
}
