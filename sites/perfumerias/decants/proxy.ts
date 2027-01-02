import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { origenDelPanel } from "@axs/secciones/panel";
import { COOKIE_DE_VISTA_PREVIA, COOKIE_DEL_MODO_BORRADOR } from "@/lib/cookiesDeLaVistaPrevia";

// Copiado de `sites/perfumerias/casa-benitez/proxy.ts` (D18, D36), con `origenDelPanel` del paquete.

/**
 * Quién puede enmarcar la vista al costado del editor (DP26): solo el panel (`URL_DEL_PANEL`). Se decide acá, y no en
 * `next.config.ts`, porque `headers()` de la configuración se calcula al construir y la variable se lee al arrancar. Sin panel que
 * valga no la enmarca nadie. La dirección lleva el token de la persona: no se guarda en ningún intermediario ni se cuenta de dónde
 * viene el pedido que sigue (las imágenes del CMS).
 */
/** Las cookies de una vista previa abierta: la del token y la del modo borrador de Next (la portada con el borrador). */
const COOKIES_DE_LA_VISTA_PREVIA = [COOKIE_DE_VISTA_PREVIA, COOKIE_DEL_MODO_BORRADOR];

/** La página que el panel enmarca al costado del editor: solo esa dirección. */
const RUTA_DE_LA_VISTA_AL_COSTADO = "/vista-previa/en-vivo";

/**
 * Lo que pide toda otra respuesta de la vista previa (D71 de marca personal, como la aplicación genérica): que no la enmarque nadie
 * (`frame-ancestors`, y `X-Frame-Options` para los navegadores viejos), que no se guarde y que no cuente de dónde viene.
 */
const ENCABEZADOS_DE_LA_VISTA_PREVIA: Readonly<Record<string, string>> = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

/** Si el pedido es de la vista previa: una ruta de `/vista-previa` o cualquier página pedida con una vista previa abierta. */
function esDeLaVistaPrevia(pedido: NextRequest): boolean {
  const ruta = pedido.nextUrl.pathname;
  return ruta === "/vista-previa" || ruta.startsWith("/vista-previa/") || COOKIES_DE_LA_VISTA_PREVIA.some((nombre) => pedido.cookies.has(nombre));
}

export function proxy(pedido: NextRequest): NextResponse {
  const respuesta = NextResponse.next();
  if (pedido.nextUrl.pathname === RUTA_DE_LA_VISTA_AL_COSTADO) {
    const panel = origenDelPanel();
    respuesta.headers.set("Content-Security-Policy", `frame-ancestors ${panel ?? "'none'"}`);
    respuesta.headers.set("Cache-Control", "private, no-store");
    respuesta.headers.set("Referrer-Policy", "no-referrer");
  } else if (esDeLaVistaPrevia(pedido)) {
    for (const [nombre, valor] of Object.entries(ENCABEZADOS_DE_LA_VISTA_PREVIA)) respuesta.headers.set(nombre, valor);
  }
  return respuesta;
}

/**
 * Toda página menos lo que Next sirve por su cuenta: la portada con el borrador también lleva los encabezados de la vista previa
 * (S9 de la revisión final; antes solo pasaba `/vista-previa/en-vivo`). La portada pública sale sin ninguno.
 */
export const config = { matcher: "/((?!_next/).*)" };
