import { notFound } from "next/navigation";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { variablesDePaleta } from "@axs/secciones/paletas";
import { LenisProvider } from "@/components/LenisProvider";
import { PaginaGenerica } from "@/components/PaginaGenerica";
import { paletaDe } from "@/lib/metadatos";
import { hayMuestrario, sitioDelMuestrario } from "@/lib/muestrario";

/**
 * Una sección del molde con los fixtures, para las capturas de diseño (`lib/muestrario.ts` dice qué parámetros lee). Se
 * dibuja con la misma página que un sitio publicado. La paleta va en `:root`, es decir en <html> como en el layout de un
 * sitio: la pone esta página porque el layout no recibe los parámetros, en una hoja que React sube al <head>.
 */
export default async function PaginaDelMuestrario({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!hayMuestrario()) notFound();
  const sitio = sitioDelMuestrario(await searchParams);
  if (sitio === null) notFound();
  const { ajustes } = sitio;
  const variables = Object.entries(variablesDePaleta(paletaDe(ajustes)))
    .map(([variable, valor]) => `${variable}:${valor}`)
    .join(";");
  return (
    <>
      <style href={`paleta-del-muestrario-${ajustes.paleta}`} precedence="default">{`:root{${variables}}`}</style>
      <ProveedorDeMovimiento estilo={ajustes.estiloDeAnimacion}>
        <LenisProvider>
          <PaginaGenerica sitio={sitio} />
        </LenisProvider>
      </ProveedorDeMovimiento>
    </>
  );
}
