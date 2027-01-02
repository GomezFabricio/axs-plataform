import type { Payload } from "payload";
import type { AvisoDePago } from "../../payload-types";
import { estadoDeMercadoPago } from "../dominio/estados";
import type { EstadoDeCobro } from "../dominio/estados";
import { entregarSucesos } from "../eventos";
import { ErrorDelProveedor } from "../puertos";
import type { DependenciasDeCobros } from "../puertos";
import { abrirRevision, aplicarPagoDelProveedor, claveDelAviso } from "./aplicarPagoGuardado";
import type { HechoDelProveedor } from "./aplicarPagoGuardado";
import { conCandado } from "./candado";

/**
 * Procesar un aviso guardado de Mercado Pago (diseño de suscripciones y cobros, sección 9, «Procesar un aviso»; D28, D49, D53). La
 * ruta lo guarda, contesta 200 y lo procesa después (`after`); la conciliación reprocesa lo que quedó.
 *
 * 1. **Consultar, sin transacción.** El tópico solo elige qué consulta hacer: no está firmado, y nada del cuerpo decide. `payment`,
 *    `consultarPago` y, si es de un débito, el cobro del débito al que pertenece; `subscription_authorized_payment`,
 *    `consultarCobroDelDebito` y su último pago; `subscription_preapproval`, `consultarSuscripcion`. Otro tópico, `ignorado`. Si la
 *    consulta falla, el aviso queda `fallido` con un intento más y nada cambió.
 * 2. a 7. **Identificar, candado, releer, aplicar y marcar** `procesado` en la misma transacción: `aplicarPagoDelProveedor`. Si algo
 *    falla se deshace entero y el aviso queda `fallido`; con cinco intentos abre `avisoQueFalla`.
 * 8. **Entregar** los sucesos pendientes, ya confirmados.
 */

export type ResultadoDelAviso = "procesado" | "ignorado" | "fallido";

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "reloj">;

/** Con estos intentos fallidos, el aviso abre `avisoQueFalla` y el procesamiento de los pendientes deja de tomarlo (sección 10). */
export const INTENTOS_DE_UN_AVISO = 5;

const LARGO_MAXIMO_DEL_ERROR = 300;

/** Los estados de un pago que movieron dinero: uno así que no se puede aplicar todavía se reintenta, nunca se ignora. */
const ESTADOS_CON_DINERO: readonly EstadoDeCobro[] = ["aprobado", "reembolsado", "contracargo", "enDisputa"];

/** Un aviso que todavía no se puede aplicar: queda `fallido` y se reintenta. Su mensaje no lleva datos del cliente ni del pago. */
class AvisoQueTodaviaNoSeAplica extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "AvisoQueTodaviaNoSeAplica";
  }
}

/** Lo único de un error que llega a un log: su nombre. El mensaje puede traer datos del pago. */
function nombreDelError(error: unknown): string {
  return error instanceof Error ? error.name : "Error desconocido";
}

/** El error tal como se guarda en el aviso: sin datos del cliente ni del pago (los mensajes del proveedor pueden nombrar un id). */
function textoDelError(error: unknown): string {
  if (error instanceof AvisoQueTodaviaNoSeAplica) return error.message;
  if (error instanceof ErrorDelProveedor) {
    const http = error.estadoHttp === null ? [] : [String(error.estadoHttp)];
    const operacion = error.operacion === null ? [] : [`en ${error.operacion}`];
    return [error.name, ...http, ...operacion].join(" ");
  }
  return nombreDelError(error).slice(0, LARGO_MAXIMO_DEL_ERROR);
}

/**
 * Paso 1: lo que el proveedor dice del recurso del aviso, consultado fuera de toda transacción. Nulo si no hay nada que aplicar.
 *
 * Un `payment` de un débito no trae el cobro del débito al que pertenece, que es la clave del período (D48): se busca entre los cobros
 * de su débito (o, si el pago no dice de cuál, de cada débito de la suscripción) el que tiene este pago como último intento. Si no
 * aparece, el pago es un intento viejo de un cobro que ya siguió (no hay nada que aplicar); salvo que haya movido dinero (aprobado,
 * reembolsado, con contracargo o en disputa), que se reintenta: el aviso de su cobro del débito o la conciliación lo van a aplicar con
 * su período, y nunca entra como un período nuevo.
 */
async function consultar(payload: Payload, aviso: AvisoDePago, deps: Dependencias): Promise<HechoDelProveedor | null> {
  const id = aviso.idDelRecurso;
  if (typeof id !== "string" || id === "") return null;
  const { proveedor } = deps;

  switch (aviso.topico) {
    case "subscription_preapproval":
      return { debito: await proveedor.consultarSuscripcion(id) };

    case "subscription_authorized_payment": {
      const cobroDelDebito = await proveedor.consultarCobroDelDebito(id);
      if (cobroDelDebito.idDelPago === null) return { cobroDelDebito };
      return { cobroDelDebito, pago: await proveedor.consultarPago(cobroDelDebito.idDelPago) };
    }

    case "payment": {
      const pago = await proveedor.consultarPago(id);
      if (pago.referencia === null) return null;
      const { docs } = await payload.find({
        collection: "suscripciones",
        where: { referencia: { equals: pago.referencia } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
        pagination: false,
      });
      const suscripcion = docs[0];
      // Sin una suscripción con esa referencia, es un cobro único (o no es nuestro): lo decide `aplicarPagoDelProveedor`.
      if (suscripcion === undefined) return { pago };

      const debitos =
        pago.idDelDebito !== null
          ? [pago.idDelDebito]
          : (suscripcion.debitos ?? []).map((fila) => fila.idDelDebito).filter((uno): uno is string => typeof uno === "string" && uno !== "");
      for (const idDelDebito of debitos) {
        const cobroDelDebito = (await proveedor.cobrosDeLaSuscripcion(idDelDebito)).find((cobro) => cobro.idDelPago === pago.id);
        if (cobroDelDebito !== undefined) return { cobroDelDebito, pago };
      }
      // Un pago con dinero (aprobado, o reembolsado, con contracargo o en disputa) se reintenta hasta que aparezca: no se pierde. Uno
      // rechazado o pendiente que no es el último intento de ningún cobro es un intento viejo.
      if (ESTADOS_CON_DINERO.includes(estadoDeMercadoPago(pago.estado))) {
        throw new AvisoQueTodaviaNoSeAplica("El pago todavía no aparece entre los cobros de su débito.");
      }
      return null;
    }

    default:
      return null;
  }
}

/** El aviso queda `ignorado`: no es nuestro o no hay nada que aplicar. Con el candado del aviso, salvo que otro ya lo haya terminado. */
async function marcarIgnorado(payload: Payload, id: number, deps: Dependencias): Promise<void> {
  await conCandado(payload, claveDelAviso(id), async (req) => {
    const aviso = await req.payload.findByID({ collection: "avisos-de-pago", id, depth: 0, overrideAccess: true, req });
    if (aviso.estado === "procesado" || aviso.estado === "ignorado") return;
    await req.payload.update({
      collection: "avisos-de-pago",
      id,
      data: { estado: "ignorado", procesadoEn: deps.reloj.ahora().toISOString() },
      depth: 0,
      overrideAccess: true,
      req,
    });
  });
}

/**
 * El aviso queda `fallido` con un intento más y el error; al quinto, abre `avisoQueFalla` en la misma transacción. Una sola vez por
 * aviso: después del quinto lo sigue reprocesando la conciliación (tarea 19), y sus fallas no abren otra, tampoco con la de antes
 * resuelta. Los intentos suben con el candado del aviso, así que una sola transacción ve el quinto.
 */
async function marcarFallido(payload: Payload, id: number, error: unknown, deps: Dependencias): Promise<void> {
  await conCandado(payload, claveDelAviso(id), async (req) => {
    const aviso = await req.payload.findByID({ collection: "avisos-de-pago", id, depth: 0, overrideAccess: true, req });
    if (aviso.estado === "procesado" || aviso.estado === "ignorado") return;
    const intentos = (aviso.intentos ?? 0) + 1;
    await req.payload.update({
      collection: "avisos-de-pago",
      id,
      data: { estado: "fallido", intentos, ultimoError: textoDelError(error) },
      depth: 0,
      overrideAccess: true,
      req,
    });
    if (intentos === INTENTOS_DE_UN_AVISO) {
      await abrirRevision(req, "avisoQueFalla", {
        detalle: `El aviso de pago ${id} falló ${INTENTOS_DE_UN_AVISO} veces: hay que revisarlo a mano.`,
      });
    }
  });
}

/** Entrega los sucesos ya confirmados. Si falla, el pago queda igual y la conciliación los entrega en su corrida siguiente (D53). */
async function entregar(payload: Payload, deps: Dependencias): Promise<void> {
  try {
    await entregarSucesos(payload, deps);
  } catch (error) {
    payload.logger.error({ error: nombreDelError(error) }, "No se pudieron entregar los sucesos de cobro: los entrega la conciliación.");
  }
}

export async function procesarAviso(payload: Payload, id: number, deps: Dependencias): Promise<ResultadoDelAviso> {
  const aviso = await payload.findByID({ collection: "avisos-de-pago", id, depth: 0, overrideAccess: true });
  if (aviso.estado === "procesado" || aviso.estado === "ignorado") return aviso.estado;

  try {
    const hecho = await consultar(payload, aviso, deps);
    const resultado = hecho === null ? "ignorado" : await aplicarPagoDelProveedor(payload, hecho, "aviso", deps, { avisoId: id });
    if (resultado === "ignorado") {
      await marcarIgnorado(payload, id, deps);
      return "ignorado";
    }
  } catch (error) {
    await marcarFallido(payload, id, error, deps);
    return "fallido";
  }

  await entregar(payload, deps);
  return "procesado";
}

/**
 * Procesa de a uno, en el orden en que llegaron, los avisos `recibido` con al menos `antiguedadMinimaMs` (cero por omisión: la ruta
 * los procesa apenas contesta; la conciliación pide dos minutos) y los `fallido` con menos de cinco intentos, hasta `maximo` (50).
 * Devuelve cuántos terminaron procesados o ignorados.
 */
export async function procesarAvisosPendientes(
  payload: Payload,
  deps: Dependencias,
  opciones: { antiguedadMinimaMs?: number; maximo?: number } = {},
): Promise<number> {
  const hasta = new Date(deps.reloj.ahora().getTime() - (opciones.antiguedadMinimaMs ?? 0));
  const { docs } = await payload.find({
    collection: "avisos-de-pago",
    where: {
      or: [
        { and: [{ estado: { equals: "recibido" } }, { recibidoEn: { less_than_equal: hasta.toISOString() } }] },
        { and: [{ estado: { equals: "fallido" } }, { intentos: { less_than: INTENTOS_DE_UN_AVISO } }] },
      ],
    },
    sort: ["recibidoEn", "id"],
    limit: opciones.maximo ?? 50,
    depth: 0,
    overrideAccess: true,
    select: {},
  });

  let terminados = 0;
  for (const { id } of docs) {
    try {
      if ((await procesarAviso(payload, id, deps)) !== "fallido") terminados += 1;
    } catch (error) {
      payload.logger.error({ error: nombreDelError(error) }, "No se pudo procesar un aviso de pago: queda para la corrida siguiente.");
    }
  }
  return terminados;
}
