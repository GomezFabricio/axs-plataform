import { notFound } from "next/navigation";
import { PaginaGenerica } from "@/components/PaginaGenerica";
import { sitioGenerico } from "@/lib/contenido";

export default async function PaginaDelSitio({ params }: { params: Promise<{ slug: string }> }) {
  const sitio = await sitioGenerico((await params).slug);
  if (sitio === null) notFound();
  return <PaginaGenerica sitio={sitio} />;
}
