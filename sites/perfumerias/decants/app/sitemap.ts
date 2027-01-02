import type { MetadataRoute } from "next";
import { obtenerSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "@/lib/sitio";

// Copiado de `sites/perfumerias/casa-benitez/app/sitemap.ts` (D18, D36).

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { ajustes } = await obtenerSitio(SLUG_DEL_SITIO);
  // Un mapa del sitio lleva direcciones completas: sin dominio no hay nada que listar.
  if (ajustes.urlDelSitio === null) return [];
  return [{ url: ajustes.urlDelSitio, changeFrequency: "monthly", priority: 1 }];
}
