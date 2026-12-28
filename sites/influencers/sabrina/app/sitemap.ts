import type { MetadataRoute } from "next";
import { SitioNoDisponible, obtenerSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "@/lib/sitio";
import { sitioNoDisponibleDe } from "@/lib/sitioNoDisponible";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sitio = await obtenerSitio(SLUG_DEL_SITIO).catch(sitioNoDisponibleDe);
  // Un mapa del sitio lleva direcciones completas: sin dominio, o sin servicio (sección 18 del diseño de cobros), no hay nada que listar.
  if (sitio instanceof SitioNoDisponible || sitio.ajustes.urlDelSitio === null) return [];
  return [{ url: sitio.ajustes.urlDelSitio, changeFrequency: "monthly", priority: 1 }];
}
