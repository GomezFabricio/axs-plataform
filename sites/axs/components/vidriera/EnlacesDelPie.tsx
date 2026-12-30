import Link from "next/link";
import type { EntradaDelMenu } from "@/lib/paginas";

/**
 * Lo que la vidriera suma al pie del marco (D47): el menú otra vez, para quien llega al final de la página, el contacto y la política de
 * privacidad, cada uno con el título de su sección o documento. Los enlaces fijos del 6 (las condiciones del alta y el botón de
 * arrepentimiento) quedan fuera del hueco y no se repiten. Con el aspecto de los enlaces del pie del 6.
 */
export function EnlacesDelPie({ etiqueta, enlaces }: { etiqueta: string; enlaces: readonly EntradaDelMenu[] }) {
  if (enlaces.length === 0) return null;
  return (
    <nav aria-label={etiqueta}>
      <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-0 p-0 text-sm">
        {enlaces.map(({ etiqueta: texto, ruta }) => (
          <li key={ruta}>
            <Link
              href={ruta}
              className="inline-flex min-h-11 items-center text-[var(--texto-secundario)] underline decoration-[var(--borde)] underline-offset-4 hover:text-[var(--acento-texto)]"
            >
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
