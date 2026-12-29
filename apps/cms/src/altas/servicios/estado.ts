import type { PayloadRequest } from "payload";
import type { EstadoDelAlta } from "@axs/cms-client";
import type { Alta, Suscripcion } from "../../payload-types";
import { estadoDelPago } from "../../cobros/servicios/estadoDelPago";
import { servicioDisponible } from "../../cobros/servicios/servicioDisponible";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { idDeRelacion } from "../../permisos/persona";
import { MINUTOS_DE_UN_ENVIO_COLGADO } from "../dominio/tokenDeVista";

/**
 * El estado de la vuelta del pago (diseño del alta con vista previa, sección 9, «La vuelta»; D59): lo que `/alta/listo/<referencia>` le
 * dice a la persona. La referencia es pública (va en la dirección de vuelta), así que la respuesta no trae **nada más que `estado` y
 * `correoOculto`**: ni el cliente, ni el sitio, ni el monto, ni la clave, ni si la referencia existe. Una que no existe, que no es de un
 * alta genérica o que ya venció responde exactamente como una vencida. Nunca da por pagado lo que diga la dirección de vuelta de
 * Mercado Pago: solo lo guardado.
 */

const FORMA_DE_LA_REFERENCIA = /^[a-z2-7]{24}$/;
const MS_DE_UN_MINUTO = 60_000;

/** Lo que responde una referencia que no existe, que no es de un alta genérica o cuya vista previa ya no vale. */
const VENCIDO: EstadoDelAlta = { estado: "vencido", correoOculto: null };

/**
 * El correo con la parte del medio tapada: la primera letra, tres asteriscos y el dominio (`ana.gomez@gmail.com` da `a***@gmail.com`).
 * La persona ve adónde van los accesos y quien tenga la referencia no se entera del correo.
 */
export function ocultarCorreo(correo: string): string {
  const arroba = correo.lastIndexOf("@");
  if (arroba <= 0) return "***";
  const [primera] = Array.from(correo.slice(0, arroba));
  return `${primera}***${correo.slice(arroba)}`;
}

/** Cuándo pasó el alta a `pagada`: la hora de esa entrada del historial, o la de la última escritura si no la tiene. */
function pagadaEn(alta: Alta): number {
  const entrada = [...(alta.historial ?? [])].reverse().find((fila) => fila.a === "pagada");
  return new Date(entrada?.en ?? alta.updatedAt).getTime();
}

/** El estado de un alta pagada: los accesos salieron, se demoraron (más de 10 minutos sin `enviado`) o todavía no. */
function estadoDeUnAltaPagada(alta: Alta, ahora: Date): EstadoDelAlta {
  const correoOculto = alta.correo === null || alta.correo === undefined || alta.correo === "" ? null : ocultarCorreo(alta.correo);
  if (alta.accesos?.envio === "enviado") return { estado: "accesosEnviados", correoOculto };
  if (ahora.getTime() - pagadaEn(alta) > MINUTOS_DE_UN_ENVIO_COLGADO * MS_DE_UN_MINUTO) return { estado: "accesosDemorados", correoOculto };
  return { estado: "pagado", correoOculto };
}

/** La suscripción viva del cliente, o `null`. */
async function suscripcionViva(req: PayloadRequest, clientaId: number): Promise<Suscripcion | null> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0] ?? null;
}

/**
 * El estado de la vuelta de ese alta en `ahora`. `pagado` sale de `servicioDisponible` del 5; `accesosEnviados`, de `accesos.envio`;
 * `accesosDemorados`, de un alta pagada hace más de 10 minutos con `envio` distinto de `enviado` (`fallido`, `correoEnUso` o
 * `pendiente`), para no esperar para siempre. Mientras no se pagó, lo dice el último cobro de su suscripción (el estado del pago del 5):
 * `esperandoPago`, `esperandoTransferencia` (una transferencia que Axs todavía no confirmó), `rechazado` o `vencido`. El correo solo se
 * devuelve, tapado, una vez pagada.
 */
export async function estadoDelAlta(req: PayloadRequest, referencia: string, ahora: Date): Promise<EstadoDelAlta> {
  if (!FORMA_DE_LA_REFERENCIA.test(referencia)) return VENCIDO;
  const alta = await req.payload.db.findOne<Alta>({ collection: "altas", where: { referencia: { equals: referencia } }, req });
  // Una consulta (plan a medida) también tiene referencia: no es un alta y no tiene vuelta.
  if (alta === null || alta === undefined || alta.plan !== "generico") return VENCIDO;
  if (alta.estado === "vencida" || alta.estado === "descartada" || (alta.venciendoDesde !== null && alta.venciendoDesde !== undefined)) return VENCIDO;
  if (alta.estado === "pagada") return estadoDeUnAltaPagada(alta, ahora);
  if (alta.estado !== "vistaPrevia" && alta.estado !== "pagando") return VENCIDO;

  const clientaId = idDeRelacion(alta.clienta);
  if (clientaId === undefined) return VENCIDO;
  const correoOculto = alta.correo === null || alta.correo === undefined || alta.correo === "" ? null : ocultarCorreo(alta.correo);
  // El pago entró y los accesos todavía no salen (el oyente de la tarea 11 la pasa a `pagada`): ya está pagado.
  if (await servicioDisponible(req.payload, clientaId, ahora)) return { estado: "pagado", correoOculto };

  const suscripcion = await suscripcionViva(req, clientaId);
  const delPago = suscripcion === null ? "esperandoPago" : await estadoDelPago(req.payload, suscripcion.referencia, ahora);
  switch (delPago) {
    case "esperandoPago": {
      if (suscripcion?.medio === "transferencia") return { estado: "esperandoTransferencia", correoOculto: null };
      // Sin un pago en camino, una vista previa que pasó su plazo ya venció (la limpieza la borra en su próxima corrida).
      const vencida = alta.venceEl !== null && alta.venceEl !== undefined && new Date(alta.venceEl).getTime() <= ahora.getTime();
      return vencida ? VENCIDO : { estado: "esperandoPago", correoOculto: null };
    }
    case "rechazado":
      return { estado: "rechazado", correoOculto: null };
    // `pagado` sin servicio es una suscripción que ya terminó; `null` no pasa (la referencia es de una suscripción que acabamos de leer).
    default:
      return VENCIDO;
  }
}
