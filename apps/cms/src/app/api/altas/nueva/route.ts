import { createLocalReq, getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PedidoDeAltaSchema } from "@axs/cms-client";
import type { AltaCreada } from "@axs/cms-client";
import { ETIQUETA_DE_LA_DIRECCION, huellaConEtiqueta } from "@/altas/dominio/firma";
import { superaLasBarreras } from "@/altas/servicios/barreras";
import { avisarQueSeLlenoElTope } from "@/altas/servicios/correos";
import { crearAlta, esAltaRechazada } from "@/altas/servicios/crearAlta";
import { direccionParaElAlta } from "@/altas/servicios/limites";
import { MENSAJE_DEL_PEDIDO_NO_VALIDO, MENSAJE_DEL_RECHAZO_ANTI_BOTS, MENSAJE_SIN_LUGAR_PARA_LA_VISTA_PREVIA } from "@/altas/textos";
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
 * POST /api/altas/nueva (y su OPTIONS)
 *
 * Crea un alta del origen `sola` (diseño del alta con vista previa, secciones 7 y 15; D69: no es `POST /api/altas`, que es el REST de
 * la colección): el cliente, su sitio en borrador con la plantilla de su rubro y la fila, todo o nada, y responde `{ clave, referencia }`.
 * Público, sin sesión y sin cookies: **nunca mira `req.user`**, así que una persona de Axs con sesión pasa por los mismos topes. Ningún
 * campo del cuerpo es un monto, un cliente, un sitio, un molde ni una persona: el esquema es estricto y lo rechaza.
 *
 * El orden, de lo más barato a lo más caro: el límite por minuto de la dirección (5; 30 para todos sin `PROXIES_DE_CONFIANZA`, D45),
 * el cuerpo con su tope de bytes, las barreras anti-bots (trampa y prueba de trabajo con su ventana, que van **antes** de mirar los
 * campos), los campos y, dentro de la transacción de `crearAlta`, el desafío de un solo uso, el diario de la dirección, la puerta del
 * alta y el tope total. Cualquier rechazo anti-bots (también el desafío ya gastado y el diario de la dirección) responde 400 con el
 * mismo texto y no escribe nada. El tope total y el alta cerrada responden con su aviso (el formulario pasa a la consulta), y el tope
 * total le manda a Axs un correo por día. La dirección es siempre la de confianza del 5 (`direccionParaElAlta`).
 */

const NOMBRE = "POST /api/altas/nueva";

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
    const demasiadas = respuestaSiPasoElLimite("crear", direccion, ahora.getTime(), cors);
    if (demasiadas !== null) return demasiadas;

    const cuerpo = await leerCuerpoJson(req);
    if (cuerpo.estado === "grande") return responderJson({ error: "El pedido es demasiado grande" }, 413, cors);
    if (cuerpo.estado === "invalido") return responderJson({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO }, 400, cors);

    const barreras = superaLasBarreras(cuerpo.datos, payload.secret, ahora);
    if (!barreras.ok) return responderJson({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS }, 400, cors);

    const pedido = PedidoDeAltaSchema.safeParse(cuerpo.datos);
    if (!pedido.success) return responderJson({ error: mensajeDeUnPedidoQueNoValida(pedido.error) }, 400, cors);

    const peticion = await createLocalReq({}, payload);
    try {
      const creada = await crearAlta(
        peticion,
        {
          rubro: pedido.data.rubro,
          nombre: pedido.data.nombre,
          marca: pedido.data.marca,
          colores: [...new Set(pedido.data.colores)],
          prefiereOscuro: pedido.data.prefiereOscuro,
        },
        {
          origen: "sola",
          desafio: barreras.desafio,
          huellaDeLaDireccion: direccion === null ? null : huellaConEtiqueta(direccion, payload.secret, ETIQUETA_DE_LA_DIRECCION),
        },
        { reloj: deps.reloj },
      );
      const respuesta: AltaCreada = { clave: creada.clave, referencia: creada.referencia };
      return responderJson(respuesta, 201, cors);
    } catch (error: unknown) {
      if (!esAltaRechazada(error)) throw error;
      switch (error.motivo) {
        case "desafioUsado":
        case "topeDeLaDireccion":
          return responderJson({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS }, 400, cors);
        case "topeTotal":
          // El correo a Axs sale después de responder y nunca dentro de una transacción: un por día, por más topes que se rechacen.
          despuesDeResponder(payload, NOMBRE, async () => avisarQueSeLlenoElTope(await createLocalReq({}, payload), deps, ahora));
          return responderJson({ error: MENSAJE_SIN_LUGAR_PARA_LA_VISTA_PREVIA }, 429, cors);
        case "cerrada":
        case "rubroCerrado":
          return responderJson({ error: MENSAJE_SIN_LUGAR_PARA_LA_VISTA_PREVIA }, 403, cors);
        case "ocupado":
          // Otro pedido tiene los topes: nada se escribió y se vuelve a probar en un rato.
          return responderJson({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS }, 503, cors, { "Retry-After": "5" });
      }
    }
  } catch (error: unknown) {
    // Nunca el mensaje ni el pedido: solo el nombre del error.
    console.error(`[${NOMBRE}] no se pudo crear el alta:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo crear la vista previa" }, { status: 500, headers: { ...SIN_CACHE, ...cors } });
  }
}
