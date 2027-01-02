import { SitioNoDisponible } from "@axs/cms-client";
import { SitioNoDisponible as PaginaNoDisponible } from "@axs/secciones/basicos";
import { PaginaConAvisos } from "@/components/PaginaConAvisos";
import { contenidoParaMostrar } from "@/lib/contenido";
import { sitioNoDisponibleDe } from "@/lib/sitioNoDisponible";

// Copiado de `sites/perfumerias/casa-benitez/app/(sitio)/page.tsx` (D18, D36).

// Sin servicio, el layout ya dibuja la página neutra en lugar de esta; la página tampoco dibuja el sitio si llegara a pedirse sola.
export default async function Pagina() {
  const sitio = await contenidoParaMostrar().catch(sitioNoDisponibleDe);
  if (sitio instanceof SitioNoDisponible) return <PaginaNoDisponible mensaje={sitio.mensaje} />;
  return <PaginaConAvisos sitio={sitio} />;
}
