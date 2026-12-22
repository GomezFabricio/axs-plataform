import { TIPOGRAFIAS } from "@/lib/tipografias";
import "../../globals.css";

// El layout raíz del muestrario (DP14): no le pide nada al CMS. Dibuja el mismo <html> que el de un sitio; la tipografía, la
// paleta y el estilo de animación los pone la página, que es la que lee los parámetros (un layout no los recibe, D64 del
// proyecto 4). La de marca personal queda acá solo para el cuerpo vacío de un 404 (D43 del molde de perfumerías).
// No decide si hay muestrario: lo decide la página (y antes el proxy), así su 404 es el de `not-found.tsx` (D65).
export default function LayoutDelMuestrario({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={TIPOGRAFIAS.marcaPersonal.clases}>
      <body>{children}</body>
    </html>
  );
}
