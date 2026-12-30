import Link from "next/link";
import { ENLACE_DEL_PIE, LISTA_DEL_PIE } from "@/components/PieDeAxs";
import type { EntradaDelMenu } from "@/lib/paginas";

/**
 * Lo que la vidriera suma al pie del marco (D47): el menú otra vez, para quien llega al final de la página, el contacto y la política de
 * privacidad, cada uno con el título de su sección o documento. Los enlaces fijos del 6 (las condiciones del alta y el botón de
 * arrepentimiento) quedan fuera del hueco y no se repiten. Con el aspecto y la lista de los enlaces del pie del 6, uno debajo del otro.
 */
export function EnlacesDelPie({ etiqueta, enlaces }: { etiqueta: string; enlaces: readonly EntradaDelMenu[] }) {
  if (enlaces.length === 0) return null;
  return (
    <nav aria-label={etiqueta}>
      <ul className={LISTA_DEL_PIE}>
        {enlaces.map(({ etiqueta: texto, ruta }) => (
          <li key={ruta}>
            <Link href={ruta} className={ENLACE_DEL_PIE}>
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
