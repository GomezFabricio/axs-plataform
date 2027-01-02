import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PedidoDePaletaSchema } from "@axs/cms-client";
import type { PaletaCambiada } from "@axs/cms-client";
import { cambiarPaleta, claveDeLaPeticion, conElAlta } from "@/altas/servicios/vistaPrevia";
import { MENSAJE_DEL_PEDIDO_NO_VALIDO, MENSAJE_DE_LA_PALETA_DE_OTRO_MOLDE } from "@/altas/textos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import { conCabeceras } from "@/lib/cors";
import { SIN_CACHE, corsDelAlta, leerCuerpoJson, respuestaDelEnlaceQueNoVale, respuestaDePreflight, responderJson } from "../../comun";

/**
 * POST /api/altas/actual/paleta (y su OPTIONS)
 *
 * Cambia la paleta del borrador de quien tiene la clave de su enlace (diseño del alta con vista previa, secciones 5, 9 y 15; D6, D54, D60).
 * Cuerpo `{ paleta }`, estricto: ningún otro campo (un cliente, un sitio, un molde) pasa. La paleta tiene que ser de las del molde del
 * sitio: una de otro molde, o un valor que no es de ninguno, responde `Esa paleta no es de este molde.` y no cambia nada. Cambiarla
 * pasados 10 minutos desde la creación cuenta como volver a abrir la vista previa (D46, D60). Público y sin sesión: nunca mira `req.user`.
 * La clave viaja solo en la cabecera `X-Clave-Del-Alta`. Corre dentro del candado del alta, que vuelve a mirar la vigencia (D49). 10 por
 * minuto por clave. Después de cambiarla, la pantalla pide un resumen nuevo, con su token nuevo, antes de recargar la vista.
 */

const NOMBRE = "POST /api/altas/actual/paleta";

export function OPTIONS(req: NextRequest): NextResponse {
  return respuestaDePreflight(req, ["POST"]);
}

export async function POST(req: NextRequest): Promise<Response> {
  const cors = corsDelAlta(req, ["POST"]);
  try {
    const cuerpo = await leerCuerpoJson(req);
    if (cuerpo.estado === "grande") return responderJson({ error: "El pedido es demasiado grande" }, 413, cors);
    if (cuerpo.estado === "invalido") return responderJson({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO }, 400, cors);
    const pedido = PedidoDePaletaSchema.safeParse(cuerpo.datos);
    if (!pedido.success) return responderJson({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO }, 400, cors);

    const clave = claveDeLaPeticion(req);
    if (clave === null) return respuestaDelEnlaceQueNoVale(cors);

    const payload = await getPayload({ config: configPromise });
    const ahora = dependenciasDeCobros(payload).reloj.ahora();

    const resultado = await conElAlta(payload, clave, ahora, (peticion, alta) => cambiarPaleta(peticion, alta, pedido.data.paleta, ahora), "paleta");
    if (resultado.estado === "noVale") return respuestaDelEnlaceQueNoVale(cors);
    if (resultado.estado === "demasiadas") return conCabeceras(respuestaDeDemasiadasSolicitudes(resultado.reiniciaEn, ahora.getTime()), cors);
    if (!resultado.valor.ok) return responderJson({ error: MENSAJE_DE_LA_PALETA_DE_OTRO_MOLDE }, 400, cors);
    const cambiada: PaletaCambiada = { paleta: resultado.valor.paleta };
    return responderJson(cambiada, 200, cors);
  } catch (error: unknown) {
    // Nunca el mensaje ni la clave: solo el nombre del error.
    console.error(`[${NOMBRE}] no se pudo cambiar la paleta:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo cambiar la paleta" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
