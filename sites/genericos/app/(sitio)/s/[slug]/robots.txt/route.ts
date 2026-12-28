import { SitioNoDisponible } from "@axs/cms-client";
import { sitioGenericoPublicado } from "@/lib/contenido";
import { sitioNoDisponibleDe } from "@/lib/sitioNoDisponible";

// Se arma al pedirlo, con el slug del host. Sin esto Next intenta construirlo con un slug de relleno (`/s/-/...`) y le pide
// el sitio al CMS en `next build` (D64). Lo que trae del CMS igual queda en caché 60 segundos por slug (`obtenerSitio`).
export const dynamic = "force-dynamic";

/**
 * `/robots.txt` de cada sitio genérico: el proxy lo reescribe a `/s/<slug>/robots.txt` con el slug del host (DP14). Es una
 * ruta y no el `robots.ts` de metadatos, que solo vive en la raíz de `app/` y no sabría de qué sitio es. Sin dirección del
 * sitio (el CMS no la sabe) no hay un mapa al que apuntar. Sin servicio (sección 18 del diseño de cobros), como si el sitio no tuviera
 * dirección: que no se indexe nada.
 */
export async function GET(_pedido: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const sitio = await sitioGenericoPublicado((await params).slug).catch(sitioNoDisponibleDe);
  if (sitio instanceof SitioNoDisponible) return new Response("User-Agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (sitio === null) return new Response(null, { status: 404 });
  const { urlDelSitio } = sitio.ajustes;
  const mapa = urlDelSitio === null ? "" : `\nSitemap: ${urlDelSitio}/sitemap.xml\n`;
  return new Response(`User-Agent: *\nAllow: /\n${mapa}`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
