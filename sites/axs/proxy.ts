import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { origenDelPanel } from "@axs/secciones/panel";
import { VARIABLE_DE_LA_BASE_DE_LOS_SITIOS, politicaDeContenidoDelAlta } from "@/lib/alta/politica";
import { CAMINO_DE_LA_VISTA_PREVIA } from "@/lib/cookiesDeLaVistaPrevia";

/**
 * El proxy del sitio de Axs: `/alta` y `/vista-previa`, y lo que cuelga de cada una (D46, D56). Un solo `proxy` decide por la ruta; las
 * páginas de la vidriera no pasan por él (son estáticas y se guardan en una caché). Se decide acá, en cada pedido, y no en `next.config.ts`,
 * porque `headers()` se calcula al construir y el dominio de los sitios y el del panel son del despliegue.
 *
 * - **`/alta/**`, como la dejó el 6:** la política de contenido del alta (`lib/alta/politica.ts`): nadie enmarca el pago y el único marco
 *   que dibuja es el de la vista previa, de un subdominio de los sitios.
 * - **`/vista-previa/en-vivo`** (copiado de `sites/perfumerias/decants/proxy.ts`, D23, D57): la enmarca solo el panel (`URL_DEL_PANEL`, por
 *   `origenDelPanel`); sin panel que valga no la enmarca nadie. La dirección lleva el token de la persona: no se guarda en ningún
 *   intermediario ni se cuenta de dónde viene el pedido que sigue (las imágenes del CMS).
 * - **Toda otra ruta de la vista previa** (la entrada, la pestaña, la de cerrar, la que explica que venció y la del contenido en vivo): no la
 *   enmarca nadie, no se guarda y no cuenta de dónde viene.
 */

/** La página que el panel enmarca al costado del editor: solo esa dirección. */
const RUTA_DE_LA_VISTA_AL_COSTADO = `${CAMINO_DE_LA_VISTA_PREVIA}/en-vivo`;

/** Lo que pide toda otra respuesta de la vista previa (D71 de marca personal, como decants y la aplicación genérica). */
const ENCABEZADOS_DE_LA_VISTA_PREVIA: Readonly<Record<string, string>> = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

function esDeLaVistaPrevia(ruta: string): boolean {
  return ruta === CAMINO_DE_LA_VISTA_PREVIA || ruta.startsWith(`${CAMINO_DE_LA_VISTA_PREVIA}/`);
}

export function proxy(pedido: NextRequest): NextResponse {
  const ruta = pedido.nextUrl.pathname;
  const respuesta = NextResponse.next();
  if (ruta === RUTA_DE_LA_VISTA_AL_COSTADO) {
    respuesta.headers.set("Content-Security-Policy", `frame-ancestors ${origenDelPanel() ?? "'none'"}`);
    respuesta.headers.set("Cache-Control", "private, no-store");
    respuesta.headers.set("Referrer-Policy", "no-referrer");
  } else if (esDeLaVistaPrevia(ruta)) {
    for (const [nombre, valor] of Object.entries(ENCABEZADOS_DE_LA_VISTA_PREVIA)) respuesta.headers.set(nombre, valor);
  } else {
    // `/alta` y lo que cuelga de ella, sin cambios (D56): todo lo que no es de la vista previa lleva la política del alta.
    respuesta.headers.set("Content-Security-Policy", politicaDeContenidoDelAlta(process.env[VARIABLE_DE_LA_BASE_DE_LOS_SITIOS]));
  }
  return respuesta;
}

export const config = { matcher: ["/alta/:path*", "/vista-previa/:path*"] };
