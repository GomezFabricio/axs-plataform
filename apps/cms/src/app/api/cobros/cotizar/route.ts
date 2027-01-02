import { createLocalReq, getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PedidoDeCotizacionSchema, leerCuerpoConTope } from "@axs/cms-client";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { MENSAJE_DE_PRECIOS_NO_DISPONIBLES } from "@/cobros/textos";
import { direccionDeConfianza } from "@/cobros/servicios/direccion";
import { SinListaVigente } from "@/cobros/servicios/listaVigente";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import { cotizarParaElPublico } from "@/cobros/servicios/preciosPublicos";
import { consultarRateLimit, restarAlRateLimit, sumarAlRateLimit } from "@/lib/rateLimit";

/**
 * POST /api/cobros/cotizar
 *
 * Cotiza un plan y una periodicidad, con un cupón si el pedido trae su código (diseño de suscripciones y cobros, sección 19). Lo llama
 * la pantalla de pago del alta (proyecto 6). Público y sin sesión.
 *
 * **Ningún monto entra por el pedido** (D1): se lee solo `plan`, `periodicidad` y `codigoDeCupon`, y todo lo demás se descarta; el
 * total sale de la lista vigente y del cupón, en el servidor.
 *
 * Dos límites (DP11, D54), cada uno con el prefijo de esta ruta:
 * - 20 por minuto por dirección de confianza (`direccionDeConfianza`, nunca el primer valor de `x-forwarded-for`, que lo manda quien
 *   pide), contando todo pedido.
 * - 200 cupones fallidos por hora en total, para todos: probar códigos tiene que ser caro. Todo pedido con código reserva su lugar al
 *   llegar (sin esperar a la base, así una ráfaga en paralelo no pasa el tope) y lo devuelve si el cupón vale. Cotizar sin código no
 *   entra en este límite.
 *
 * Un cupón que no existe, vencido, agotado, apagado, de otro plan, o que la lista deja sin precio, responde 200 con
 * `{ ok: false, mensaje }`, siempre el mismo mensaje y nunca un 500. Sin lista de precios vigente, 503 con el mensaje de los textos.
 */

const PREFIJO_DEL_LIMITE = "cobros:cotizar:";
/** La clave de los cupones fallidos: una sola para todas las direcciones. */
const CLAVE_DE_CUPONES_FALLIDOS = "cobros:cuponesFallidos";
const LIMITE_POR_DIRECCION = { tope: 20, ventanaMs: 60_000 } as const;
const LIMITE_DE_CUPONES_FALLIDOS = { tope: 200, ventanaMs: 3_600_000 } as const;

/** Un pedido legítimo pesa unos 80 bytes: lo que pase de esto no es una cotización. */
const BYTES_MAXIMOS_DEL_PEDIDO = 4 * 1024;

const SIN_CACHE = { "Cache-Control": "no-store" };
const PEDIDO_NO_VALIDO = { error: "Pedido no válido" };

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config: configPromise });
    const { reloj } = dependenciasDeCobros(payload);
    const ahora = reloj.ahora();

    const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
    const limite = consultarRateLimit(`${PREFIJO_DEL_LIMITE}${direccion}`, ahora.getTime(), LIMITE_POR_DIRECCION);
    if (!limite.permitido) return respuestaDeDemasiadasSolicitudes(limite.reiniciaEn, ahora.getTime());

    const cuerpo = await leerCuerpoConTope(req, BYTES_MAXIMOS_DEL_PEDIDO);
    if (cuerpo.estado === "grande") return NextResponse.json({ error: "El pedido es demasiado grande" }, { status: 413, headers: SIN_CACHE });
    let json: unknown;
    try {
      json = JSON.parse(cuerpo.texto);
    } catch {
      return NextResponse.json(PEDIDO_NO_VALIDO, { status: 400, headers: SIN_CACHE });
    }
    const pedido = PedidoDeCotizacionSchema.safeParse(json);
    if (!pedido.success) return NextResponse.json(PEDIDO_NO_VALIDO, { status: 400, headers: SIN_CACHE });

    // Con un código, el lugar de los fallidos se reserva acá, antes de cualquier `await`: preguntar primero y sumar después de esperar a
    // la base dejaba pasar a todos los pedidos en paralelo que llegaban con el contador en 199. Se devuelve cuando el cupón vale, cuando
    // el pedido falla por otra cosa y cuando el pedido se rechaza.
    const traeCupon = (pedido.data.codigoDeCupon ?? "").trim() !== "";
    if (traeCupon) {
      const lugar = sumarAlRateLimit(CLAVE_DE_CUPONES_FALLIDOS, ahora.getTime(), LIMITE_DE_CUPONES_FALLIDOS);
      if (!lugar.permitido) {
        restarAlRateLimit(CLAVE_DE_CUPONES_FALLIDOS, ahora.getTime());
        return respuestaDeDemasiadasSolicitudes(lugar.reiniciaEn, ahora.getTime());
      }
    }

    let cuentaComoFallido = false;
    try {
      const respuesta = await cotizarParaElPublico(await createLocalReq({}, payload), pedido.data, ahora);
      // Lo único que no es ok es un cupón que no vale: es lo que se cuenta.
      cuentaComoFallido = !respuesta.ok;
      return NextResponse.json(respuesta, { headers: SIN_CACHE });
    } finally {
      if (traeCupon && !cuentaComoFallido) restarAlRateLimit(CLAVE_DE_CUPONES_FALLIDOS, ahora.getTime());
    }
  } catch (error: unknown) {
    if (error instanceof SinListaVigente) {
      console.error("[POST /api/cobros/cotizar] no se pudo cotizar:", error.name);
      return NextResponse.json({ error: MENSAJE_DE_PRECIOS_NO_DISPONIBLES }, { status: 503, headers: SIN_CACHE });
    }
    // Nunca el mensaje: solo el nombre del error.
    console.error("[POST /api/cobros/cotizar] no se pudo cotizar:", error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo cotizar" }, { status: 500, headers: SIN_CACHE });
  }
}
