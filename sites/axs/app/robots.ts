import type { MetadataRoute } from "next";
import { direccionDelSitio, sePuedeIndexar } from "@/lib/sitio";

// `robots.txt` de la vidriera (sección 16 del diseño, D44 y D50; el 6 lo dejó al 7, su sección 14). Sin `INDEXAR_SITIO_DE_AXS=1` o sin una
// dirección válida en `URL_DEL_SITIO_DE_AXS`, no se indexa nada, como decants. Con las dos, todo menos la vista previa (tarea 13), con el
// mapa del sitio. Las páginas del alta no se bloquean: un `Disallow` impediría que los buscadores lean el `noindex` que les pone el 6, y
// las condiciones del alta, enlazadas desde todas las páginas, podrían quedar indexadas sin contenido.
//
// Se arma en cada pedido, como el mapa del sitio (D109): la señal es la del servidor que corre, no la del build.
export const dynamic = "force-dynamic";

/** Las páginas de la vista previa del panel (tarea 13): son del borrador, nunca del público. */
const VISTA_PREVIA = "/vista-previa";

export default function robots(): MetadataRoute.Robots {
  const direccion = direccionDelSitio();
  if (!sePuedeIndexar() || direccion === null) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: VISTA_PREVIA },
    sitemap: new URL("/sitemap.xml", direccion).href,
  };
}
