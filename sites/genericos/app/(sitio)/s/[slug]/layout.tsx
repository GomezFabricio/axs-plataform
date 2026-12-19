import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { esMoldeGenerico } from "@axs/cms-client/moldes";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { variablesDePaleta } from "@axs/secciones/paletas";
import { LenisProvider } from "@/components/LenisProvider";
import { sitioGenerico } from "@/lib/contenido";
import { metadatosDe, paletaDe, viewportDe } from "@/lib/metadatos";
import { TIPOGRAFIAS } from "@/lib/tipografias";
import "../../../globals.css";

// El layout raíz de cada sitio genérico (DP14, D36): no hay layout más arriba, así la vista previa (tarea 9) y el muestrario
// tienen el suyo y no le piden nada al CMS por este. El proxy trae acá cada pedido con el slug de su host.
//
// Pide lo publicado del slug (`sitioGenerico`, que Next responde una sola vez por pedido aunque la llamen el layout, los
// metadatos y la página) y solo dibuja un sitio de un molde genérico: un slug que el CMS no tiene, o un sitio a medida, da el
// 404. La paleta va en <html> para que `body` y `::selection` también la vean, con la tipografía del molde.

type Parametros = { params: Promise<{ slug: string }> };

async function sitioDelSlug({ params }: Parametros) {
  const sitio = await sitioGenerico((await params).slug);
  if (sitio === null) notFound();
  return sitio;
}

export async function generateMetadata(parametros: Parametros): Promise<Metadata> {
  return metadatosDe((await sitioDelSlug(parametros)).ajustes);
}

export async function generateViewport(parametros: Parametros): Promise<Viewport> {
  return viewportDe((await sitioDelSlug(parametros)).ajustes);
}

export default async function LayoutDelSitio({ params, children }: Parametros & { children: React.ReactNode }) {
  const { ajustes } = await sitioDelSlug({ params });
  // `sitioGenerico` ya dejó afuera los moldes a medida; esto además le dice al compilador qué molde es.
  if (!esMoldeGenerico(ajustes.molde)) notFound();
  return (
    <html lang="es" className={TIPOGRAFIAS[ajustes.molde].clases} style={variablesDePaleta(paletaDe(ajustes)) as CSSProperties}>
      <body>
        <ProveedorDeMovimiento estilo={ajustes.estiloDeAnimacion}>
          <LenisProvider>{children}</LenisProvider>
        </ProveedorDeMovimiento>
      </body>
    </html>
  );
}
