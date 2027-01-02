import { createLocalReq, getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { MENSAJE_DE_PRECIOS_NO_DISPONIBLES } from "@/cobros/textos";
import { direccionDeConfianza } from "@/cobros/servicios/direccion";
import { SinListaVigente } from "@/cobros/servicios/listaVigente";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import { preciosPublicos } from "@/cobros/servicios/preciosPublicos";
import { consultarRateLimit } from "@/lib/rateLimit";

/**
 * GET /api/cobros/precios
 *
 * Los precios públicos (diseño de suscripciones y cobros, sección 19): la lista vigente y la fecha de la próxima, en la forma de
 * `PreciosPublicosSchema` (`@axs/cms-client`). Es lo que lee el sitio de Axs: no escribe ningún precio ni nombre de plan.
 *
 * Público y sin sesión. Límite de 60 por minuto por dirección de confianza (DP11, D54), con el prefijo de esta ruta: el limitador es
 * uno para todas y ninguna llena el contador de otra. `Cache-Control: public, max-age=300`. Sin lista de precios vigente, 503 con el mensaje de los textos y sin caché.
 */

const PREFIJO_DEL_LIMITE = "cobros:precios:";

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config: configPromise });
    const { reloj } = dependenciasDeCobros(payload);
    const ahora = reloj.ahora();

    const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
    const limite = consultarRateLimit(`${PREFIJO_DEL_LIMITE}${direccion}`, ahora.getTime(), { tope: 60, ventanaMs: 60_000 });
    if (!limite.permitido) return respuestaDeDemasiadasSolicitudes(limite.reiniciaEn, ahora.getTime());

    const precios = await preciosPublicos(await createLocalReq({}, payload), ahora);
    return NextResponse.json(precios, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch (error: unknown) {
    if (error instanceof SinListaVigente) {
      console.error("[GET /api/cobros/precios] no se pudieron leer los precios:", error.name);
      return NextResponse.json({ error: MENSAJE_DE_PRECIOS_NO_DISPONIBLES }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    // Nunca el mensaje: solo el nombre del error.
    console.error("[GET /api/cobros/precios] no se pudieron leer los precios:", error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudieron obtener los precios" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
