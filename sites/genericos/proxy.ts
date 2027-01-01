import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { origenDelPanel, origenDelSitioDeAxs } from "@axs/secciones/panel";
import { COOKIE_DE_VISTA_PREVIA, COOKIE_DEL_MODO_BORRADOR } from "@/lib/cookiesDeLaVistaPrevia";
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

/** Las cookies de una vista previa abierta: la del token y la del modo borrador de Next (sus nombres, en `lib/cookiesDeLaVistaPrevia.ts`). */
const COOKIES_DE_LA_VISTA_PREVIA = [COOKIE_DE_VISTA_PREVIA, COOKIE_DEL_MODO_BORRADOR];

/** La página que el panel enmarca al costado del editor (tarea 9b). Solo esa dirección: la ruta de contenido que llama no es una página. */
const RUTA_DE_LA_VISTA_AL_COSTADO = "/vista-previa/en-vivo";

/** La página que el sitio de Axs enmarca dentro de `/alta/<clave>` (proyecto 6, tarea 15): el borrador de un alta sin pagar. Solo esa dirección. */
const RUTA_DE_LA_VISTA_DEL_ALTA = "/vista-previa/alta";

/** Si el pedido es de la vista previa: una ruta de `/vista-previa` o cualquier página pedida con una vista previa abierta (la portada con el borrador). */
function esDeLaVistaPrevia(pedido: NextRequest): boolean {
  const ruta = pedido.nextUrl.pathname;
  return ruta === "/vista-previa" || ruta.startsWith("/vista-previa/") || COOKIES_DE_LA_VISTA_PREVIA.some((nombre) => pedido.cookies.has(nombre));
}

/**
 * Lo que la vista previa pide de la respuesta (tarea 9, foco 2): que no la enmarque nadie (`frame-ancestors`, y `X-Frame-Options`
 * para los navegadores viejos), que no se guarde en ninguna caché y que el pedido que sigue no cuente de dónde viene (la dirección
 * de `/vista-previa` lleva el token). Se decide acá, y no en `next.config.ts`, porque `headers()` de la configuración se calcula al
 * construir. La vista al costado del editor (tarea 9b) es la excepción: solo la enmarca el panel.
 */
const ENCABEZADOS_DE_LA_VISTA_PREVIA: Readonly<Record<string, string>> = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

/**
 * Quién puede enmarcar la vista al costado del editor: solo el panel (`URL_DEL_PANEL`), que se lee en cada pedido (no al construir).
 * Sin un panel que valga, nadie (como Sabrina, DP26): los mismos cuatro encabezados de la vista previa. Con panel, sin `X-Frame-Options`: `DENY` le ganaría a `frame-ancestors` en los navegadores
 * que lo respetan y el panel tampoco podría enmarcarla. Lo demás es igual: la dirección lleva el token de la persona, así que no se
 * guarda en ningún intermediario ni se cuenta de dónde viene el pedido que sigue.
 */
function encabezadosDeLaVistaAlCostado(): Readonly<Record<string, string>> {
  const panel = origenDelPanel();
  if (panel === undefined) return ENCABEZADOS_DE_LA_VISTA_PREVIA;
  return {
    "Content-Security-Policy": `frame-ancestors ${panel}`,
    "Cache-Control": ENCABEZADOS_DE_LA_VISTA_PREVIA["Cache-Control"]!,
    "Referrer-Policy": ENCABEZADOS_DE_LA_VISTA_PREVIA["Referrer-Policy"]!,
  };
}

/**
 * Quién puede enmarcar la vista del alta: solo el sitio de Axs (`URL_DEL_SITIO_DE_AXS`), que se lee en cada pedido (no al construir).
 * Sin una dirección que valga, nadie. Como la vista al costado del editor, sin `X-Frame-Options` cuando hay quien la enmarque. Además
 * no se indexa por la cabecera (la página lo dice también): el borrador de un alta sin pagar nunca es público.
 */
function encabezadosDeLaVistaDelAlta(): Readonly<Record<string, string>> {
  const axs = origenDelSitioDeAxs();
  if (axs === undefined) return { ...ENCABEZADOS_DE_LA_VISTA_PREVIA, "X-Robots-Tag": "noindex, nofollow" };
  return {
    "Content-Security-Policy": `frame-ancestors ${axs}`,
    "Cache-Control": ENCABEZADOS_DE_LA_VISTA_PREVIA["Cache-Control"]!,
    "Referrer-Policy": ENCABEZADOS_DE_LA_VISTA_PREVIA["Referrer-Policy"]!,
    "X-Robots-Tag": "noindex, nofollow",
  };
}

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
    if (esDeLaVistaPrevia(pedido)) {
      const encabezados =
        ruta === RUTA_DE_LA_VISTA_AL_COSTADO ? encabezadosDeLaVistaAlCostado() : ruta === RUTA_DE_LA_VISTA_DEL_ALTA ? encabezadosDeLaVistaDelAlta() : ENCABEZADOS_DE_LA_VISTA_PREVIA;
      for (const [nombre, valor] of Object.entries(encabezados)) respuesta.headers.set(nombre, valor);
    }
    return respuesta;
  }

  if (CON_MUESTRARIO && ruta === RUTA_DEL_MUESTRARIO) return NextResponse.next();
  return reescribirA(pedido, RUTA_SIN_SITIO, false);
}

/**
 * Pasa todo menos lo que Next sirve por su cuenta (`/_next/`) y los archivos de `public/` (las fotos del muestrario y las de
 * los productos de muestra, de perfumes y de comercios, y las de Rocío, de marca personal): el proxy corre antes que `public/`, así que se los deja afuera por su ruta. Una exclusión por
 * extensión dejaría `/robots.txt` y `/sitemap.xml` sin reescribir al slug, en 404 (D49).
 */
export const config = { matcher: "/((?!_next/|muestrario/foto-|muestrario/perfumes/|muestrario/comercios/|muestrario/marca-personal/).*)" };
