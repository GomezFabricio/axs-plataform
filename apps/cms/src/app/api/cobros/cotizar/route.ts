import { createLocalReq, getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PedidoDeCotizacionSchema, leerCuerpoConTope } from "@axs/cms-client";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { direccionDeConfianza } from "@/cobros/servicios/direccion";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import { cotizarParaElPublico } from "@/cobros/servicios/preciosPublicos";
import { consultarRateLimit, sumarAlRateLimit } from "@/lib/rateLimit";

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
 * - 200 cupones fallidos por hora en total, para todos: probar códigos tiene que ser caro. Antes de mirar un código se pregunta (sin
 *   contar) si ya se pasó; cada código que no vale suma una. Cotizar sin código no entra en este límite.
 *
 * Un cupón que no existe, vencido, agotado, apagado, de otro plan, o que la lista deja sin precio, responde 200 con
 * `{ ok: false, mensaje }`, siempre el mismo mensaje y nunca un 500.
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

    const traeCupon = (pedido.data.codigoDeCupon ?? "").trim() !== "";
    if (traeCupon) {
      const fallidos = consultarRateLimit(CLAVE_DE_CUPONES_FALLIDOS, ahora.getTime(), { ...LIMITE_DE_CUPONES_FALLIDOS, contar: false });
      if (!fallidos.permitido) return respuestaDeDemasiadasSolicitudes(fallidos.reiniciaEn, ahora.getTime());
    }

    const respuesta = await cotizarParaElPublico(await createLocalReq({}, payload), pedido.data, ahora);
    // Lo único que no es ok es un cupón que no vale: es lo que se cuenta.
    if (!respuesta.ok) sumarAlRateLimit(CLAVE_DE_CUPONES_FALLIDOS, ahora.getTime(), LIMITE_DE_CUPONES_FALLIDOS);
    return NextResponse.json(respuesta, { headers: SIN_CACHE });
  } catch (error: unknown) {
    // Nunca el mensaje: solo el nombre del error.
    console.error("[POST /api/cobros/cotizar] no se pudo cotizar:", error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo cotizar" }, { status: 500, headers: SIN_CACHE });
  }
}
