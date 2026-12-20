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

/** Las cookies de una vista previa abierta: la del token (`lib/vistaPrevia.ts`, que no se importa acá: trae `next/headers`) y la del modo borrador de Next. */
const COOKIES_DE_LA_VISTA_PREVIA = ["vista-previa", "__prerender_bypass"];

/** Si el pedido es de la vista previa: una ruta de `/vista-previa` o cualquier página pedida con una vista previa abierta (la portada con el borrador). */
function esDeLaVistaPrevia(pedido: NextRequest): boolean {
  const ruta = pedido.nextUrl.pathname;
  return ruta === "/vista-previa" || ruta.startsWith("/vista-previa/") || COOKIES_DE_LA_VISTA_PREVIA.some((nombre) => pedido.cookies.has(nombre));
}

/**
 * Lo que la vista previa pide de la respuesta (tarea 9, foco 2): que no la enmarque nadie (`frame-ancestors`, y `X-Frame-Options`
 * para los navegadores viejos), que no se guarde en ninguna caché y que el pedido que sigue no cuente de dónde viene (la dirección
 * de `/vista-previa` lleva el token). Se decide acá, y no en `next.config.ts`, porque `headers()` de la configuración se calcula al
 * construir. La vista al costado del editor (la tarea 9b) será la excepción: solo la enmarca el panel.
 */
const ENCABEZADOS_DE_LA_VISTA_PREVIA: Readonly<Record<string, string>> = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

function reescribirA(pedido: NextRequest, camino: string, conConsulta = true): NextResponse {
  const destino = new URL(camino, pedido.url);
  if (conConsulta) destino.search = pedido.nextUrl.search;
  return NextResponse.rewrite(destino);
}

export function proxy(pedido: NextRequest): NextResponse {
  const ruta = pedido.nextUrl.pathname;
  if (ruta.startsWith("/s/")) return reescribirA(pedido, RUTA_SIN_SITIO, false);

  const slug = resolverSlug(pedido.headers.get("host"), DOMINIO_DE_SITIOS);
  if (slug !== null) {
    const respuesta = reescribirA(pedido, ruta === "/" ? `/s/${slug}` : `/s/${slug}${ruta}`);
    if (esDeLaVistaPrevia(pedido)) for (const [nombre, valor] of Object.entries(ENCABEZADOS_DE_LA_VISTA_PREVIA)) respuesta.headers.set(nombre, valor);
    return respuesta;
  }

  if (CON_MUESTRARIO && ruta === RUTA_DEL_MUESTRARIO) return NextResponse.next();
  return reescribirA(pedido, RUTA_SIN_SITIO, false);
}

/**
 * Pasa todo menos lo que Next sirve por su cuenta (`/_next/`) y los archivos de `public/` (las fotos del muestrario y las de
 * los productos de muestra): el proxy corre antes que `public/`, así que se los deja afuera por su ruta. Una exclusión por
 * extensión dejaría `/robots.txt` y `/sitemap.xml` sin reescribir al slug, en 404 (D49).
 */
export const config = { matcher: "/((?!_next/|muestrario/foto-|muestrario/perfumes/).*)" };
