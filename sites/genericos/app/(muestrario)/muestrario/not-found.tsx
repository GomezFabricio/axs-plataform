import { PaginaNoEncontrada } from "@/components/PaginaNoEncontrada";

// El 404 del muestrario: sin `MUESTRARIO=1` o con un parámetro que el molde no ofrece, `page.tsx` llama a `notFound()` (D65).
export default function MuestrarioNoEncontrado() {
  return <PaginaNoEncontrada />;
}
