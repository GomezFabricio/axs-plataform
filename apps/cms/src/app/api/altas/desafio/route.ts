import { createLocalReq, getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { DesafioDelAlta } from "@axs/cms-client";
import { dificultadPara, emitirDesafio } from "@/altas/dominio/desafio";
import { capacidadDelAltaSola } from "@/altas/servicios/crearAlta";
import { direccionParaElAlta } from "@/altas/servicios/limites";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { SIN_CACHE, corsDelAlta, entornoDeLaDireccion, respuestaDePreflight, respuestaSiPasoElLimite, responderJson } from "../comun";

/**
 * GET /api/altas/desafio (y su OPTIONS)
 *
 * Un desafío anti-bots firmado y los bits en cero que tiene que tener el resumen de su solución (diseño del alta con vista previa,
 * sección 7, barreras 1 y 6). El navegador lo resuelve en un Web Worker mientras la persona contesta. Público y sin sesión; 20 por
 * minuto por dirección de confianza. La dificultad sube con la ocupación del tope de vistas previas (D46): 16 bits por debajo de la
 * mitad, 18 hasta el 80 %, 20 de ahí en adelante; va firmada dentro del desafío, así que nadie la baja. Nada se guarda: el desafío se
 * gasta cuando una alta o una consulta lo usa.
 */

const NOMBRE = "GET /api/altas/desafio";

export function OPTIONS(req: NextRequest): NextResponse {
  return respuestaDePreflight(req, ["GET"]);
}

export async function GET(req: NextRequest): Promise<Response> {
  const cors = corsDelAlta(req, ["GET"]);
  try {
    const payload = await getPayload({ config: configPromise });
    const { reloj } = dependenciasDeCobros(payload);
    const ahora = reloj.ahora();

    const demasiadas = respuestaSiPasoElLimite("desafio", direccionParaElAlta(req.headers, entornoDeLaDireccion()), ahora.getTime(), cors);
    if (demasiadas !== null) return demasiadas;

    const { ocupacion } = await capacidadDelAltaSola(await createLocalReq({}, payload), null, ahora);
    const dificultad = dificultadPara(ocupacion);
    const cuerpo: DesafioDelAlta = { desafio: emitirDesafio(payload.secret, dificultad, ahora), dificultad };
    return responderJson(cuerpo, 200, cors);
  } catch (error: unknown) {
    console.error(`[${NOMBRE}] no se pudo emitir el desafío:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo emitir el desafío" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
