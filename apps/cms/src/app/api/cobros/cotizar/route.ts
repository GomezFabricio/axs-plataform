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
import { conElTopeDeCuponesFallidos } from "@/cobros/servicios/cuponesFallidos";
import { cabecerasDeCors, conCabeceras } from "@/lib/cors";
import { consultarRateLimit } from "@/lib/rateLimit";

/**
 * POST /api/cobros/cotizar (y su OPTIONS)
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
 * - 200 cupones fallidos por hora en total, para todos (`cuponesFallidos.ts`, compartido con la pantalla de pago del alta): probar
 *   códigos tiene que ser caro. Todo pedido con código reserva su lugar al llegar (sin esperar a la base, así una ráfaga en paralelo no
 *   pasa el tope) y lo devuelve si el cupón vale. Cotizar sin código no entra en este límite.
 *
 * Un cupón que no existe, vencido, agotado, apagado, de otro plan, o que la lista deja sin precio, responde 200 con
 * `{ ok: false, mensaje }`, siempre el mismo mensaje y nunca un 500. Sin lista de precios vigente, 503 con el mensaje de los textos.
 *
 * **CORS (proyecto 6, tarea 16):** la pantalla de pago del alta, en el sitio de Axs, cotiza desde el navegador de la persona: así el
 * límite por dirección ve a esa persona y no al servidor de Axs. Solo el origen de `URL_DEL_SITIO_DE_AXS` recibe las cabeceras (nunca
 * `*` ni credenciales), en todas las respuestas, también en las de error y en el 429 (`Retry-After` legible). `OPTIONS` no cuenta para
 * ningún límite.
 */

const PREFIJO_DEL_LIMITE = "cobros:cotizar:";
const LIMITE_POR_DIRECCION = { tope: 20, ventanaMs: 60_000 } as const;

/** Un pedido legítimo pesa unos 80 bytes: lo que pase de esto no es una cotización. */
const BYTES_MAXIMOS_DEL_PEDIDO = 4 * 1024;

const SIN_CACHE = { "Cache-Control": "no-store" };
const PEDIDO_NO_VALIDO = { error: "Pedido no válido" };

/** Las cabeceras de CORS de esta ruta: `POST` y `Content-Type`, solo para el sitio de Axs (`lib/cors.ts`, D72). */
function corsDeCotizar(req: NextRequest, preflight = false): Record<string, string> {
  return cabecerasDeCors(req, { metodos: ["POST"], cabeceras: ["Content-Type"], preflight, expone: ["Retry-After"] });
}

export function OPTIONS(req: NextRequest): NextResponse {
  return new NextResponse(null, { status: 204, headers: { ...SIN_CACHE, ...corsDeCotizar(req, true) } });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const cors = corsDeCotizar(req);
  try {
    const payload = await getPayload({ config: configPromise });
    const { reloj } = dependenciasDeCobros(payload);
    const ahora = reloj.ahora();

    const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
    const limite = consultarRateLimit(`${PREFIJO_DEL_LIMITE}${direccion}`, ahora.getTime(), LIMITE_POR_DIRECCION);
    if (!limite.permitido) return conCabeceras(respuestaDeDemasiadasSolicitudes(limite.reiniciaEn, ahora.getTime()), cors);

    const cuerpo = await leerCuerpoConTope(req, BYTES_MAXIMOS_DEL_PEDIDO);
    if (cuerpo.estado === "grande") return NextResponse.json({ error: "El pedido es demasiado grande" }, { status: 413, headers: { ...SIN_CACHE, ...cors } });
    let json: unknown;
    try {
      json = JSON.parse(cuerpo.texto);
    } catch {
      return NextResponse.json(PEDIDO_NO_VALIDO, { status: 400, headers: { ...SIN_CACHE, ...cors } });
    }
    const pedido = PedidoDeCotizacionSchema.safeParse(json);
    if (!pedido.success) return NextResponse.json(PEDIDO_NO_VALIDO, { status: 400, headers: { ...SIN_CACHE, ...cors } });

    // El lugar de los fallidos se reserva antes de todo `await` (ver `conElTopeDeCuponesFallidos`, que comparte la cuenta con el alta).
    const traeCupon = (pedido.data.codigoDeCupon ?? "").trim() !== "";
    const hecho = await conElTopeDeCuponesFallidos(ahora, traeCupon, async () => {
      const respuesta = await cotizarParaElPublico(await createLocalReq({}, payload), pedido.data, ahora);
      // Lo único que no es ok es un cupón que no vale: es lo que se cuenta.
      return { resultado: respuesta, fallido: !respuesta.ok };
    });
    if (!hecho.ok) return conCabeceras(respuestaDeDemasiadasSolicitudes(hecho.reiniciaEn, ahora.getTime()), cors);
    return NextResponse.json(hecho.resultado, { headers: { ...SIN_CACHE, ...cors } });
  } catch (error: unknown) {
    if (error instanceof SinListaVigente) {
      console.error("[POST /api/cobros/cotizar] no se pudo cotizar:", error.name);
      return NextResponse.json({ error: MENSAJE_DE_PRECIOS_NO_DISPONIBLES }, { status: 503, headers: { ...SIN_CACHE, ...cors } });
    }
    // Nunca el mensaje: solo el nombre del error.
    console.error("[POST /api/cobros/cotizar] no se pudo cotizar:", error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo cotizar" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
