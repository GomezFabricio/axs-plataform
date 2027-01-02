import type { MetadataRoute } from "next";
import { SitioNoDisponible, obtenerSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "@/lib/sitio";
import { sitioNoDisponibleDe } from "@/lib/sitioNoDisponible";

// Copiado de `sites/perfumerias/casa-benitez/app/robots.ts` (D18, D36), con «no indexar» mientras no haya dominio (sección 19 del
// diseño: el sitio se ve en la vista previa y no se publica al público sin el proyecto 8).

export default async function robots(): Promise<MetadataRoute.Robots> {
  const sitio = await obtenerSitio(SLUG_DEL_SITIO).catch(sitioNoDisponibleDe);
  // Sin servicio (sección 18 del diseño de cobros), como si el sitio no tuviera dirección: que no se indexe nada.
  if (sitio instanceof SitioNoDisponible) return { rules: { userAgent: "*", disallow: "/" } };
  const { ajustes } = sitio;
  // Sin dirección del sitio (el cliente todavía no tiene dominio) no se indexa nada y no hay un mapa que apuntar.
  if (ajustes.urlDelSitio === null) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${ajustes.urlDelSitio}/sitemap.xml`,
  };
}
