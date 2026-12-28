import { SitioNoDisponible } from "@axs/cms-client";
import { sitioGenericoPublicado } from "@/lib/contenido";
import { sitioNoDisponibleDe } from "@/lib/sitioNoDisponible";

// Se arma al pedirlo, con el slug del host. Sin esto Next intenta construirlo con un slug de relleno (`/s/-/...`) y le pide
// el sitio al CMS en `next build` (D64). Lo que trae del CMS igual queda en caché 60 segundos por slug (`obtenerSitio`).
export const dynamic = "force-dynamic";

/**
 * `/sitemap.xml` de cada sitio genérico, reescrito por el proxy a `/s/<slug>/sitemap.xml` (DP14): la página de un sitio
 * genérico es una sola. Un mapa lleva direcciones completas: sin dirección del sitio no lista nada. La dirección la arma el
 * CMS (`urlDelSitio`, solo `https://`); igual se escapa lo que el XML no admite suelto. Sin servicio (sección 18 del diseño de cobros),
 * como si el sitio no tuviera dirección: el mapa no lista nada.
 */
function paraElXml(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function GET(_pedido: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const sitio = await sitioGenericoPublicado((await params).slug).catch(sitioNoDisponibleDe);
  if (sitio === null) return new Response(null, { status: 404 });
  const urlDelSitio = sitio instanceof SitioNoDisponible ? null : sitio.ajustes.urlDelSitio;
  const direcciones = urlDelSitio === null ? "" : `<url>\n<loc>${paraElXml(urlDelSitio)}</loc>\n<changefreq>monthly</changefreq>\n<priority>1</priority>\n</url>\n`;
  const mapa = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${direcciones}</urlset>\n`;
  return new Response(mapa, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
