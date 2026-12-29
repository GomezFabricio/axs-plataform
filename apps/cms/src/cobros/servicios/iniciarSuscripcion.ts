import { PERIODICIDADES } from "@axs/cms-client/claves";
import type { ClaveDePlan, Periodicidad } from "@axs/cms-client/claves";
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
import { ErrorDelProveedor } from "../puertos";
import type { DependenciasDeCobros, PedidoDeDebito } from "../puertos";
import { MOTIVOS_DEL_DEBITO } from "../textos";
import { conCandado, tomarOtroCandado } from "./candado";
import { DebitoPidiendose, agregarDebito, cancelarDebitoAnterior, cancelarDebitoQueNoSeCreo, completarDebito, pasarDebitosACancelando } from "./debitos";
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
/** Descartar se niega con una transferencia informada y sin rechazar: Axs puede estar confirmándola (D48 del alta con vista previa). */
export const MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA = "Hay una transferencia informada esperando la confirmación.";
export const MENSAJE_DEL_PEDIDO_QUE_YA_NO_VALE = "Ese pedido de pago ya no vale: pedilo de nuevo.";
export const MENSAJE_CON_LA_BAJA_PEDIDA = "Con la baja pedida no se pide un débito: deshacé la baja primero.";
export const MENSAJE_DE_UNA_SUSCRIPCION_TERMINADA = "Esta suscripción ya terminó.";
export { MENSAJE_DE_UN_CLIENTE_BORRADO } from "../../collections/cobros/Suscripciones";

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

/** Opera quien tiene `cobros.administrar` o el actor de sistema. También lo usan los cobros únicos. */
export async function exigirQuienAdministra(req: PayloadRequest): Promise<void> {
  if (!esActorDeSistema(req.user)) await exigir(req, "cobros.administrar");
}

/** Quién queda anotado en el historial: el sistema o la persona por su id (nunca su correo). */
export function quienOpera(req: PayloadRequest): string {
  return esActorDeSistema(req.user) ? "sistema" : `usuario ${(req.user as { id?: unknown } | null)?.id ?? "desconocido"}`;
}

/** Lo que se contrata, calculado en el servidor con la lista vigente y el cupón. */
interface Condiciones {
  monto: number;
  montoSinCupon: number;
  cupon: { id: number; descuento: number; periodos: number | null } | null;
}

/** Lo que decide las condiciones de una suscripción: el plan, la periodicidad y el cupón (el alta del genérico y el a medida de Axs). */
interface PedidoDeCondiciones {
  plan: ClaveDePlan;
  periodicidad: Periodicidad;
  codigoDeCupon?: string;
  urlDeRetorno: string;
}

/** Cotiza el pedido con la lista vigente (`SinListaVigente` sube) y el cupón; un cupón que no vale da su mensaje único. */
async function cotizarElPedido(req: PayloadRequest, pedido: PedidoDeCondiciones, ahora: Date): Promise<Condiciones> {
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
function datosDeLasCondiciones(pedido: PedidoDeCondiciones, condiciones: Condiciones, correo: string) {
  return {
    plan: pedido.plan,
    periodicidad: pedido.periodicidad,
    monto: condiciones.monto,
    montoSinCupon: condiciones.montoSinCupon,
    cupon: condiciones.cupon?.id ?? null,
    descuento: condiciones.cupon?.descuento ?? null,
    periodosConDescuento: condiciones.cupon?.periodos ?? null,
    correoDelPagador: correo,
    // La que validó `urlDeRetornoPermitida`, normalizada como la lee el navegador: es lo que va a Mercado Pago como `back_url`.
    urlDeRetorno: new URL(pedido.urlDeRetorno.trim()).href,
  };
}

/**
 * El correo de quien paga, recortado y en minúsculas, si tiene forma de correo, y la dirección de vuelta, si es una de las permitidas
 * (D60). Si no, el mensaje de cada uno.
 */
function correoYRetornoDe(pedido: { correoDelPagador: string; urlDeRetorno: string }): string {
  const correo = pedido.correoDelPagador.trim().toLowerCase();
  if (correo.length > LARGO_MAXIMO_DEL_CORREO || !FORMA_DE_UN_CORREO.test(correo)) throw new ReglaIncumplida(MENSAJE_DEL_CORREO);
  if (!urlDeRetornoPermitida(pedido.urlDeRetorno, { URLS_DE_RETORNO_PERMITIDAS: process.env["URLS_DE_RETORNO_PERMITIDAS"] })) {
    throw new ReglaIncumplida(MENSAJE_DE_LA_URL_DE_RETORNO);
  }
  return correo;
}

/** Lo que decide «pedirlo dos veces» (sección 8.1): el mismo plan, la misma periodicidad y el mismo cupón. */
function mismasCondiciones(s: Suscripcion, pedido: PedidoDeCondiciones, condiciones: Condiciones): boolean {
  return s.plan === pedido.plan && s.periodicidad === pedido.periodicidad && (idDeRelacion(s.cupon) ?? null) === (condiciones.cupon?.id ?? null);
}

async function leerSuscripcion(req: PayloadRequest, id: number): Promise<Suscripcion> {
  return req.payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true, req });
}

function sinId(fila: FilaDeDebito): boolean {
  return fila.idDelDebito == null || fila.idDelDebito === "";
}

/**
 * Los 4xx que no dicen que no: un 408 (tiempo agotado), un 409 (la misma clave mientras se procesa) o un 429 (demasiados pedidos)
 * pueden llegar con el débito creado o con el pedido sin correr. Se reintentan con la misma clave, como un 5xx (ronda 2, D79).
 */
const CUATROCIENTOS_QUE_SE_REINTENTAN = [408, 409, 429];

/**
 * Un 4xx de Mercado Pago que es una negativa: dijo que no y no creó nada (nota a D74). Un corte, un 5xx, un 2xx que no sirve, un 408, un
 * 409 o un 429 no lo son. También la usan los cobros únicos, para el `POST` de su link.
 */
export function esUnaNegativa(error: unknown): boolean {
  return (
    error instanceof ErrorDelProveedor &&
    error.estadoHttp !== null &&
    error.estadoHttp >= 400 &&
    error.estadoHttp <= 499 &&
    !CUATROCIENTOS_QUE_SE_REINTENTAN.includes(error.estadoHttp)
  );
}

/** Los débitos que todavía cobran o pueden cobrar: su link sirve. Uno pausado o cancelado por Mercado Pago no (ronda 1, D79). */
const DEBITOS_CON_LINK = ["pendiente", "autorizado"];

/** Lo que se le pide al proveedor para el débito de esa fila: todo sale de la suscripción y de la fila, así un reintento manda lo mismo. */
function pedidoDe(s: Suscripcion, fila: FilaDeDebito | undefined): PedidoDeDebito {
  if (!s.correoDelPagador || !s.urlDeRetorno) throw new RangeError("La suscripción no tiene el correo de quien paga ni la dirección de vuelta.");
  return {
    referencia: s.referencia,
    monto: pesos(s.monto),
    periodicidad: s.periodicidad,
    correoDelPagador: s.correoDelPagador,
    urlDeRetorno: s.urlDeRetorno,
    motivo: MOTIVOS_DEL_DEBITO[s.periodicidad],
    ...(fila?.inicio ? { inicio: new Date(fila.inicio) } : {}),
  };
}

/**
 * La suscripción terminó: su estado guardado es uno de los terminados o tiene `terminadaEn` (o una baja cuyo período pasó). Una
 * suscripción terminada no pide ni completa ningún débito. También la usa `alPublicar`.
 */
export function suscripcionTerminada(s: Suscripcion, ahora: Date): boolean {
  return (ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA as readonly string[]).includes(s.estado) || estaTerminada(aSuscripcionParaEstado(s, false), ahora);
}

/** El servicio ya terminó: su estado guardado es uno de los terminados, o llegó su `terminadaEn` (un arrepentimiento, una baja cumplida). */
function yaTermino(s: Suscripcion, ahora: Date): boolean {
  const terminadaEn = s.terminadaEn == null ? null : new Date(s.terminadaEn);
  return (ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA as readonly string[]).includes(s.estado) || (terminadaEn !== null && ahora.getTime() >= terminadaEn.getTime());
}

/**
 * Lanza si la suscripción no puede pedir un débito: no es automática, tiene la baja pedida o ya terminó. Corre bajo el candado de la
 * suscripción, sobre lo que se releyó ahí: una baja que se confirmó entre que se deshizo otra y se pidió el débito nuevo (otra pestaña) no
 * deja un débito vigente que cobre después del fin (ronda 1 de la tarea 21). Una que ya terminó lo dice antes que la baja pedida: una
 * arrepentida después de pedir la baja no se puede deshacer, y pedirle que la deshaga la mandaba a un camino cerrado (re-revisión de la 21).
 */
function comprobarQuePideDebitos(s: Suscripcion, ahora: Date): void {
  if (s.medio !== "automatico") throw new RangeError("Solo una suscripción por débito automático pide un débito.");
  if (yaTermino(s, ahora)) throw new ReglaIncumplida(MENSAJE_DE_UNA_SUSCRIPCION_TERMINADA);
  if (s.bajaPedidaEn != null) throw new ReglaIncumplida(MENSAJE_CON_LA_BAJA_PEDIDA);
  if (suscripcionTerminada(s, ahora)) throw new RangeError("Una suscripción terminada no pide un débito.");
}

/**
 * La llamada al proveedor y el paso que la completa, fuera de toda transacción (D49, D58). Si falla, la fila queda `pedido` con su
 * intento y el reintento manda la misma clave; salvo un 4xx, en que Mercado Pago no creó nada: la fila pasa a `cancelado` sin id
 * (ronda 1, D79). En los dos casos el error sube. Si al completarla la fila ya no espera su autorización (otro pedido la reemplazó o la
 * suscripción se descartó mientras tanto), queda con su id para cancelarla y su link no se devuelve.
 */
async function pedirAlProveedor(
  payload: Payload,
  suscripcionId: number,
  referencia: string,
  intento: number,
  pedido: PedidoDeDebito,
  deps: Dependencias,
): Promise<{ idDelDebito: string; urlDePago: string }> {
  let creado;
  try {
    creado = await deps.proveedor.crearSuscripcion(pedido, `${referencia}-${intento}`);
  } catch (error: unknown) {
    if (esUnaNegativa(error)) {
      await conCandado(payload, referencia, (req) => cancelarDebitoQueNoSeCreo(req, suscripcionId, intento, deps.reloj.ahora()));
    }
    throw error;
  }
  const completo = await conCandado(payload, referencia, (req) => completarDebito(req, suscripcionId, intento, creado));
  if (!DEBITOS_CON_LINK.includes(completo.estado)) {
    // Un débito que resultó creado cuando ya no tenía que cobrar (una negativa lo había cancelado sin id): se le pide la cancelación
    // ahora, que tiene su id. No lanza; si no entra, queda `cancelando` y la repite la conciliación.
    if (completo.estado === "cancelando" && completo.idDelDebito) await cancelarDebitoAnterior(payload, suscripcionId, completo.idDelDebito, deps);
    throw new ReglaIncumplida(MENSAJE_DEL_PEDIDO_QUE_YA_NO_VALE);
  }
  return { idDelDebito: completo.idDelDebito ?? creado.id, urlDePago: completo.urlDePago ?? creado.urlDePago };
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
    comprobarQuePideDebitos(antes, deps.reloj.ahora());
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
    return { intento, pedido: pedidoDe(s, (s.debitos ?? []).find((una) => una.intento === intento)), anterior };
  });

  // Confirmado: el anterior ya no es vigente. Su cancelación no lanza; si no entra, queda `cancelando` y la repite la conciliación.
  if (preparado.anterior?.idDelDebito) await cancelarDebitoAnterior(payload, suscripcionId, preparado.anterior.idDelDebito, deps);

  return pedirAlProveedor(payload, suscripcionId, referencia, preparado.intento, preparado.pedido, deps);
}

/**
 * Pide un débito para la suscripción (D47, D58): agrega uno `pedido` a `debitos` y lo confirma, llama al proveedor con la clave
 * `<referencia>-<intento>` fuera de toda transacción y completa el débito con su id y su link. Un corte lo deja `pedido` y llamarla de
 * nuevo reusa el intento (la misma clave); un 4xx lo deja `cancelado` (Mercado Pago no creó nada). El débito nuevo es el vigente y el
 * anterior pasa a `cancelando` con su cancelación pedida; con `vigenteAlAutorizar`, el nuevo espera a que la clienta lo autorice y el
 * vigente sigue cobrando. El monto, la periodicidad, el correo y la dirección de vuelta salen de la suscripción. La usan esta tarea, la
 * 15 al publicar, la 20 al cambiar el medio de pago y la 21 al deshacer la baja. Para completar un débito cortado, sin pedir otro, es
 * `completarDebitoCortado`.
 */
export async function pedirDebito(
  payload: Payload,
  suscripcionId: number,
  deps: Dependencias,
  opciones: OpcionesDePedirDebito = {},
): Promise<{ idDelDebito: string; urlDePago: string }> {
  return pedirDebitoCon(payload, suscripcionId, deps, opciones);
}

/**
 * Solo completa (ronda 1 de la revisión, D79): bajo el candado de la suscripción relee sus débitos. Si alguno sigue sin id y sin cancelar
 * (un corte), lo vuelve a pedir con su propio intento, o sea con la misma clave, y lo completa. Si no queda ninguno así, porque otro
 * pedido ya lo completó, no agrega ni cancela nada: devuelve el débito vigente si su link sirve (pendiente o autorizado), o nulo. Sobre
 * una suscripción terminada no hace nada y devuelve nulo (ronda 1 de la tarea 15). La
 * decisión se toma adentro del candado, nunca con una lectura de afuera: así dos pedidos cruzados no crean un débito de más. La usan
 * `iniciarSuscripcion`, `descartarSuscripcionPendiente` y la conciliación (tarea 19).
 */
export async function completarDebitoCortado(
  payload: Payload,
  suscripcionId: number,
  deps: Dependencias,
): Promise<{ idDelDebito: string; urlDePago: string } | null> {
  return completarOReservar(payload, suscripcionId, deps, false);
}

/**
 * Lo de `completarDebitoCortado`, y con `reservar`, si no hay ningún cortado ni un vigente que sirva, agrega en esa misma transacción el
 * intento siguiente como vigente (el anterior pasa a `cancelando` y se le pide la cancelación después de confirmar) y lo pide. Decidir y
 * agregar bajo el mismo candado hace que dos pedidos iguales a la vez creen un solo débito: el segundo encuentra el que agregó el primero,
 * cortado o ya completado (ronda 2, D79). `pedirDebito` no cambia: las tareas 15, 20 y 21 necesitan que siempre agregue.
 */
async function completarOReservar(
  payload: Payload,
  suscripcionId: number,
  deps: Dependencias,
  reservar: boolean,
  inicio?: Date,
): Promise<{ idDelDebito: string; urlDePago: string } | null> {
  const { referencia } = await payload.findByID({ collection: "suscripciones", id: suscripcionId, depth: 0, overrideAccess: true, select: { referencia: true } });

  type Preparado =
    | { listo: { idDelDebito: string; urlDePago: string } | null }
    | { intento: number; pedido: PedidoDeDebito; anterior: FilaDeDebito | null };
  const preparado = await conCandado(payload, referencia, async (req): Promise<Preparado> => {
    const s = await leerSuscripcion(req, suscripcionId);
    // Una suscripción terminada (un descarte, una baja) no pide ni completa nada: ni la publicación ni la conciliación le crean un débito
    // vivo en Mercado Pago (ronda 1 de la revisión de la tarea 15).
    if (suscripcionTerminada(s, deps.reloj.ahora())) return { listo: null };
    const filas = s.debitos ?? [];
    const cortada = filas.find((fila) => sinId(fila) && fila.estado !== "cancelado");
    if (cortada !== undefined) {
      if (s.medio !== "automatico") throw new RangeError("Solo una suscripción por débito automático pide un débito.");
      return { intento: cortada.intento, pedido: pedidoDe(s, cortada), anterior: null };
    }
    const vigente = filas.find((fila) => fila.vigente === true && !sinId(fila) && DEBITOS_CON_LINK.includes(fila.estado) && Boolean(fila.urlDePago));
    if (vigente !== undefined) return { listo: { idDelDebito: vigente.idDelDebito!, urlDePago: vigente.urlDePago! } };
    if (!reservar) return { listo: null };

    comprobarQuePideDebitos(s, deps.reloj.ahora());
    const intento = filas.reduce((mayor, fila) => Math.max(mayor, fila.intento), 0) + 1;
    const anterior = await agregarDebito(req, suscripcionId, { intento, vigente: true, ...(inicio === undefined ? {} : { inicio }) });
    const releida = await leerSuscripcion(req, suscripcionId);
    return { intento, pedido: pedidoDe(releida, (releida.debitos ?? []).find((una) => una.intento === intento)), anterior };
  });
  if ("listo" in preparado) return preparado.listo;

  if (preparado.anterior?.idDelDebito) await cancelarDebitoAnterior(payload, suscripcionId, preparado.anterior.idDelDebito, deps);
  return pedirAlProveedor(payload, suscripcionId, referencia, preparado.intento, preparado.pedido, deps);
}

/**
 * «Pagar ahora» desde el panel (tarea 20, ronda 1): lo de `completarOReservar` con la reserva, todo bajo el candado de la suscripción.
 * Devuelve el débito vigente si su link sirve, o completa el que se cortó con su clave; si no queda ninguno (Mercado Pago lo pausó o lo
 * canceló), agrega el intento siguiente como vigente con ese `inicio` y lo pide. Dos pedidos a la vez piden un solo débito: el segundo
 * encuentra el que reservó el primero.
 */
export async function completarOReservarDebito(
  payload: Payload,
  suscripcionId: number,
  deps: Dependencias,
  opciones: { inicio: Date },
): Promise<{ idDelDebito: string; urlDePago: string }> {
  const pedido = await completarOReservar(payload, suscripcionId, deps, true, opciones.inicio);
  if (pedido === null) throw new ReglaIncumplida(MENSAJE_DEL_PEDIDO_QUE_YA_NO_VALE);
  return pedido;
}

/**
 * «Cambiar el medio de pago» (sección 8.5, D34, D47; tarea 20, ronda 1): decide y reserva bajo el candado de la suscripción. Si ya hay un
 * débito nuevo esperando la autorización, devuelve su link; si hay uno sin id (un corte, el del cambio o cualquiera), lo completa con su
 * misma clave antes; si no, agrega el intento siguiente **no vigente** con ese `inicio` y lo pide: el vigente sigue cobrando hasta que la
 * clienta autorice el nuevo. Dos pedidos a la vez piden un solo débito nuevo.
 */
export async function pedirDebitoParaCambiarElMedio(
  payload: Payload,
  suscripcionId: number,
  deps: Dependencias,
  inicio: Date,
): Promise<{ idDelDebito: string; urlDePago: string }> {
  const { referencia } = await payload.findByID({ collection: "suscripciones", id: suscripcionId, depth: 0, overrideAccess: true, select: { referencia: true } });

  type Preparado = { listo: { idDelDebito: string; urlDePago: string } } | { intento: number; pedido: PedidoDeDebito; esElCambio: boolean };
  // Una vuelta para completar un débito cortado que no es el del cambio (el vigente), y otra para reservar el cambio.
  for (let vuelta = 0; vuelta < 2; vuelta += 1) {
    const preparado = await conCandado(payload, referencia, async (req): Promise<Preparado> => {
      const s = await leerSuscripcion(req, suscripcionId);
      comprobarQuePideDebitos(s, deps.reloj.ahora());
      const filas = s.debitos ?? [];
      const cortada = filas.find((fila) => sinId(fila) && fila.estado !== "cancelado");
      if (cortada !== undefined) return { intento: cortada.intento, pedido: pedidoDe(s, cortada), esElCambio: cortada.vigente !== true };
      const esperando = filas.find((fila) => fila.vigente !== true && fila.estado === "pendiente" && !sinId(fila) && Boolean(fila.urlDePago));
      if (esperando !== undefined) return { listo: { idDelDebito: esperando.idDelDebito!, urlDePago: esperando.urlDePago! } };
      const intento = filas.reduce((mayor, fila) => Math.max(mayor, fila.intento), 0) + 1;
      await agregarDebito(req, suscripcionId, { intento, vigente: false, inicio });
      const releida = await leerSuscripcion(req, suscripcionId);
      return { intento, pedido: pedidoDe(releida, (releida.debitos ?? []).find((una) => una.intento === intento)), esElCambio: true };
    });
    if ("listo" in preparado) return preparado.listo;
    const pedido = await pedirAlProveedor(payload, suscripcionId, referencia, preparado.intento, preparado.pedido, deps);
    if (preparado.esElCambio) return pedido;
  }
  throw new RangeError("El débito del cambio de medio no se pudo reservar.");
}

interface Decision {
  tipo: "nueva" | "misma" | "otrasCondiciones";
  suscripcion: Suscripcion;
  /** Por transferencia: el cobro pendiente del primer período que se devuelve. */
  transferencia?: { cobroId: number; venceEl: string };
}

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
  const correo = correoYRetornoDe(pedido);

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
      if (mismasCondiciones(releida, pedido, condiciones)) {
        if (pedido.medio === "automatico") return { tipo: "misma", suscripcion: releida };
        return { tipo: "misma", suscripcion: releida, transferencia: await cobroDelPrimerPeriodo(r, releida, ahora, quien) };
      }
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
      return { tipo: "nueva", suscripcion };
    }
    return { tipo: "nueva", suscripcion, transferencia: await crearCobroDeTransferencia(r, suscripcion, ahora, quien) };
  });

  const { suscripcion } = decision;
  if (decision.transferencia !== undefined) {
    return {
      suscripcionId: suscripcion.id,
      referencia: suscripcion.referencia,
      monto: suscripcion.monto,
      medio: "transferencia",
      cobroId: decision.transferencia.cobroId,
      datosDeTransferencia: datos!,
      venceEl: decision.transferencia.venceEl,
    };
  }

  if (decision.tipo === "otrasCondiciones") {
    // Lo que se hubiera cortado con las condiciones de antes se completa primero, con su clave: si no, quedaría un débito vivo en
    // Mercado Pago sin id, que nadie puede cancelar. La decisión de completar se toma bajo el candado (`completarDebitoCortado`). Un 4xx ya
    // lo dejó cancelado: no hay nada que completar y se sigue.
    try {
      await completarDebitoCortado(req.payload, suscripcion.id, deps);
    } catch (error: unknown) {
      if (!esUnaNegativa(error)) throw error;
    }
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

  // La nueva, o la misma: se completa el débito cortado si lo hay (con su clave, bajo el candado), o se devuelve el vigente si su link
  // sirve. Sin ninguno que sirva (Mercado Pago lo pausó o lo canceló, o un 4xx lo dejó cancelado) se agrega uno nuevo en ese mismo
  // candado y se pide.
  const reservado = await completarOReservar(req.payload, suscripcion.id, deps, true);
  if (reservado === null) throw new RangeError("Pedir un débito de reserva no devolvió ninguno.");
  const { urlDePago } = reservado;
  return { suscripcionId: suscripcion.id, referencia: suscripcion.referencia, monto: suscripcion.monto, medio: "automatico", urlDePago };
}

export interface PedidoDeSuscripcionAMedida {
  clientaId: number;
  periodicidad: Periodicidad;
  medio: "automatico" | "transferencia";
  codigoDeCupon?: string;
  correoDelPagador: string;
  /** https y debajo de una de las `URLS_DE_RETORNO_PERMITIDAS` (D60). */
  urlDeRetorno: string;
}

export interface SuscripcionAMedidaCreada {
  suscripcionId: number;
  referencia: string;
  monto: number;
  medio: "automatico" | "transferencia";
}

const PORQUE_DEL_PLAN_A_MEDIDA = "Axs dio de alta el plan a medida: el servicio empieza cuando el sitio se publica por primera vez.";

/**
 * Da de alta la suscripción de un cliente al plan a medida (sección 8.2, D20): la crea Axs desde su panel, `pendiente`, con el monto de la
 * lista vigente y el cupón, y con el correo de quien paga y la dirección de vuelta (D79, D80): con ellos `alPublicar` pide el débito (o crea
 * el primer cobro por transferencia) cuando el sitio se publica por primera vez, y Axs cobra el diseño. Hasta entonces no pide nada al
 * proveedor ni crea ningún cobro. Opera quien tiene `cobros.administrar` o el actor de sistema.
 *
 * Pedirla otra vez con las mismas condiciones, sobre la misma pendiente que todavía no empezó, devuelve esa; con cualquier otra
 * suscripción viva, `Este cliente ya tiene una suscripción.`.
 */
export async function iniciarSuscripcionAMedida(
  req: PayloadRequest,
  pedido: PedidoDeSuscripcionAMedida,
  deps: Pick<DependenciasDeCobros, "reloj"> = dependenciasDeCobros(req.payload),
): Promise<SuscripcionAMedidaCreada> {
  await exigirQuienAdministra(req);
  if (!PERIODICIDADES.includes(pedido.periodicidad) || !MEDIOS_QUE_SE_INICIAN.includes(pedido.medio)) {
    throw new RangeError("El pedido de suscripción no tiene una periodicidad o un medio conocidos.");
  }
  const correo = correoYRetornoDe(pedido);
  const condicionesDelPedido = { ...pedido, plan: "aMedida" as const };
  const ahora = deps.reloj.ahora();
  const condiciones = await cotizarElPedido(req, condicionesDelPedido, ahora);
  if (pedido.medio === "transferencia" && (await datosDeTransferencia(req)) === null) throw new ReglaIncumplida(MENSAJE_SIN_TRANSFERENCIA);
  const quien = quienOpera(req);

  const suscripcion = await conCandado(req.payload, `alta:${pedido.clientaId}`, async (r): Promise<Suscripcion> => {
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
      const igual =
        viva.estado === "pendiente" &&
        viva.inicioDelServicio == null &&
        viva.pagadoHasta == null &&
        viva.medio === pedido.medio &&
        mismasCondiciones(viva, condicionesDelPedido, condiciones);
      if (igual) return viva;
      throw new ReglaIncumplida(MENSAJE_DE_OTRA_SUSCRIPCION);
    }
    return r.payload.create({
      collection: "suscripciones",
      data: {
        clienta: pedido.clientaId,
        medio: pedido.medio,
        estado: "pendiente",
        referencia: nuevaReferencia(),
        ...datosDeLasCondiciones(condicionesDelPedido, condiciones, correo),
        historial: [{ en: ahora.toISOString(), a: "pendiente", porque: PORQUE_DEL_PLAN_A_MEDIDA, quien }],
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  });
  return { suscripcionId: suscripcion.id, referencia: suscripcion.referencia, monto: suscripcion.monto, medio: pedido.medio };
}

/**
 * Crea el cobro `pendiente` del primer período por transferencia, que vence a las `horasDeUnLinkDePago` (sección 8.3). Escribe con la
 * petición de quien llama, en su transacción, que tiene que operar como el sistema. También la usa la primera publicación de un sitio a
 * medida por transferencia (`alPublicar`).
 */
export async function crearCobroDeTransferencia(r: PayloadRequest, s: Suscripcion, ahora: Date, quien: string): Promise<{ cobroId: number; venceEl: string }> {
  const { horasDeUnLinkDePago } = await diasDeCobros(r);
  const venceEl = new Date(ahora.getTime() + horasDeUnLinkDePago * MS_DE_UNA_HORA).toISOString();
  const cobro = await r.payload.create({
    collection: "cobros",
    data: {
      clienta: idDeRelacion(s.clienta)!,
      suscripcion: s.id,
      concepto: "periodo",
      monto: s.monto,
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
  return { cobroId: cobro.id, venceEl };
}

/**
 * «Pedirla igual» por transferencia (ronda 1, D79): el cobro pendiente del primer período si todavía se puede pagar (su plazo no pasó) o
 * si la transferencia ya se informó (espera a que Axs la confirme). Si el plazo pasó sin informar nada, ese cobro queda `anulado` y se
 * crea otro con un plazo nuevo, así el alta nunca muestra un plazo vencido. Sin ningún cobro pendiente, también se crea otro.
 */
async function cobroDelPrimerPeriodo(r: PayloadRequest, s: Suscripcion, ahora: Date, quien: string): Promise<{ cobroId: number; venceEl: string }> {
  const { docs } = await r.payload.find({
    collection: "cobros",
    where: { and: [{ suscripcion: { equals: s.id } }, { estado: { equals: "pendiente" } }, { medio: { equals: "transferencia" } }] },
    sort: "id",
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req: r,
  });
  const cobro = docs[0];
  if (cobro !== undefined && cobro.venceEl) {
    const informada = cobro.transferencia?.informadaEn != null;
    if (informada || Date.parse(cobro.venceEl) > ahora.getTime()) return { cobroId: cobro.id, venceEl: new Date(cobro.venceEl).toISOString() };
  }
  if (cobro !== undefined) {
    await r.payload.update({
      collection: "cobros",
      id: cobro.id,
      data: { estado: "anulado", historial: [...(cobro.historial ?? []), { en: ahora.toISOString(), de: "pendiente", a: "anulado", quien }] },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  }
  return crearCobroDeTransferencia(r, s, ahora, quien);
}

/**
 * Una suscripción se descarta solo si está `pendiente`, nunca se pagó, no tiene ningún cobro aprobado y ninguna transferencia
 * informada que siga esperando (un cobro de transferencia `pendiente` con `informadaEn`: una rechazada queda `rechazado` y no cuenta).
 */
async function comprobarQueSeDescarta(req: PayloadRequest, s: Suscripcion): Promise<void> {
  if (s.estado !== "pendiente" || s.pagadoHasta != null) throw new ReglaIncumplida(MENSAJE_DEL_DESCARTE);
  const { totalDocs } = await req.payload.count({
    collection: "cobros",
    where: { and: [{ suscripcion: { equals: s.id } }, { or: [{ estado: { equals: "aprobado" } }, { aprobadoEn: { exists: true } }] }] },
    overrideAccess: true,
    req,
  });
  if (totalDocs > 0) throw new ReglaIncumplida(MENSAJE_DEL_DESCARTE);
  const informadas = await req.payload.count({
    collection: "cobros",
    where: {
      and: [
        { suscripcion: { equals: s.id } },
        { medio: { equals: "transferencia" } },
        { estado: { equals: "pendiente" } },
        { "transferencia.informadaEn": { exists: true } },
      ],
    },
    overrideAccess: true,
    req,
  });
  if (informadas.totalDocs > 0) throw new ReglaIncumplida(MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA);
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
 * revive: abre `reembolsoPedido` (D43). Una transferencia informada y sin rechazar también la frena (`MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA`).
 */
export async function descartarSuscripcionPendiente(
  req: PayloadRequest,
  suscripcionId: number,
  deps: DependenciasDeCobros = dependenciasDeCobros(req.payload),
): Promise<void> {
  await exigirQuienAdministra(req);
  const s = await leerSuscripcion(req, suscripcionId);
  await comprobarQueSeDescarta(req, s);
  const quien = quienOpera(req);

  // Bajo el candado no puede quedar ningún débito pidiéndose sin id (`pasarDebitosACancelando` lanza `DebitoPidiendose`): si otro pedido
  // agregó uno después de completar, se completa de nuevo con su misma clave y se vuelve a probar (ronda 1, D79).
  for (let vuelta = 1; ; vuelta += 1) {
    try {
      await completarDebitoCortado(req.payload, s.id, deps);
    } catch (error: unknown) {
      // Un 4xx dejó ese débito cancelado: Mercado Pago no creó nada y no hay nada que cancelar. Otro error sube sin cambiar nada.
      if (!esUnaNegativa(error)) throw error;
    }
    try {
      return await descartarConCandado(req.payload, s, quien, deps);
    } catch (error: unknown) {
      if (!(error instanceof DebitoPidiendose) || vuelta >= VUELTAS_DEL_DESCARTE) throw error;
    }
  }
}

/** Cuántas veces descartar vuelve a completar un débito que otro pedido agregó mientras tanto, antes de rendirse. */
const VUELTAS_DEL_DESCARTE = 3;

/** El paso del descarte bajo el candado de la suscripción, y después las cancelaciones en el proveedor. */
async function descartarConCandado(payload: Payload, s: Suscripcion, quien: string, deps: Dependencias): Promise<void> {
  const suscripcionId = s.id;
  const ahora = deps.reloj.ahora();
  const paraCancelar = await conCandado(payload, s.referencia, async (r) => {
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

  for (const idDelDebito of paraCancelar) await cancelarDebitoAnterior(payload, suscripcionId, idDelDebito, deps);
}
