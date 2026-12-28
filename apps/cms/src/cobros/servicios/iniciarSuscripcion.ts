import { PERIODICIDADES } from "@axs/cms-client/claves";
import type { Payload, PayloadRequest } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { datosDeTransferencia, diasDeCobros } from "../../globals/Parametros";
import type { Suscripcion } from "../../payload-types";
import { exigir } from "../../permisos/acceso";
import { esActorDeSistema } from "../../permisos/actorDeSistema";
import { ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import { ErrorDeCotizacion, MENSAJE_DE_CUPON_QUE_NO_VALE, cotizar } from "../dominio/cotizacion";
import { nuevaReferencia, pesos } from "../dominio/dinero";
import { estaTerminada } from "../dominio/estados";
import { dependenciasDeCobros } from "../proveedor";
import type { DependenciasDeCobros, PedidoDeDebito } from "../puertos";
import { MOTIVOS_DEL_DEBITO } from "../textos";
import { conCandado, tomarOtroCandado } from "./candado";
import { agregarDebito, cancelarDebitoAnterior, completarDebito, pasarDebitosACancelando } from "./debitos";
import type { FilaDeDebito } from "./debitos";
import { aListaParaCotizar, buscarCupon, listaVigente, normalizarCodigoDeCupon } from "./listaVigente";
import { aSuscripcionParaEstado } from "./servicioDisponible";

/**
 * Iniciar una suscripción y descartarla (diseño de suscripciones y cobros, secciones 8.1, 8.3 y 19; D47, D58, D60, D62, D74, D79): lo
 * que llama el alta del proyecto 6. Opera una persona con `cobros.administrar` (el alta que hace Axs) o el actor de sistema (el alta
 * sola, que hace su control anti-bots antes); cualquier otra, `PermisoDenegado`.
 *
 * **Ningún monto llega de afuera:** el pedido trae el plan, la periodicidad y el código del cupón, y el monto sale de la lista vigente
 * con `cotizar` (tarea 13).
 *
 * **Un débito se pide en tres pasos, cada uno en su transacción** (D58, `pedirDebito`): se confirma la fila `pedido` con su intento;
 * se llama al proveedor fuera de toda transacción con la clave `<referencia>-<intento>` (DP5); se completa la fila con el id y el link
 * (`completarDebito`). Si la llamada falla (un corte, un 5xx, un 2xx que no sirve, y también un 4xx), la fila queda `pedido`, el error
 * sube y el intento no cambia: pedirlo de nuevo manda la misma clave (D74 y su nota). El intento sube solo cuando se decide pedir otra
 * cosa. El correo de quien paga y la dirección de vuelta quedan en la suscripción (D79): así cualquiera puede repetir el mismo pedido.
 */

export interface PedidoDeSuscripcion {
  clientaId: number;
  /** El a medida lo da de alta Axs desde el panel. */
  plan: "generico";
  periodicidad: "mensual" | "anual";
  medio: "automatico" | "transferencia";
  codigoDeCupon?: string;
  correoDelPagador: string;
  /** https y debajo de una de las `URLS_DE_RETORNO_PERMITIDAS` (D60). */
  urlDeRetorno: string;
}

export type SuscripcionIniciada =
  | { suscripcionId: number; referencia: string; monto: number; medio: "automatico"; urlDePago: string }
  | {
      suscripcionId: number;
      referencia: string;
      monto: number;
      medio: "transferencia";
      /** El cobro pendiente del primer período: lo que `informarTransferencia` necesita (B2, D62). */
      cobroId: number;
      datosDeTransferencia: string;
      venceEl: string;
    };

export interface EntornoDelRetorno {
  /** Las direcciones de vuelta permitidas, separadas por comas: la del panel y la del sitio de Axs. */
  URLS_DE_RETORNO_PERMITIDAS?: string | undefined;
}

export interface OpcionesDePedirDebito {
  /** Desde cuándo cobra (`start_date`): el cambio de medio de pago arranca en `pagadoHasta` (sección 8.5). */
  inicio?: Date;
  /** El débito nuevo espera a que la clienta lo autorice para ser el vigente; mientras tanto sigue el de antes (sección 8.5). */
  vigenteAlAutorizar?: boolean;
}

export const MENSAJE_DEL_PLAN_A_MEDIDA = "El plan a medida lo da de alta Axs.";
export const MENSAJE_DE_OTRA_SUSCRIPCION = "Este cliente ya tiene una suscripción.";
export const MENSAJE_SIN_TRANSFERENCIA = "La transferencia no está disponible.";
export const MENSAJE_DE_LA_URL_DE_RETORNO = "Esa dirección de vuelta no está permitida.";
export const MENSAJE_DEL_CORREO = "Ese correo no es válido.";
export const MENSAJE_DEL_DESCARTE = "Solo se descarta una suscripción pendiente que nunca se pagó.";

const MS_DE_UNA_HORA = 3_600_000;
const LARGO_MAXIMO_DEL_CORREO = 254;
const FORMA_DE_UN_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MEDIOS_QUE_SE_INICIAN = ["automatico", "transferencia"] as const;

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "reloj">;

function leerUrl(texto: string): URL | null {
  try {
    return new URL(texto.trim());
  } catch {
    return null;
  }
}

/**
 * ¿La dirección de vuelta es una de las permitidas (D60)? Tiene que ser https, sin usuario ni clave, con el mismo origen (esquema,
 * dominio y puerto) que una de `URLS_DE_RETORNO_PERMITIDAS` y su ruta tiene que ser esa o estar debajo de ella. Comparar el texto del
 * comienzo no alcanza: `https://axs.com.otro.com` empieza como `https://axs.com`. Sin la variable no vale ninguna.
 */
export function urlDeRetornoPermitida(url: string, entorno: EntornoDelRetorno): boolean {
  const pedida = leerUrl(url);
  if (pedida === null || pedida.protocol !== "https:" || pedida.username !== "" || pedida.password !== "") return false;
  const permitidas = (entorno.URLS_DE_RETORNO_PERMITIDAS ?? "").split(",").map((una) => una.trim()).filter((una) => una !== "");
  return permitidas.some((texto) => {
    const base = leerUrl(texto);
    if (base === null || base.protocol !== "https:" || base.origin !== pedida.origin) return false;
    const debajo = base.pathname.endsWith("/") ? base.pathname : `${base.pathname}/`;
    return pedida.pathname === base.pathname || pedida.pathname.startsWith(debajo);
  });
}

/** Opera quien tiene `cobros.administrar` o el actor de sistema. */
async function exigirQuienAdministra(req: PayloadRequest): Promise<void> {
  if (!esActorDeSistema(req.user)) await exigir(req, "cobros.administrar");
}

/** Quién queda anotado en el historial: el sistema o la persona por su id (nunca su correo). */
function quienOpera(req: PayloadRequest): string {
  return esActorDeSistema(req.user) ? "sistema" : `usuario ${(req.user as { id?: unknown } | null)?.id ?? "desconocido"}`;
}

/** Lo que se contrata, calculado en el servidor con la lista vigente y el cupón. */
interface Condiciones {
  monto: number;
  montoSinCupon: number;
  cupon: { id: number; descuento: number; periodos: number | null } | null;
}

/** Cotiza el pedido con la lista vigente (`SinListaVigente` sube) y el cupón; un cupón que no vale da su mensaje único. */
async function cotizarElPedido(req: PayloadRequest, pedido: PedidoDeSuscripcion, ahora: Date): Promise<Condiciones> {
  const lista = aListaParaCotizar(await listaVigente(req, ahora));
  const codigo = pedido.codigoDeCupon?.trim() ?? "";
  const cupon = codigo === "" ? null : await buscarCupon(req, codigo);
  if (codigo !== "" && cupon === null) throw new ReglaIncumplida(MENSAJE_DE_CUPON_QUE_NO_VALE);
  let cotizacion;
  try {
    cotizacion = cotizar(lista, { plan: pedido.plan, periodicidad: pedido.periodicidad, cupon, ahora });
  } catch (error: unknown) {
    if (error instanceof ErrorDeCotizacion) throw new ReglaIncumplida(MENSAJE_DE_CUPON_QUE_NO_VALE);
    throw error;
  }
  if (cotizacion.cupon === null) return { monto: cotizacion.total, montoSinCupon: cotizacion.precioDeLista, cupon: null };
  const { docs } = await req.payload.find({
    collection: "cupones",
    where: { codigo: { equals: normalizarCodigoDeCupon(codigo) } },
    limit: 1,
    depth: 0,
    select: {},
    overrideAccess: true,
    req,
  });
  const id = docs[0]?.id;
  if (id === undefined) throw new ReglaIncumplida(MENSAJE_DE_CUPON_QUE_NO_VALE);
  return {
    monto: cotizacion.total,
    montoSinCupon: cotizacion.precioDeLista,
    cupon: { id, descuento: cotizacion.cupon.descuento, periodos: cotizacion.cupon.periodos },
  };
}

/** Los campos de la suscripción que dicen lo contratado. */
function datosDeLasCondiciones(pedido: PedidoDeSuscripcion, condiciones: Condiciones, correo: string) {
  return {
    plan: pedido.plan,
    periodicidad: pedido.periodicidad,
    monto: condiciones.monto,
    montoSinCupon: condiciones.montoSinCupon,
    cupon: condiciones.cupon?.id ?? null,
    descuento: condiciones.cupon?.descuento ?? null,
    periodosConDescuento: condiciones.cupon?.periodos ?? null,
    correoDelPagador: correo,
    urlDeRetorno: pedido.urlDeRetorno.trim(),
  };
}

/** Lo que decide «pedirlo dos veces» (sección 8.1): el mismo plan, la misma periodicidad y el mismo cupón. */
function mismasCondiciones(s: Suscripcion, pedido: PedidoDeSuscripcion, condiciones: Condiciones): boolean {
  return s.plan === pedido.plan && s.periodicidad === pedido.periodicidad && (idDeRelacion(s.cupon) ?? null) === (condiciones.cupon?.id ?? null);
}

async function leerSuscripcion(req: PayloadRequest, id: number): Promise<Suscripcion> {
  return req.payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true, req });
}

function sinId(fila: FilaDeDebito): boolean {
  return fila.idDelDebito == null || fila.idDelDebito === "";
}

/**
 * Pide un débito, y con `cambiar` escribe antes, en la misma transacción que agrega la fila, las condiciones nuevas: así nunca queda una
 * suscripción con condiciones nuevas y el débito de las viejas como vigente.
 *
 * Sin `cambiar`, si el último débito quedó `pedido` sin id (un corte), lo vuelve a pedir con su mismo intento: la misma clave. Si no,
 * agrega uno con el intento siguiente; si había un débito sin id que no está cancelado, lanza: primero se completa (el proveedor pudo
 * haberlo creado, y sin su id no se cancela).
 */
async function pedirDebitoCon(
  payload: Payload,
  suscripcionId: number,
  deps: Dependencias,
  opciones: OpcionesDePedirDebito,
  cambiar?: (req: PayloadRequest) => Promise<void>,
): Promise<{ idDelDebito: string; urlDePago: string }> {
  const { referencia } = await payload.findByID({ collection: "suscripciones", id: suscripcionId, depth: 0, overrideAccess: true, select: { referencia: true } });

  const preparado = await conCandado(payload, referencia, async (req) => {
    const antes = await leerSuscripcion(req, suscripcionId);
    if (antes.medio !== "automatico") throw new RangeError("Solo una suscripción por débito automático pide un débito.");
    if ((ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA as readonly string[]).includes(antes.estado) || estaTerminada(aSuscripcionParaEstado(antes, false), deps.reloj.ahora())) {
      throw new RangeError("Una suscripción terminada no pide un débito.");
    }
    const filas = antes.debitos ?? [];
    const ultima = filas.at(-1);

    let intento: number;
    let anterior: FilaDeDebito | null = null;
    if (cambiar === undefined && ultima !== undefined && ultima.estado === "pedido" && sinId(ultima)) {
      intento = ultima.intento;
    } else {
      if (filas.some((fila) => sinId(fila) && fila.estado !== "cancelado")) {
        throw new RangeError("Hay un débito pedido sin su id: se completa antes de pedir otro.");
      }
      if (cambiar !== undefined) await cambiar(req);
      intento = filas.reduce((mayor, fila) => Math.max(mayor, fila.intento), 0) + 1;
      anterior = await agregarDebito(req, suscripcionId, {
        intento,
        vigente: opciones.vigenteAlAutorizar !== true,
        ...(opciones.inicio === undefined ? {} : { inicio: opciones.inicio }),
      });
    }

    const s = await leerSuscripcion(req, suscripcionId);
    const fila = (s.debitos ?? []).find((una) => una.intento === intento);
    if (!s.correoDelPagador || !s.urlDeRetorno) throw new RangeError("La suscripción no tiene el correo de quien paga ni la dirección de vuelta.");
    const pedido: PedidoDeDebito = {
      referencia: s.referencia,
      monto: pesos(s.monto),
      periodicidad: s.periodicidad,
      correoDelPagador: s.correoDelPagador,
      urlDeRetorno: s.urlDeRetorno,
      motivo: MOTIVOS_DEL_DEBITO[s.periodicidad],
      ...(fila?.inicio ? { inicio: new Date(fila.inicio) } : {}),
    };
    return { intento, pedido, anterior };
  });

  // Confirmado: el anterior ya no es vigente. Su cancelación no lanza; si no entra, queda `cancelando` y la repite la conciliación.
  if (preparado.anterior?.idDelDebito) await cancelarDebitoAnterior(payload, suscripcionId, preparado.anterior.idDelDebito, deps);

  // Fuera de toda transacción (D49, D58). Si falla, la fila queda `pedido` con su intento: el reintento manda la misma clave.
  const creado = await deps.proveedor.crearSuscripcion(preparado.pedido, `${referencia}-${preparado.intento}`);

  const completo = await conCandado(payload, referencia, (req) => completarDebito(req, suscripcionId, preparado.intento, creado));
  return { idDelDebito: completo.idDelDebito ?? creado.id, urlDePago: completo.urlDePago ?? creado.urlDePago };
}

/**
 * Pide un débito para la suscripción (D47, D58): agrega uno `pedido` a `debitos` y lo confirma, llama al proveedor con la clave
 * `<referencia>-<intento>` fuera de toda transacción y completa el débito con su id y su link. Un corte lo deja `pedido` y llamarla de
 * nuevo reusa el intento (la misma clave). El débito nuevo es el vigente y el anterior pasa a `cancelando` con su cancelación pedida;
 * con `vigenteAlAutorizar`, el nuevo espera a que la clienta lo autorice y el vigente sigue cobrando. El monto, la periodicidad, el
 * correo y la dirección de vuelta salen de la suscripción. La usan esta tarea, la 15 al publicar, la 20 al cambiar el medio de pago y
 * la 21 al deshacer la baja.
 */
export async function pedirDebito(
  payload: Payload,
  suscripcionId: number,
  deps: Dependencias,
  opciones: OpcionesDePedirDebito = {},
): Promise<{ idDelDebito: string; urlDePago: string }> {
  return pedirDebitoCon(payload, suscripcionId, deps, opciones);
}

type Decision =
  | { tipo: "nueva"; suscripcion: Suscripcion; cobroId: number | null; venceEl: string | null }
  | { tipo: "misma"; suscripcion: Suscripcion }
  | { tipo: "otrasCondiciones"; suscripcion: Suscripcion };

/**
 * Inicia la suscripción de una clienta al plan genérico (sección 19). Con `automatico`, confirma la suscripción `pendiente` con su
 * débito `pedido` y pide el débito; devuelve el link. Con `transferencia`, confirma la suscripción y el cobro `pendiente` del primer
 * período, que vence a las `horasDeUnLinkDePago`, y devuelve los datos para transferir y el `cobroId` (B2).
 *
 * **Pedirlo dos veces** (sección 8.1): sobre una suscripción `pendiente` de la clienta, por el mismo medio, con el mismo plan,
 * periodicidad y cupón, devuelve lo mismo (el link del débito vigente, que completa si se había cortado, o el mismo cobro). Con otras
 * condiciones, en automático, completa primero el débito que se hubiera cortado y después pide uno nuevo con el intento siguiente; el
 * anterior pasa a `cancelando` con su cancelación pedida (D47). Por transferencia con otras condiciones, o por otro medio, o con
 * cualquier otra suscripción viva: `Este cliente ya tiene una suscripción.` (el alta la descarta antes).
 */
export async function iniciarSuscripcion(
  req: PayloadRequest,
  pedido: PedidoDeSuscripcion,
  deps: DependenciasDeCobros = dependenciasDeCobros(req.payload),
): Promise<SuscripcionIniciada> {
  await exigirQuienAdministra(req);
  if (pedido.plan !== "generico") throw new ReglaIncumplida(MENSAJE_DEL_PLAN_A_MEDIDA);
  if (!PERIODICIDADES.includes(pedido.periodicidad) || !MEDIOS_QUE_SE_INICIAN.includes(pedido.medio)) {
    throw new RangeError("El pedido de suscripción no tiene una periodicidad o un medio conocidos.");
  }
  const correo = pedido.correoDelPagador.trim().toLowerCase();
  if (correo.length > LARGO_MAXIMO_DEL_CORREO || !FORMA_DE_UN_CORREO.test(correo)) throw new ReglaIncumplida(MENSAJE_DEL_CORREO);
  if (!urlDeRetornoPermitida(pedido.urlDeRetorno, { URLS_DE_RETORNO_PERMITIDAS: process.env["URLS_DE_RETORNO_PERMITIDAS"] })) {
    throw new ReglaIncumplida(MENSAJE_DE_LA_URL_DE_RETORNO);
  }

  const ahora = deps.reloj.ahora();
  const condiciones = await cotizarElPedido(req, pedido, ahora);
  const datos = pedido.medio === "transferencia" ? await datosDeTransferencia(req) : null;
  if (pedido.medio === "transferencia" && datos === null) throw new ReglaIncumplida(MENSAJE_SIN_TRANSFERENCIA);
  const quien = quienOpera(req);

  // El candado de la clienta: dos altas de la misma clienta a la vez no crean dos suscripciones. El de la suscripción se toma después,
  // y nadie toma los dos en el otro orden.
  const decision = await conCandado(req.payload, `alta:${pedido.clientaId}`, async (r): Promise<Decision> => {
    await r.payload.findByID({ collection: "clientas", id: pedido.clientaId, depth: 0, select: {}, overrideAccess: true, req: r });
    const { docs } = await r.payload.find({
      collection: "suscripciones",
      where: { and: [{ clienta: { equals: pedido.clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req: r,
    });
    const viva = docs[0];
    if (viva !== undefined) {
      await tomarOtroCandado(r, viva.referencia);
      const releida = await leerSuscripcion(r, viva.id);
      if (releida.estado !== "pendiente" || releida.pagadoHasta != null || releida.medio !== pedido.medio) {
        throw new ReglaIncumplida(MENSAJE_DE_OTRA_SUSCRIPCION);
      }
      if (mismasCondiciones(releida, pedido, condiciones)) return { tipo: "misma", suscripcion: releida };
      if (pedido.medio === "transferencia") throw new ReglaIncumplida(MENSAJE_DE_OTRA_SUSCRIPCION);
      return { tipo: "otrasCondiciones", suscripcion: releida };
    }

    const suscripcion = await r.payload.create({
      collection: "suscripciones",
      data: {
        clienta: pedido.clientaId,
        medio: pedido.medio,
        estado: "pendiente",
        referencia: nuevaReferencia(),
        ...datosDeLasCondiciones(pedido, condiciones, correo),
        historial: [{ en: ahora.toISOString(), a: "pendiente", porque: "Se pidió la suscripción.", quien }],
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
    if (pedido.medio === "automatico") {
      await agregarDebito(r, suscripcion.id, { intento: 1, vigente: true });
      return { tipo: "nueva", suscripcion, cobroId: null, venceEl: null };
    }
    const { horasDeUnLinkDePago } = await diasDeCobros(r);
    const venceEl = new Date(ahora.getTime() + horasDeUnLinkDePago * MS_DE_UNA_HORA).toISOString();
    const cobro = await r.payload.create({
      collection: "cobros",
      data: {
        clienta: pedido.clientaId,
        suscripcion: suscripcion.id,
        concepto: "periodo",
        monto: condiciones.monto,
        medio: "transferencia",
        estado: "pendiente",
        referencia: nuevaReferencia(),
        venceEl,
        historial: [{ en: ahora.toISOString(), a: "pendiente", quien }],
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
    return { tipo: "nueva", suscripcion, cobroId: cobro.id, venceEl };
  });

  const { suscripcion } = decision;
  if (pedido.medio === "transferencia") return respuestaDeTransferencia(req, decision, datos!);

  if (decision.tipo === "otrasCondiciones") {
    // Lo que se hubiera cortado con las condiciones de antes se completa primero, con su clave: si no, quedaría un débito vivo en
    // Mercado Pago sin id, que nadie puede cancelar.
    if ((suscripcion.debitos ?? []).some((fila) => sinId(fila) && fila.estado !== "cancelado")) await pedirDebito(req.payload, suscripcion.id, deps);
    const nuevo = await pedirDebitoCon(req.payload, suscripcion.id, deps, {}, async (r) => {
      await r.payload.update({
        collection: "suscripciones",
        id: suscripcion.id,
        data: datosDeLasCondiciones(pedido, condiciones, correo),
        depth: 0,
        overrideAccess: true,
        req: r,
      });
    });
    return { suscripcionId: suscripcion.id, referencia: suscripcion.referencia, monto: condiciones.monto, medio: "automatico", urlDePago: nuevo.urlDePago };
  }

  const vigente = (suscripcion.debitos ?? []).find((fila) => fila.vigente === true);
  const urlDePago =
    decision.tipo === "misma" && vigente !== undefined && !sinId(vigente) && vigente.urlDePago
      ? vigente.urlDePago
      : (await pedirDebito(req.payload, suscripcion.id, deps)).urlDePago;
  return { suscripcionId: suscripcion.id, referencia: suscripcion.referencia, monto: suscripcion.monto, medio: "automatico", urlDePago };
}

/** La variante de transferencia: la nueva con su cobro, o la misma con el cobro pendiente del primer período que ya tenía. */
async function respuestaDeTransferencia(req: PayloadRequest, decision: Decision, datos: string): Promise<SuscripcionIniciada> {
  const { suscripcion } = decision;
  let cobroId = decision.tipo === "nueva" ? decision.cobroId : null;
  let venceEl = decision.tipo === "nueva" ? decision.venceEl : null;
  if (cobroId === null || venceEl === null) {
    const { docs } = await req.payload.find({
      collection: "cobros",
      where: { and: [{ suscripcion: { equals: suscripcion.id } }, { estado: { equals: "pendiente" } }, { medio: { equals: "transferencia" } }] },
      sort: "id",
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    });
    const cobro = docs[0];
    if (cobro === undefined || !cobro.venceEl) throw new ReglaIncumplida(MENSAJE_DE_OTRA_SUSCRIPCION);
    cobroId = cobro.id;
    venceEl = new Date(cobro.venceEl).toISOString();
  }
  return {
    suscripcionId: suscripcion.id,
    referencia: suscripcion.referencia,
    monto: suscripcion.monto,
    medio: "transferencia",
    cobroId,
    datosDeTransferencia: datos,
    venceEl,
  };
}

/** Una suscripción se descarta solo si está `pendiente`, nunca se pagó y no tiene ningún cobro aprobado. */
async function comprobarQueSeDescarta(req: PayloadRequest, s: Suscripcion): Promise<void> {
  if (s.estado !== "pendiente" || s.pagadoHasta != null) throw new ReglaIncumplida(MENSAJE_DEL_DESCARTE);
  const { totalDocs } = await req.payload.count({
    collection: "cobros",
    where: { and: [{ suscripcion: { equals: s.id } }, { or: [{ estado: { equals: "aprobado" } }, { aprobadoEn: { exists: true } }] }] },
    overrideAccess: true,
    req,
  });
  if (totalDocs > 0) throw new ReglaIncumplida(MENSAJE_DEL_DESCARTE);
}

/**
 * Cierra una suscripción `pendiente` que nadie autorizó (B3, D62): la vista previa venció o la persona se fue. Opera
 * `cobros.administrar` o el actor de sistema; solo sobre una pendiente sin ningún cobro aprobado (`Solo se descarta una suscripción
 * pendiente que nunca se pagó.`).
 *
 * Un débito que quedó `pedido` sin id se completa primero con su misma clave (D79): el proveedor pudo haberlo creado y sin su id no se
 * cancela; si esa llamada falla, no cambia nada y el error sube. Después, en una transacción: cada débito no cancelado pasa a
 * `cancelando`, el cobro pendiente de la transferencia queda `anulado`, y la suscripción pasa a `dadaDeBaja` con `terminadaEn` y
 * `motivoDeBaja: "descartada"`, así el índice parcial deja crear otra. No anota ningún suceso: nunca estuvo activa. Al final pide la
 * cancelación de cada débito; lo que no entre queda `cancelando` y lo repite la conciliación (D47). Un pago que llegue después no la
 * revive: abre `reembolsoPedido` (D43). La guarda de una transferencia informada (D63) la suma el proyecto 6.
 */
export async function descartarSuscripcionPendiente(
  req: PayloadRequest,
  suscripcionId: number,
  deps: DependenciasDeCobros = dependenciasDeCobros(req.payload),
): Promise<void> {
  await exigirQuienAdministra(req);
  const s = await leerSuscripcion(req, suscripcionId);
  await comprobarQueSeDescarta(req, s);
  if ((s.debitos ?? []).some((fila) => sinId(fila) && fila.estado !== "cancelado")) await pedirDebito(req.payload, s.id, deps);

  const ahora = deps.reloj.ahora();
  const quien = quienOpera(req);
  const paraCancelar = await conCandado(req.payload, s.referencia, async (r) => {
    const actual = await leerSuscripcion(r, suscripcionId);
    await comprobarQueSeDescarta(r, actual);
    const ids = await pasarDebitosACancelando(r, suscripcionId);

    const { docs: pendientes } = await r.payload.find({
      collection: "cobros",
      where: { and: [{ suscripcion: { equals: suscripcionId } }, { estado: { equals: "pendiente" } }] },
      depth: 0,
      overrideAccess: true,
      pagination: false,
      req: r,
    });
    for (const cobro of pendientes) {
      await r.payload.update({
        collection: "cobros",
        id: cobro.id,
        data: { estado: "anulado", historial: [...(cobro.historial ?? []), { en: ahora.toISOString(), de: "pendiente", a: "anulado", quien }] },
        depth: 0,
        overrideAccess: true,
        req: r,
      });
    }

    await r.payload.update({
      collection: "suscripciones",
      id: suscripcionId,
      data: {
        estado: "dadaDeBaja",
        terminadaEn: ahora.toISOString(),
        motivoDeBaja: "descartada",
        historial: [
          ...((await leerSuscripcion(r, suscripcionId)).historial ?? []),
          { en: ahora.toISOString(), de: "pendiente", a: "dadaDeBaja", porque: "Se descartó la suscripción pendiente.", quien },
        ],
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
    return ids;
  });

  for (const idDelDebito of paraCancelar) await cancelarDebitoAnterior(req.payload, suscripcionId, idDelDebito, deps);
}
