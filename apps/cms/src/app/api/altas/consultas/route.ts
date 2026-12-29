import { createLocalReq, getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PedidoDeConsultaSchema } from "@axs/cms-client";
import type { ConsultaGuardada } from "@axs/cms-client";
import { huellaDelDesafio } from "@/altas/dominio/desafio";
import { ETIQUETA_DE_LA_DIRECCION, huellaConEtiqueta } from "@/altas/dominio/firma";
import { superaLasBarreras } from "@/altas/servicios/barreras";
import { avisarDeLaConsulta, guardarConsulta } from "@/altas/servicios/consultas";
import { esAltaRechazada } from "@/altas/servicios/crearAlta";
import { direccionParaElAlta } from "@/altas/servicios/limites";
import { MENSAJE_DEL_PEDIDO_NO_VALIDO, MENSAJE_DEL_RECHAZO_ANTI_BOTS } from "@/altas/textos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import {
  SIN_CACHE,
  corsDelAlta,
  despuesDeResponder,
  entornoDeLaDireccion,
  leerCuerpoJson,
  mensajeDeUnPedidoQueNoValida,
  respuestaDePreflight,
  respuestaSiPasoElLimite,
  responderJson,
} from "../comun";

/**
 * POST /api/altas/consultas (y su OPTIONS)
 *
 * Guarda una consulta (plan a medida, o genérico con el alta cerrada o al tope) y le avisa a Axs (diseño del alta con vista previa,
 * secciones 7, 15 y 18): responde `{ ok: true }`. Público, sin sesión y sin cookies. Tiene las mismas barreras anti-bots que el alta
 * (trampa y prueba de trabajo antes de mirar los campos, desafío de un solo uso), 3 por minuto por dirección de confianza (30 para todos
 * sin `PROXIES_DE_CONFIANZA`) y `altas.consultasPorDireccionPorDia` por día. Cualquier rechazo anti-bots, el diario incluido, responde
 * 400 con el mismo texto y no escribe nada. El correo `consultaRecibida` sale después de responder, y no sale pasadas
 * `altas.consultasPorDiaSinAgrupar` en el día: esas quedan para `consultasDelDia`.
 */

const NOMBRE = "POST /api/altas/consultas";

export function OPTIONS(req: NextRequest): NextResponse {
  return respuestaDePreflight(req, ["POST"]);
}

export async function POST(req: NextRequest): Promise<Response> {
  const cors = corsDelAlta(req, ["POST"]);
  try {
    const payload = await getPayload({ config: configPromise });
    const deps = dependenciasDeCobros(payload);
    const ahora = deps.reloj.ahora();

    const direccion = direccionParaElAlta(req.headers, entornoDeLaDireccion());
    const demasiadas = respuestaSiPasoElLimite("consultas", direccion, ahora.getTime(), cors);
    if (demasiadas !== null) return demasiadas;

    const cuerpo = await leerCuerpoJson(req);
    if (cuerpo.estado === "grande") return responderJson({ error: "El pedido es demasiado grande" }, 413, cors);
    if (cuerpo.estado === "invalido") return responderJson({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO }, 400, cors);

    const barreras = superaLasBarreras(cuerpo.datos, payload.secret, ahora);
    if (!barreras.ok) return responderJson({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS }, 400, cors);

    const pedido = PedidoDeConsultaSchema.safeParse(cuerpo.datos);
    if (!pedido.success) return responderJson({ error: mensajeDeUnPedidoQueNoValida(pedido.error) }, 400, cors);

    const { desafio: _desafio, solucion: _solucion, sitioWeb: _trampa, ...datos } = pedido.data;
    try {
      const guardada = await guardarConsulta(
        await createLocalReq({}, payload),
        datos,
        huellaDelDesafio(barreras.desafio),
        direccion === null ? null : huellaConEtiqueta(direccion, payload.secret, ETIQUETA_DE_LA_DIRECCION),
        ahora,
      );
      // El correo sale después de responder y nunca dentro de una transacción.
      despuesDeResponder(payload, NOMBRE, async () => avisarDeLaConsulta(await createLocalReq({}, payload), guardada, datos, deps));
      const respuesta: ConsultaGuardada = { ok: true };
      return responderJson(respuesta, 201, cors);
    } catch (error: unknown) {
      // El desafío ya gastado y el diario de la dirección son rechazos anti-bots: el mismo texto, sin decir cuál.
      if (esAltaRechazada(error)) return responderJson({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS }, 400, cors);
      throw error;
    }
  } catch (error: unknown) {
    console.error(`[${NOMBRE}] no se pudo guardar la consulta:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo guardar la consulta" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
