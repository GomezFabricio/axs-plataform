import type { MetadataRoute } from "next";
import { SitioNoDisponible, obtenerSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "@/lib/sitio";
import { sitioNoDisponibleDe } from "@/lib/sitioNoDisponible";

// Copiado de `sites/influencers/sabrina/app/robots.ts` (D36).

export default async function robots(): Promise<MetadataRoute.Robots> {
  const sitio = await obtenerSitio(SLUG_DEL_SITIO).catch(sitioNoDisponibleDe);
  // Sin servicio (sección 18 del diseño de cobros), como si el sitio no tuviera dirección: que no se indexe nada.
  if (sitio instanceof SitioNoDisponible) return { rules: { userAgent: "*", disallow: "/" } };
  const { ajustes } = sitio;
  return {
    rules: { userAgent: "*", allow: "/" },
    // Sin dirección del sitio (el cliente todavía no tiene dominio) no hay un mapa que apuntar.
    ...(ajustes.urlDelSitio === null ? {} : { sitemap: `${ajustes.urlDelSitio}/sitemap.xml` }),
  };
}
