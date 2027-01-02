import { PaginaConAvisos } from "@/components/PaginaConAvisos";
import { contenidoParaMostrar } from "@/lib/contenido";

// Copiado de `sites/influencers/sabrina/app/(sitio)/page.tsx` (D36).

export default async function Pagina() {
  return <PaginaConAvisos sitio={await contenidoParaMostrar()} />;
}
