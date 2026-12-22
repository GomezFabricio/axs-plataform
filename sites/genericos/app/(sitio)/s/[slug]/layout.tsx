import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { esMoldeGenerico } from "@axs/cms-client/moldes";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { PALETA_LAPACHO, estiloDeLaRaiz, variablesDePaleta } from "@axs/secciones/paletas";
import { LenisProvider } from "@/components/LenisProvider";
import { sitioGenerico } from "@/lib/contenido";
import { METADATOS_DEL_404, VIEWPORT_DEL_404, metadatosDe, paletaDe, viewportDe } from "@/lib/metadatos";
import { TIPOGRAFIAS } from "@/lib/tipografias";
import "../../../globals.css";

// El layout raíz de cada sitio genérico (DP14, D36): no hay layout más arriba, así la vista previa (tarea 9) y el muestrario
// tienen el suyo y no le piden nada al CMS por este. El proxy trae acá cada pedido con el slug de su host.
//
// Pide lo publicado del slug (`sitioGenerico`, que Next responde una sola vez por pedido aunque la llamen el layout, los
// metadatos y la página) y solo dibuja un sitio de un molde genérico. La paleta va en <html> para que `body` y `::selection`
// también la vean, con la tipografía del molde.
//
// Si el slug no es de un sitio que la aplicación dibuja (el CMS no lo tiene, o es a medida), el layout no llama a `notFound()`:
// desde un layout raíz Next dibujaría su 404 en inglés, no el de la aplicación. Pone un <html> neutro y deja que la página lo
// rechace, así responde 404 con `not-found.tsx` (D65).

type Parametros = { params: Promise<{ slug: string }> };

async function sitioDelSlug({ params }: Parametros) {
  return sitioGenerico((await params).slug);
}

export async function generateMetadata(parametros: Parametros): Promise<Metadata> {
  const sitio = await sitioDelSlug(parametros);
  return sitio === null ? METADATOS_DEL_404 : metadatosDe(sitio.ajustes);
}

export async function generateViewport(parametros: Parametros): Promise<Viewport> {
  const sitio = await sitioDelSlug(parametros);
  return sitio === null ? VIEWPORT_DEL_404 : viewportDe(sitio.ajustes);
}

export default async function LayoutDelSitio({ params, children }: Parametros & { children: React.ReactNode }) {
  const sitio = await sitioDelSlug({ params });
  // `sitioGenerico` ya dejó afuera los moldes a medida; esto además le dice al compilador qué molde es.
  if (sitio === null || !esMoldeGenerico(sitio.ajustes.molde)) {
    return (
      <html lang="es" className={TIPOGRAFIAS.marcaPersonal.clases} style={variablesDePaleta(PALETA_LAPACHO) as CSSProperties}>
        <body>{children}</body>
      </html>
    );
  }
  const { ajustes } = sitio;
  return (
    <html lang="es" className={TIPOGRAFIAS[sitio.ajustes.molde].clases} style={estiloDeLaRaiz(paletaDe(ajustes)) as CSSProperties}>
      <body>
        <ProveedorDeMovimiento estilo={ajustes.estiloDeAnimacion}>
          <LenisProvider>{children}</LenisProvider>
        </ProveedorDeMovimiento>
      </body>
    </html>
  );
}
