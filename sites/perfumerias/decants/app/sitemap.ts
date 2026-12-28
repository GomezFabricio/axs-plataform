import type { MetadataRoute } from "next";
import { SitioNoDisponible, obtenerSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "@/lib/sitio";
import { sitioNoDisponibleDe } from "@/lib/sitioNoDisponible";

// Copiado de `sites/perfumerias/casa-benitez/app/sitemap.ts` (D18, D36).

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sitio = await obtenerSitio(SLUG_DEL_SITIO).catch(sitioNoDisponibleDe);
  // Sin servicio (sección 18 del diseño de cobros), como si el sitio no tuviera dirección: no hay nada que listar.
  if (sitio instanceof SitioNoDisponible) return [];
  const { ajustes } = sitio;
  // Un mapa del sitio lleva direcciones completas: sin dominio no hay nada que listar.
  if (ajustes.urlDelSitio === null) return [];
  return [{ url: ajustes.urlDelSitio, changeFrequency: "monthly", priority: 1 }];
}
