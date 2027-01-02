import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { VARIABLE_DE_LA_BASE_DE_LOS_SITIOS, politicaDeContenidoDelAlta } from "@/lib/alta/politica";

/**
 * El proxy del sitio de Axs: solo `/alta` y lo que cuelga de ella. Le pone a cada respuesta la política de contenido del alta
 * (`lib/alta/politica.ts`): nadie enmarca el pago y el único marco que dibuja es el de la vista previa, de un subdominio de los sitios.
 * Se decide acá, en cada pedido, y no en `next.config.ts`, porque `headers()` se calcula al construir y el dominio es del despliegue.
 */
export function proxy(_pedido: NextRequest): NextResponse {
  const respuesta = NextResponse.next();
  respuesta.headers.set("Content-Security-Policy", politicaDeContenidoDelAlta(process.env[VARIABLE_DE_LA_BASE_DE_LOS_SITIOS]));
  return respuesta;
}

export const config = { matcher: "/alta/:path*" };
