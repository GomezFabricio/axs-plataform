import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { origenDelPanel } from "@axs/secciones/panel";

// Copiado de `sites/influencers/sabrina/proxy.ts` (D36), con `origenDelPanel` del paquete.

/**
 * Quién puede enmarcar la vista al costado del editor (DP26): solo el panel (`URL_DEL_PANEL`). Se decide acá, y no en
 * `next.config.ts`, porque `headers()` de la configuración se calcula al construir y la variable se lee al arrancar. Sin panel que
 * valga no la enmarca nadie. La dirección lleva el token de la persona: no se guarda en ningún intermediario ni se cuenta de dónde
 * viene el pedido que sigue (las imágenes del CMS).
 */
export function proxy(_pedido: NextRequest): NextResponse {
  const respuesta = NextResponse.next();
  const panel = origenDelPanel();
  respuesta.headers.set("Content-Security-Policy", `frame-ancestors ${panel ?? "'none'"}`);
  respuesta.headers.set("Cache-Control", "private, no-store");
  respuesta.headers.set("Referrer-Policy", "no-referrer");
  return respuesta;
}

/** Solo la página enmarcada: el resto del sitio (y la ruta de contenido, que no es una página) no pasa por acá. */
export const config = { matcher: "/vista-previa/en-vivo" };
