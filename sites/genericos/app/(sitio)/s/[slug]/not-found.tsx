import { PaginaNoEncontrada } from "@/components/PaginaNoEncontrada";

// El 404 de un slug que la aplicación no dibuja (el CMS no lo tiene, o es de un molde a medida): `page.tsx` llama a `notFound()`
// y Next dibuja esto dentro del layout del sitio, que para ese slug pone un <html> neutro (D65).
export default function SitioNoEncontrado() {
  return <PaginaNoEncontrada />;
}
