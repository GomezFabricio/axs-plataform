import { createLocalReq, getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { estadoDelAlta } from "@/altas/servicios/estado";
import { direccionParaElAlta } from "@/altas/servicios/limites";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { SIN_CACHE, corsDelAlta, entornoDeLaDireccion, respuestaDePreflight, respuestaSiPasoElLimite, responderJson } from "../../comun";

/**
 * GET /api/altas/estado/<referencia> (y su OPTIONS)
 *
 * El estado de la vuelta del pago (diseño del alta con vista previa, secciones 9 y 15; D59): la pantalla `/alta/listo/<referencia>` lo
 * pregunta cada 3 segundos durante dos minutos y después cada 15. Público y sin sesión: nunca mira `req.user` ni una cookie. **Responde
 * solo `{ estado, correoOculto }`** (Foco 6): ni el cliente, ni el sitio, ni el monto, ni la clave. La referencia es pública, así que una
 * que no existe, que no es de un alta genérica o que ya venció responde lo mismo, un 200 con `vencido`: nadie aprende qué referencias
 * existen. 60 por minuto por dirección de confianza.
 */

const NOMBRE = "GET /api/altas/estado";

export function OPTIONS(req: NextRequest): NextResponse {
  return respuestaDePreflight(req, ["GET"]);
}

export async function GET(req: NextRequest, contexto: { params: Promise<{ referencia: string }> }): Promise<Response> {
  const cors = corsDelAlta(req, ["GET"]);
  try {
    const payload = await getPayload({ config: configPromise });
    const ahora = dependenciasDeCobros(payload).reloj.ahora();

    const demasiadas = respuestaSiPasoElLimite("estado", direccionParaElAlta(req.headers, entornoDeLaDireccion()), ahora.getTime(), cors);
    if (demasiadas !== null) return demasiadas;

    const { referencia } = await contexto.params;
    const estado = await estadoDelAlta(await createLocalReq({}, payload), referencia, ahora);
    return responderJson(estado, 200, cors);
  } catch (error: unknown) {
    // Nunca el mensaje ni la referencia: solo el nombre del error.
    console.error(`[${NOMBRE}] no se pudo leer el estado:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo consultar el estado" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
