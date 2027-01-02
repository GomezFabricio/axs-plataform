"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { EntradaDelMenu } from "@/lib/paginas";

/**
 * El menú de la cabecera de la vidriera (diseño, sección 6): una lista de enlaces dentro de un `<nav>`, en el orden de tabulación, sin
 * menú desplegable (son tres palabras: en el celular pasan a su propia fila, como en la maqueta). La página en la que está la persona
 * lleva `aria-current="page"` y un subrayado del acento, no solo otro color. Es de cliente solo para saber la ruta: el texto llega del
 * servidor, del CMS y de `lib/textos.ts`.
 */
export function MenuDeLaVidriera({ etiqueta, entradas }: { etiqueta: string; entradas: readonly EntradaDelMenu[] }) {
  const actual = usePathname();
  if (entradas.length === 0) return null;
  return (
    <nav
      aria-label={etiqueta}
      className="mr-auto max-[760px]:order-3 max-[760px]:mr-0 max-[760px]:w-full max-[760px]:border-t max-[760px]:border-[var(--borde-tenue)]"
    >
      <ul className="m-0 flex list-none flex-wrap gap-x-[26px] p-0 max-[760px]:gap-x-[22px]">
        {entradas.map(({ etiqueta: texto, ruta }) => (
          <li key={ruta}>
            <Link
              href={ruta}
              aria-current={actual === ruta ? "page" : undefined}
              className="inline-flex min-h-11 items-center font-medium text-[var(--texto-secundario)] no-underline hover:text-[var(--texto)] aria-[current=page]:text-[var(--texto)] aria-[current=page]:underline aria-[current=page]:decoration-[var(--acento)] aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
            >
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
