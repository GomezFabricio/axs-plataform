import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { direccionDeConfianza } from "@/cobros/servicios/direccion";
import { estadoDelPago } from "@/cobros/servicios/estadoDelPago";
import { consultarRateLimit } from "@/lib/rateLimit";

/**
 * GET /api/cobros/estado/<referencia>
 *
 * El estado de un pago (diseño de suscripciones y cobros, sección 19): lo consulta la pantalla de vuelta del checkout. Público y sin
 * sesión. Responde solo `{ estado }` (`esperandoPago`, `pagado`, `rechazado` o `vencido`), nunca un dato del cliente ni el monto: la
 * referencia es larga y al azar, pero quien la tenga no tiene por qué saber nada más.
 *
 * Límite de 60 por minuto por dirección de confianza (DP11, D54), con el prefijo de esta ruta. Una referencia que no existe y una
 * dirección que pasó el límite responden el mismo cuerpo (404 y 429): quien prueba referencias no aprende nada del cuerpo. Sin caché: el
 * estado cambia cuando el aviso entra.
 */

const PREFIJO_DEL_LIMITE = "cobros:estado:";
const LIMITE = { tope: 60, ventanaMs: 60_000 } as const;
const SIN_CACHE = { "Cache-Control": "no-store" };
const SIN_DATOS = { error: "No se puede consultar ese pago ahora." };

export async function GET(req: NextRequest, contexto: { params: Promise<{ referencia: string }> }): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config: configPromise });
    const ahora = dependenciasDeCobros(payload).reloj.ahora();

    const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
    const limite = consultarRateLimit(`${PREFIJO_DEL_LIMITE}${direccion}`, ahora.getTime(), LIMITE);
    if (!limite.permitido) {
      const segundos = Math.max(1, Math.ceil((limite.reiniciaEn - ahora.getTime()) / 1000));
      return NextResponse.json(SIN_DATOS, { status: 429, headers: { ...SIN_CACHE, "Retry-After": String(segundos) } });
    }

    const { referencia } = await contexto.params;
    const estado = await estadoDelPago(payload, referencia, ahora);
    if (estado === null) return NextResponse.json(SIN_DATOS, { status: 404, headers: SIN_CACHE });
    return NextResponse.json({ estado }, { headers: SIN_CACHE });
  } catch (error: unknown) {
    // Nunca el mensaje ni la referencia: solo el nombre del error.
    console.error("[GET /api/cobros/estado] no se pudo leer el estado:", error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo consultar el pago" }, { status: 500, headers: SIN_CACHE });
  }
}
