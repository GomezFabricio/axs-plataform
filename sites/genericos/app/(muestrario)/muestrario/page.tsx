import { notFound } from "next/navigation";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { esquemaDeColorDe, variablesDePaleta } from "@axs/secciones/paletas";
import { esMoldeGenerico } from "@axs/cms-client/moldes";
import { LenisProvider } from "@/components/LenisProvider";
import { PaginaGenerica } from "@/components/PaginaGenerica";
import { paletaDe } from "@/lib/metadatos";
import { TIPOGRAFIAS } from "@/lib/tipografias";
import { TIPOGRAFIAS_ALTERNATIVAS } from "@/lib/tipografiaAlternativa";
import { hayMuestrario, sitioDelMuestrario, tipografiaDelMuestrario } from "@/lib/muestrario";

/**
 * Una sección del molde con los fixtures, para las capturas de diseño (`lib/muestrario.ts` dice qué parámetros lee). Se
 * dibuja con la misma página que un sitio publicado. La paleta (y, si es oscura, `color-scheme: dark`) va en `:root`, es decir en
 * <html> como en el layout de un sitio: la pone esta página porque el layout no recibe los parámetros, en una hoja que React sube al <head>. Por lo mismo, la
 * tipografía del molde va en un `div` que envuelve todo: sus variables (`--fuente-titulos` y `--fuente-texto`) valen para cada
 * sección de adentro (H6, D43 del molde de perfumerías). Con `tipografia=alternativa`, ese `div` lleva la pareja que se propone
 * para comparar (D83).
 */
export default async function PaginaDelMuestrario({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!hayMuestrario()) notFound();
  const parametros = await searchParams;
  const sitio = sitioDelMuestrario(parametros);
  if (sitio === null) notFound();
  const { ajustes } = sitio;
  if (!esMoldeGenerico(ajustes.molde)) notFound();
  const conAlternativa = Object.keys(TIPOGRAFIAS_ALTERNATIVAS) as (keyof typeof TIPOGRAFIAS_ALTERNATIVAS)[];
  const tipografia = tipografiaDelMuestrario(parametros, ajustes.molde, conAlternativa);
  if (tipografia === null) notFound();
  const clases = tipografia === "alternativa" ? TIPOGRAFIAS_ALTERNATIVAS[ajustes.molde]!.clases : TIPOGRAFIAS[ajustes.molde].clases;
  const paleta = paletaDe(ajustes);
  const esquema = esquemaDeColorDe(paleta);
  const variables = [...Object.entries(variablesDePaleta(paleta)), ...(esquema === null ? [] : [["color-scheme", esquema]])]
    .map(([variable, valor]) => `${variable}:${valor}`)
    .join(";");
  return (
    <>
      <style href={`paleta-del-muestrario-${ajustes.paleta}`} precedence="default">{`:root{${variables}}`}</style>
      <div className={clases}>
        <ProveedorDeMovimiento estilo={ajustes.estiloDeAnimacion}>
          <LenisProvider>
            <PaginaGenerica sitio={sitio} />
          </LenisProvider>
        </ProveedorDeMovimiento>
      </div>
    </>
  );
}
