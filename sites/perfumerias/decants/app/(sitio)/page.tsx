import { PaginaConAvisos } from "@/components/PaginaConAvisos";
import { contenidoParaMostrar } from "@/lib/contenido";

// Copiado de `sites/perfumerias/casa-benitez/app/(sitio)/page.tsx` (D18, D36).

export default async function Pagina() {
  return <PaginaConAvisos sitio={await contenidoParaMostrar()} />;
}
