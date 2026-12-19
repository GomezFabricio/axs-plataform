import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolverSlug } from "@/lib/host";

/**
 * El proxy de la aplicación genérica (DP5, diseño sección 10): cada pedido va a la ruta interna del slug que sale de su host,
 * `/s/<slug><ruta>`, así cada sitio se cachea por slug y nadie pide un sitio por la ruta. Una ruta pedida que ya empieza con
 * `/s/` no se sirve: si no, `beto.<dominio>/s/ana` mostraría a `ana` (foco 1 del plan). Sin slug solo existe el muestrario,
 * y solo con `MUESTRARIO=1`. Todo lo demás va a `RUTA_SIN_SITIO`, que no existe: responde el 404 de `app/global-not-found.tsx`.
 *
 * `DOMINIO_DE_SITIOS` y `MUESTRARIO` se leen al arrancar. Sin `DOMINIO_DE_SITIOS` ningún host resuelve un slug (D49).
 */

const DOMINIO_DE_SITIOS = process.env["DOMINIO_DE_SITIOS"] ?? "";
const CON_MUESTRARIO = process.env["MUESTRARIO"] === "1";

/** Una carpeta que empieza con `_` es privada en `app/` (no es una ruta): este camino nunca puede llegar a una página. */
export const RUTA_SIN_SITIO = "/_sin-sitio";

const RUTA_DEL_MUESTRARIO = "/muestrario";

function reescribirA(pedido: NextRequest, camino: string, conConsulta = true): NextResponse {
  const destino = new URL(camino, pedido.url);
  if (conConsulta) destino.search = pedido.nextUrl.search;
  return NextResponse.rewrite(destino);
}

export function proxy(pedido: NextRequest): NextResponse {
  const ruta = pedido.nextUrl.pathname;
  if (ruta.startsWith("/s/")) return reescribirA(pedido, RUTA_SIN_SITIO, false);

  const slug = resolverSlug(pedido.headers.get("host"), DOMINIO_DE_SITIOS);
  if (slug !== null) return reescribirA(pedido, ruta === "/" ? `/s/${slug}` : `/s/${slug}${ruta}`);

  if (CON_MUESTRARIO && ruta === RUTA_DEL_MUESTRARIO) return NextResponse.next();
  return reescribirA(pedido, RUTA_SIN_SITIO, false);
}

/**
 * Pasa todo menos lo que Next sirve por su cuenta (`/_next/`) y los archivos de `public/` (las fotos del muestrario y las de
 * los productos de muestra): el proxy corre antes que `public/`, así que se los deja afuera por su ruta. Una exclusión por
 * extensión dejaría `/robots.txt` y `/sitemap.xml` sin reescribir al slug, en 404 (D49).
 */
export const config = { matcher: "/((?!_next/|muestrario/foto-|muestrario/perfumes/).*)" };
