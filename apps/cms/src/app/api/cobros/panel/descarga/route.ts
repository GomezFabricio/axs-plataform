import { createLocalReq, getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { MENSAJE_SIN_CLIENTE_PARA_DESCARGAR, contenidoParaDescargar } from "@/cobros/servicios/descarga";
import { direccionDeConfianza } from "@/cobros/servicios/direccion";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import { consultarRateLimit } from "@/lib/rateLimit";
import { clientaDelEspacio } from "@/panel/filtroDelEspacio";
import { esPermisoDenegado } from "@/permisos/errores";

/**
 * GET /api/cobros/panel/descarga
 *
 * «Descargar mi contenido» (diseño de suscripciones y cobros, sección 14; D13): el contenido del cliente del espacio en que está quien pide,
 * como un archivo JSON (`contenidoParaDescargar`, que pide `cobros.ver` y lee solo lo de ese cliente). Es un `GET` porque no cambia nada:
 * el panel lo ofrece como un enlace, que anda sin JavaScript, y otra página no puede leer la respuesta.
 *
 * Límite de 30 por minuto por dirección de confianza, con el prefijo `cobros:descarga:` (DP11, D54), antes de mirar la sesión. Sin sesión,
 * 401; en el espacio Axs, 400; sin el permiso o con un cliente que no alcanza, 403. Nada se guarda en caché.
 */

const PREFIJO_DEL_LIMITE = "cobros:descarga:";
const LIMITE = { tope: 30, ventanaMs: 60_000 } as const;
const SIN_CACHE = { "Cache-Control": "no-store" };
const NOMBRE_DEL_ARCHIVO = "contenido-del-sitio.json";

function responder(cuerpo: unknown, status: number): NextResponse {
  return NextResponse.json(cuerpo, { status, headers: SIN_CACHE });
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config: configPromise });
    const ahora = dependenciasDeCobros(payload).reloj.ahora().getTime();

    const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
    const limite = consultarRateLimit(`${PREFIJO_DEL_LIMITE}${direccion}`, ahora, LIMITE);
    if (!limite.permitido) return respuestaDeDemasiadasSolicitudes(limite.reiniciaEn, ahora);

    const { user } = await payload.auth({ headers: req.headers });
    if (!user) return responder({ error: "Iniciá sesión para seguir." }, 401);

    const peticion = await createLocalReq({ user }, payload);
    const clientaId = await clientaDelEspacio({ req: peticion });
    if (clientaId === undefined) return responder({ error: MENSAJE_SIN_CLIENTE_PARA_DESCARGAR }, 400);

    const contenido = await contenidoParaDescargar(peticion, clientaId);
    return new NextResponse(JSON.stringify(contenido, null, 2), {
      status: 200,
      headers: {
        ...SIN_CACHE,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${NOMBRE_DEL_ARCHIVO}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error: unknown) {
    // Por la marca y no por `instanceof`: un error que lanza un hook es de otra copia del módulo (D86).
    if (esPermisoDenegado(error)) return responder({ error: error.message }, 403);
    // Nunca el mensaje: solo el nombre del error.
    console.error("[GET /api/cobros/panel/descarga] no se pudo armar la descarga:", error instanceof Error ? error.name : "error desconocido");
    return responder({ error: "No se pudo armar la descarga" }, 500);
  }
}
