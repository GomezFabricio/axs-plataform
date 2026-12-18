import { PaginaConAvisos } from "@/components/PaginaConAvisos";
import { contenidoParaMostrar } from "@/lib/contenido";

export default async function Pagina() {
  return <PaginaConAvisos sitio={await contenidoParaMostrar()} />;
}
