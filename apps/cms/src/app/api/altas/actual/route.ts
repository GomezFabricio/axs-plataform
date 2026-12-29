import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CABECERA_DE_LA_SOLUCION_DEL_ALTA, CABECERA_DEL_DESAFIO_DEL_ALTA } from "@axs/cms-client";
import type { PruebaDeTrabajo } from "@axs/cms-client";
import { LARGO_MAXIMO_DEL_DESAFIO } from "@/altas/dominio/desafio";
import { claveDeLaPeticion, conElAlta, resumenDelAlta } from "@/altas/servicios/vistaPrevia";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import { conCabeceras } from "@/lib/cors";
import { SIN_CACHE, corsDelAlta, respuestaDelEnlaceQueNoVale, respuestaDePreflight, responderJson } from "../comun";

/**
 * GET /api/altas/actual (y su OPTIONS)
 *
 * El resumen del alta de quien tiene la clave de su enlace (diseño del alta con vista previa, secciones 8, 9 y 15; D54, D60): quién es,
 * en qué paleta está su sitio, hasta cuándo vale y la dirección de la vista con su token. Público y sin sesión: **nunca mira `req.user`**
 * ni una cookie. La clave viaja solo en la cabecera `X-Clave-Del-Alta`, nunca en la dirección: una en `?clave=` no abre nada. Una que no
 * existe, de otra forma, o de un alta vencida, pagada, descartada o que se está venciendo responde siempre el mismo 404.
 *
 * Con las cabeceras `X-Desafio-Del-Alta` y `X-Solucion-Del-Alta` (una prueba de trabajo resuelta), pasados 10 minutos desde que se
 * creó, el alta cuenta como reabierta y pasa a `diasDeLaVistaPrevia` (D46, D60). Corre dentro del candado del alta y vuelve a mirar la
 * vigencia adentro (D49). 30 por minuto por clave.
 */

const NOMBRE = "GET /api/altas/actual";
const LARGO_MAXIMO_DE_LA_SOLUCION = 20;

/** Además de la clave, el preflight de este resumen permite las dos cabeceras de la prueba de trabajo (D60). */
const CABECERAS_DE_LA_PRUEBA = [CABECERA_DEL_DESAFIO_DEL_ALTA, CABECERA_DE_LA_SOLUCION_DEL_ALTA] as const;

export function OPTIONS(req: NextRequest): NextResponse {
  return respuestaDePreflight(req, ["GET"], CABECERAS_DE_LA_PRUEBA);
}

/** La prueba de trabajo del pedido, o `undefined` si falta una de las dos cabeceras o no tiene el largo de una: nunca es un error. */
function pruebaDeLaPeticion(req: NextRequest): PruebaDeTrabajo | undefined {
  const desafio = req.headers.get(CABECERA_DEL_DESAFIO_DEL_ALTA);
  const solucion = req.headers.get(CABECERA_DE_LA_SOLUCION_DEL_ALTA);
  if (desafio === null || solucion === null) return undefined;
  if (desafio.length === 0 || desafio.length > LARGO_MAXIMO_DEL_DESAFIO || solucion.length === 0 || solucion.length > LARGO_MAXIMO_DE_LA_SOLUCION) return undefined;
  return { desafio, solucion };
}

export async function GET(req: NextRequest): Promise<Response> {
  const cors = corsDelAlta(req, ["GET"]);
  try {
    const clave = claveDeLaPeticion(req);
    if (clave === null) return respuestaDelEnlaceQueNoVale(cors);

    const payload = await getPayload({ config: configPromise });
    const ahora = dependenciasDeCobros(payload).reloj.ahora();
    const prueba = pruebaDeLaPeticion(req);

    const resultado = await conElAlta(payload, clave, ahora, (peticion, alta) => resumenDelAlta(peticion, alta, ahora, prueba), "actual");
    if (resultado.estado === "noVale") return respuestaDelEnlaceQueNoVale(cors);
    if (resultado.estado === "demasiadas") return conCabeceras(respuestaDeDemasiadasSolicitudes(resultado.reiniciaEn, ahora.getTime()), cors);
    return responderJson(resultado.valor, 200, cors);
  } catch (error: unknown) {
    // Nunca el mensaje ni la clave: solo el nombre del error.
    console.error(`[${NOMBRE}] no se pudo leer el alta:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo leer la vista previa" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
