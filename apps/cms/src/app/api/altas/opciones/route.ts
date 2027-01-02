import { createLocalReq, getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { OPCIONES_DE_COLOR, ORDEN_DE_LOS_RUBROS } from "@axs/cms-client";
import type { OpcionesDelAlta } from "@axs/cms-client";
import { capacidadDelAltaSola } from "@/altas/servicios/crearAlta";
import { direccionParaElAlta } from "@/altas/servicios/limites";
import { versionDeLasCondiciones } from "@/altas/textos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { NOMBRES_DE_LOS_RUBROS, datosDeTransferencia, parametrosDeAltas } from "@/globals/Parametros";
import { SIN_CACHE, corsDelAlta, entornoDeLaDireccion, respuestaDePreflight, respuestaSiPasoElLimite, responderJson } from "../comun";

/**
 * GET /api/altas/opciones (y su OPTIONS)
 *
 * Qué ofrece el formulario del alta (diseño del alta con vista previa, sección 15): los rubros que están abiertos, los nueve colores, si
 * hay transferencia y las condiciones (su versión y su texto: `/alta/condiciones` lo muestra, sin una ruta aparte). Público y sin sesión. 60 por minuto por dirección de confianza. `altaSolaAbierta`
 * es falso con el alta cerrada **y al llegar al tope de vistas previas**: ahí el formulario pasa a la consulta (D27). La respuesta no
 * depende de quien pregunta, así que el CMS deja guardarla un minuto.
 */

const NOMBRE = "GET /api/altas/opciones";

export function OPTIONS(req: NextRequest): NextResponse {
  return respuestaDePreflight(req, ["GET"]);
}

export async function GET(req: NextRequest): Promise<Response> {
  const cors = corsDelAlta(req, ["GET"]);
  try {
    const payload = await getPayload({ config: configPromise });
    const { reloj } = dependenciasDeCobros(payload);
    const ahora = reloj.ahora();

    const demasiadas = respuestaSiPasoElLimite("opciones", direccionParaElAlta(req.headers, entornoDeLaDireccion()), ahora.getTime(), cors);
    if (demasiadas !== null) return demasiadas;

    const peticion = await createLocalReq({}, payload);
    const parametros = await parametrosDeAltas(peticion);
    // Sin la dirección de nadie: lo que se dice acá vale para todos, y por eso se puede guardar.
    const capacidad = await capacidadDelAltaSola(peticion, null, ahora);
    const cuerpo: OpcionesDelAlta = {
      altaSolaAbierta: capacidad.estado === "abierta",
      // En el orden del alta (DP9 del molde de comercios), no en el que se guardaron.
      rubros: ORDEN_DE_LOS_RUBROS.filter((clave) => parametros.rubrosAbiertos.includes(clave)).map((clave) => ({ clave, etiqueta: NOMBRES_DE_LOS_RUBROS[clave] })),
      colores: OPCIONES_DE_COLOR.map(({ clave, etiqueta, muestra }) => ({ clave, etiqueta, muestra })),
      transferenciaDisponible: (await datosDeTransferencia(peticion)) !== null,
      condiciones: { version: versionDeLasCondiciones(parametros.condiciones), texto: parametros.condiciones },
    };
    return responderJson(cuerpo, 200, cors, { "Cache-Control": "public, max-age=60" });
  } catch (error: unknown) {
    // Nunca el mensaje: solo el nombre del error.
    console.error(`[${NOMBRE}] no se pudieron leer las opciones:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudieron leer las opciones" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
