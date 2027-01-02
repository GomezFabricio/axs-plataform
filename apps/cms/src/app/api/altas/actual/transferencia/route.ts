import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PedidoDeTransferenciaSchema } from "@axs/cms-client";
import type { TransferenciaInformada } from "@axs/cms-client";
import { MENSAJE_DEL_PEDIDO_NO_VALIDO } from "@/altas/textos";
import { direccionParaElAlta } from "@/altas/servicios/limites";
import { informarTransferenciaDelAlta } from "@/altas/servicios/pagar";
import { claveDeLaPeticion } from "@/altas/servicios/vistaPrevia";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import { conCabeceras } from "@/lib/cors";
import {
  SIN_CACHE,
  corsDelAlta,
  entornoDeLaDireccion,
  leerCuerpoJson,
  mensajeDeUnPedidoQueNoValida,
  respuestaDeUnRechazoDelPago,
  respuestaDelEnlaceQueNoVale,
  respuestaDePreflight,
  respuestaSiPasoElLimite,
  responderJson,
} from "../../comun";

/**
 * POST /api/altas/actual/transferencia (y su OPTIONS)
 *
 * «Ya transferí» de quien tiene la clave de su enlace (diseño del alta con vista previa, secciones 9 y 15; D49, D54, D64, D77). Cuerpo
 * `{ datos }`, estricto: de 1 a 300 caracteres de lo que la persona escribe, y nada más (el cobro lo ubica el CMS). Con el candado del alta
 * comprueba el alta y lee el cobro de su transferencia; después, sin candado, informa la transferencia al 5 y entrega los sucesos, así
 * Axs recibe su correo `transferenciaInformada`. Informar otra vez el mismo texto responde lo mismo y no cambia nada; otro texto, `Ya nos
 * avisaste de esta transferencia.`. Los accesos llegan cuando Axs confirma, no ahora. Público y sin sesión: nunca mira `req.user`. La
 * clave viaja solo en `X-Clave-Del-Alta`.
 */

const NOMBRE = "POST /api/altas/actual/transferencia";

export function OPTIONS(req: NextRequest): NextResponse {
  return respuestaDePreflight(req, ["POST"]);
}

export async function POST(req: NextRequest): Promise<Response> {
  const cors = corsDelAlta(req, ["POST"]);
  try {
    const payload = await getPayload({ config: configPromise });
    const deps = dependenciasDeCobros(payload);
    const ahora = deps.reloj.ahora();

    const demasiadas = respuestaSiPasoElLimite("transferencia", direccionParaElAlta(req.headers, entornoDeLaDireccion()), ahora.getTime(), cors);
    if (demasiadas !== null) return demasiadas;

    const cuerpo = await leerCuerpoJson(req);
    if (cuerpo.estado === "grande") return responderJson({ error: "El pedido es demasiado grande" }, 413, cors);
    if (cuerpo.estado === "invalido") return responderJson({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO }, 400, cors);
    const pedido = PedidoDeTransferenciaSchema.safeParse(cuerpo.datos);
    if (!pedido.success) return responderJson({ error: mensajeDeUnPedidoQueNoValida(pedido.error) }, 400, cors);

    const clave = claveDeLaPeticion(req);
    if (clave === null) return respuestaDelEnlaceQueNoVale(cors);

    const resultado = await informarTransferenciaDelAlta(payload, clave, pedido.data.datos, deps);
    switch (resultado.estado) {
      case "informada": {
        const informada: TransferenciaInformada = { ok: true };
        return responderJson(informada, 200, cors);
      }
      case "noVale":
        return respuestaDelEnlaceQueNoVale(cors);
      case "demasiadas":
        return conCabeceras(respuestaDeDemasiadasSolicitudes(resultado.reiniciaEn, ahora.getTime()), cors);
      case "rechazado":
        return respuestaDeUnRechazoDelPago(resultado, cors);
    }
  } catch (error: unknown) {
    // Nunca el mensaje, la clave ni lo que escribió la persona: solo el nombre del error.
    console.error(`[${NOMBRE}] no se pudo avisar de la transferencia:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo avisar de la transferencia" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
