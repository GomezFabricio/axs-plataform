import { obtenerSitio } from "@axs/cms-client";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";
import { SLUG_DEL_SITIO } from "@/lib/sitio";

export default async function Pagina() {
  return <PaginaDelSitio sitio={await obtenerSitio(SLUG_DEL_SITIO)} />;
}
