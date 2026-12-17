import type { MetadataRoute } from "next";
import { obtenerSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "@/lib/sitio";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { ajustes } = await obtenerSitio(SLUG_DEL_SITIO);
  return {
    rules: { userAgent: "*", allow: "/" },
    // Sin dirección del sitio (el cliente todavía no tiene dominio) no hay un mapa que apuntar.
    ...(ajustes.urlDelSitio === null ? {} : { sitemap: `${ajustes.urlDelSitio}/sitemap.xml` }),
  };
}
