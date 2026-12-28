import { notFound } from "next/navigation";
import { SitioNoDisponible } from "@axs/cms-client";
import { SitioNoDisponible as PaginaNoDisponible } from "@axs/secciones/basicos";
import { PaginaConAvisos } from "@/components/PaginaConAvisos";
import { sitioGenerico } from "@/lib/contenido";
import { sitioNoDisponibleDe } from "@/lib/sitioNoDisponible";

// Sin servicio, el layout ya dibuja la página neutra en lugar de esta; la página tampoco dibuja el sitio si llegara a pedirse sola.
export default async function PaginaDelSitio({ params }: { params: Promise<{ slug: string }> }) {
  const sitio = await sitioGenerico((await params).slug).catch(sitioNoDisponibleDe);
  if (sitio instanceof SitioNoDisponible) return <PaginaNoDisponible mensaje={sitio.mensaje} />;
  if (sitio === null) notFound();
  return <PaginaConAvisos sitio={sitio} />;
}
