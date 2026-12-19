import { notFound } from "next/navigation";
import { TIPOGRAFIAS } from "@/lib/tipografias";
import { hayMuestrario } from "@/lib/muestrario";
import "../../globals.css";

// El layout raíz del muestrario (DP14): no le pide nada al CMS. Dibuja el mismo <html> que el de un sitio, con la tipografía
// del molde; la paleta y el estilo de animación los pone la página, que es la que lee los parámetros (un layout no los recibe).
// Solo existe con `MUESTRARIO=1`: el proxy además lo deja solo en el host sin slug.
export default function LayoutDelMuestrario({ children }: { children: React.ReactNode }) {
  if (!hayMuestrario()) notFound();
  return (
    <html lang="es" className={TIPOGRAFIAS.marcaPersonal.clases}>
      <body>{children}</body>
    </html>
  );
}
