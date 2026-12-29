import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PedidoDePagoSchema } from "@axs/cms-client";
import { MENSAJE_DEL_PEDIDO_NO_VALIDO } from "@/altas/textos";
import { direccionParaElAlta } from "@/altas/servicios/limites";
import { pagarAlta } from "@/altas/servicios/pagar";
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
 * POST /api/altas/actual/pagar (y su OPTIONS)
 *
 * «Pagar» de quien tiene la clave de su enlace (diseño del alta con vista previa, secciones 9 y 15; D49, D52, D54, D59, D64). Cuerpo
 * `{ periodicidad, medio, codigoDeCupon?, correo, aceptaLasCondiciones: true, versionDeLasCondiciones }`, estricto: **ningún monto, cliente,
 * sitio ni molde** entra por el navegador; el monto sale de la lista de precios y el cupón, y el cliente, del alta. Público y sin sesión:
 * nunca mira `req.user` ni una cookie. La clave viaja solo en `X-Clave-Del-Alta`. Responde `{ medio: "automatico", urlDePago }` o
 * `{ medio: "transferencia", datosDeTransferencia, monto, venceEl }`.
 *
 * Límites: el de la dirección (antes de todo) y 5 por hora por clave, que cuenta solo las claves que existen. Una clave que no existe, de
 * otra forma o de un alta vencida, descartada o a medio vencer responde siempre el mismo 404; una ya pagada, su mensaje. Los pasos del
 * pago, en tres fases con el candado del alta solo en la primera y la última (D64), están en `pagarAlta`.
 */

const NOMBRE = "POST /api/altas/actual/pagar";

export function OPTIONS(req: NextRequest): NextResponse {
  return respuestaDePreflight(req, ["POST"]);
}

export async function POST(req: NextRequest): Promise<Response> {
  const cors = corsDelAlta(req, ["POST"]);
  try {
    const payload = await getPayload({ config: configPromise });
    const deps = dependenciasDeCobros(payload);
    const ahora = deps.reloj.ahora();

    const demasiadas = respuestaSiPasoElLimite("pagar", direccionParaElAlta(req.headers, entornoDeLaDireccion()), ahora.getTime(), cors);
    if (demasiadas !== null) return demasiadas;

    const cuerpo = await leerCuerpoJson(req);
    if (cuerpo.estado === "grande") return responderJson({ error: "El pedido es demasiado grande" }, 413, cors);
    if (cuerpo.estado === "invalido") return responderJson({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO }, 400, cors);
    const pedido = PedidoDePagoSchema.safeParse(cuerpo.datos);
    if (!pedido.success) return responderJson({ error: mensajeDeUnPedidoQueNoValida(pedido.error) }, 400, cors);

    const clave = claveDeLaPeticion(req);
    if (clave === null) return respuestaDelEnlaceQueNoVale(cors);

    const resultado = await pagarAlta(payload, clave, pedido.data, deps);
    switch (resultado.estado) {
      case "iniciado":
        return responderJson(resultado.pago, 200, cors);
      case "noVale":
        return respuestaDelEnlaceQueNoVale(cors);
      case "demasiadas":
        return conCabeceras(respuestaDeDemasiadasSolicitudes(resultado.reiniciaEn, ahora.getTime()), cors);
      case "rechazado":
        return respuestaDeUnRechazoDelPago(resultado, cors);
    }
  } catch (error: unknown) {
    // Nunca el mensaje, la clave ni el correo: solo el nombre del error.
    console.error(`[${NOMBRE}] no se pudo iniciar el pago:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo iniciar el pago" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
