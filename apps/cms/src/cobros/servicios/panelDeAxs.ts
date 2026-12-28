import { CLAVES_DE_PLAN, PERIODICIDADES, type ClaveDePlan, type Periodicidad } from "@axs/cms-client/claves";
import type { Payload, PayloadRequest } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import type { RevisionDeCobro, Suscripcion } from "../../payload-types";
import { exigir } from "../../permisos/acceso";
import { esActorDeSistema } from "../../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import { RUTA_DE_SUSCRIPCION } from "../../panel/rutas";
import { tienePeriodicidadQueNoSeAplica } from "../dominio/estados";
import { dependenciasDeCobros } from "../proveedor";
import type { DependenciasDeCobros } from "../puertos";
import { anularTransferenciasSinInformar, cerrarConLosDebitos } from "./baja";
import { conCandado, tomarOtroCandado } from "./candado";
import { datosDeUnaCortesia, motivoDeLaCortesia, planDeLaClienta } from "./cortesia";
import { pasarDebitosACancelando } from "./debitos";
import {
  exigirQuienAdministra,
  iniciarSuscripcion,
  iniciarSuscripcionAMedida,
  MENSAJE_DE_OTRA_SUSCRIPCION,
  quienOpera,
  suscripcionTerminada,
  urlDeRetornoPermitida,
} from "./iniciarSuscripcion";
import type { EntornoDelRetorno, SuscripcionAMedidaCreada, SuscripcionIniciada } from "./iniciarSuscripcion";

/**
 * Las acciones del panel de Axs sobre los cobros (diseño de suscripciones y cobros, sección 12): crear la suscripción de un cliente, pasarla
 * a cortesía, programar un cambio de plan, anotar la factura de un cobro, marcar hecho un reembolso y resolver una revisión. Cada una exige
 * su permiso (`cobros.administrar`, o `cobros.confirmarTransferencias` para el reembolso) y escribe como sistema por los mismos servicios
 * y reglas que el resto de cobros: ninguna persona escribe `suscripciones`, `cobros` ni `revisiones-de-cobros` directo.
 *
 * Ninguna mueve dinero: el reembolso lo hace una persona en Mercado Pago, y esto solo deja anotado que se hizo (sección 14, D14).
 */

export const MENSAJE_DE_UNA_CORTESIA_QUE_YA_ES = "Este cliente ya tiene una cortesía.";
export const MENSAJE_DE_UNA_TRANSFERENCIA_QUE_ESPERA = "Hay una transferencia informada sin confirmar: confirmala o rechazala antes.";
export const MENSAJE_DE_LA_CORTESIA_CON_LA_BAJA = "Con la baja pedida no se pasa a cortesía: deshacé la baja primero.";
export const MENSAJE_DEL_MISMO_PLAN = "La suscripción ya tiene ese plan y esa periodicidad.";
export const MENSAJE_DE_LA_PERIODICIDAD_DEL_DEBITO =
  "Con débito automático la periodicidad no se cambia: el débito cobra con la suya y hace falta pedir uno nuevo.";
export const MENSAJE_DEL_PLAN_DE_UNA_CORTESIA = "Una cortesía no cambia de plan: no cobra.";
export const MENSAJE_SIN_CAMBIO_PEDIDO = "No hay un cambio de plan pedido.";
export const MENSAJE_DE_LA_FACTURA = "Escribí los datos de la factura, en hasta 300 caracteres.";
export const MENSAJE_DE_LA_NOTA = "Escribí una nota de lo que hiciste, en hasta 300 caracteres.";
export const MENSAJE_DE_UNA_REVISION_RESUELTA = "Esta revisión ya está resuelta.";
export const MENSAJE_DE_UNA_REVISION_QUE_NO_EXISTE = "Esa revisión no existe.";
export const MENSAJE_DEL_REEMBOLSO_POR_SU_BOTON = "Un reembolso se marca hecho con «Reembolso hecho», después de devolverlo en Mercado Pago.";
export const MENSAJE_SOLO_UN_REEMBOLSO = "Solo una revisión de un reembolso pedido se marca como reembolso hecho.";
export const MENSAJE_DEL_SISTEMA_QUE_NO_REEMBOLSA = "Un reembolso lo marca hecho una persona de Axs.";

/** Lo que entra en un texto del panel de Axs: la factura y la nota de una revisión. */
export const LARGO_MAXIMO_DE_UN_TEXTO_DE_AXS = 300;

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "reloj">;

/** `cambioPendiente` sin ningún cambio pedido. */
const SIN_CAMBIO_PEDIDO = { plan: null, periodicidad: null, pedidoEn: null, pedidoPor: null };

function textoDeHasta300(texto: string, mensaje: string): string {
  const limpio = texto.trim();
  if (limpio === "" || limpio.length > LARGO_MAXIMO_DE_UN_TEXTO_DE_AXS) throw new ReglaIncumplida(mensaje);
  return limpio;
}

async function leerSuscripcion(req: PayloadRequest, id: number): Promise<Suscripcion> {
  return req.payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true, req });
}

/** La suscripción viva del cliente (ni dada de baja ni borrada), o nula. */
async function suscripcionVivaDe(req: PayloadRequest, clientaId: number): Promise<Suscripcion | null> {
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
 * La dirección de vuelta de un pago que pide Axs: la suscripción del cliente en el panel (`/admin/suscripcion`), donde la clienta ve si
 * Mercado Pago ya confirmó, si está permitida (D60). Si no (un CMS sin https, como el de desarrollo), la primera de
 * `URLS_DE_RETORNO_PERMITIDAS`, que según D60 es la del panel. Nunca llega del pedido. Sin ninguna permitida, el alta la rechaza con su
 * mensaje.
 */
export function urlDeRetornoDelPanel(payload: Pick<Payload, "config">, entorno: EntornoDelRetorno = { URLS_DE_RETORNO_PERMITIDAS: process.env["URLS_DE_RETORNO_PERMITIDAS"] }): string {
  const delPanel = new URL(`${payload.config.routes.admin.replace(/\/+$/, "")}${RUTA_DE_SUSCRIPCION}`, payload.config.serverURL).href;
  if (urlDeRetornoPermitida(delPanel, entorno)) return delPanel;
  const primera = (entorno.URLS_DE_RETORNO_PERMITIDAS ?? "").split(",").map((una) => una.trim()).find((una) => una !== "");
  return primera ?? delPanel;
}

export interface PedidoDeSuscripcionDeAxs {
  clientaId: number;
  plan: ClaveDePlan;
  periodicidad: Periodicidad;
  medio: "automatico" | "transferencia";
  codigoDeCupon?: string;
  correoDelPagador: string;
}

/**
 * Axs crea la suscripción de un cliente desde su panel (sección 12): el plan, la periodicidad, el medio, el cupón y el correo de quien
 * paga. El genérico pasa por el alta de la tarea 14 (`iniciarSuscripcion`) y devuelve el link del débito, o los datos para transferir, que
 * Axs le manda al cliente; el a medida queda `pendiente` hasta la primera publicación del sitio (`iniciarSuscripcionAMedida`). La
 * dirección de vuelta no llega del pedido: es la del panel. Opera quien tiene `cobros.administrar`.
 */
export async function crearSuscripcionDeAxs(
  req: PayloadRequest,
  pedido: PedidoDeSuscripcionDeAxs,
  deps: DependenciasDeCobros = dependenciasDeCobros(req.payload),
): Promise<SuscripcionIniciada | SuscripcionAMedidaCreada> {
  await exigir(req, "cobros.administrar");
  const { plan, ...resto } = pedido;
  const urlDeRetorno = urlDeRetornoDelPanel(req.payload);
  if (plan === "aMedida") return iniciarSuscripcionAMedida(req, { ...resto, urlDeRetorno }, deps);
  return iniciarSuscripcion(req, { ...resto, plan: "generico", urlDeRetorno }, deps);
}

const PORQUE_DE_LA_CORTESIA = "Pasó a cortesía: {{motivo}}";

const CONCEPTOS_DE_UN_COBRO_UNICO = ["diseno", "mitadDelDiseno", "extra"] as const;

/**
 * La cortesía cubre el diseño (sección 8.6, D66) y no cobra extras: anula, en la transacción de quien llama, los cobros del diseño y de los
 * extras del cliente que siguen pendientes (no tienen suscripción, D80 (5), así que la conversión no los ve por ella). Toma el candado de
 * cada uno antes de releerlo, como un pago que entra (G7). Uno por transferencia informada que espera la confirmación se niega: primero se
 * confirma o se rechaza. Un pago que llegue después por el link de uno anulado no cambia nada y abre `reembolsoPedido`.
 */
async function anularLosCobrosUnicos(r: PayloadRequest, clientaId: number, ahora: Date, quien: string): Promise<void> {
  const { docs } = await r.payload.find({
    collection: "cobros",
    where: {
      and: [
        { clienta: { equals: clientaId } },
        { suscripcion: { exists: false } },
        { concepto: { in: [...CONCEPTOS_DE_UN_COBRO_UNICO] } },
        { estado: { equals: "pendiente" } },
      ],
    },
    sort: "id",
    pagination: false,
    depth: 0,
    select: { referencia: true },
    overrideAccess: true,
    req: r,
  });
  for (const { referencia } of docs) await tomarOtroCandado(r, referencia);
  const pendientes = [];
  for (const { id } of docs) {
    const cobro = await r.payload.findByID({ collection: "cobros", id, depth: 0, overrideAccess: true, req: r });
    if (cobro.estado !== "pendiente") continue;
    if (cobro.medio === "transferencia" && cobro.transferencia?.informadaEn != null) throw new ReglaIncumplida(MENSAJE_DE_UNA_TRANSFERENCIA_QUE_ESPERA);
    pendientes.push(cobro);
  }
  for (const cobro of pendientes) {
    await r.payload.update({
      collection: "cobros",
      id: cobro.id,
      data: { estado: "anulado", historial: [...(cobro.historial ?? []), { en: ahora.toISOString(), de: "pendiente", a: "anulado", fuente: "panel", quien }] },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  }
}

/**
 * Le da una cortesía a un cliente sin suscripción viva, bajo el candado de su alta (el de `iniciarSuscripcion`): dos pedidos a la vez no
 * chocan con el índice de una sola viva, y el diseño o los extras pendientes se anulan en la misma transacción.
 */
async function darLaCortesia(req: PayloadRequest, clientaId: number, motivo: string, quien: string, deps: Pick<DependenciasDeCobros, "reloj">): Promise<{ suscripcionId: number }> {
  const plan = await planDeLaClienta(req, clientaId);
  return conCandado(req.payload, `alta:${clientaId}`, async (r) => {
    await r.payload.findByID({ collection: "clientas", id: clientaId, depth: 0, select: {}, overrideAccess: true, req: r });
    if ((await suscripcionVivaDe(r, clientaId)) !== null) throw new ReglaIncumplida(MENSAJE_DE_OTRA_SUSCRIPCION);
    const ahora = deps.reloj.ahora();
    await anularLosCobrosUnicos(r, clientaId, ahora, quien);
    const creada = await r.payload.create({
      collection: "suscripciones",
      data: datosDeUnaCortesia(clientaId, plan, motivo, quien, ahora),
      depth: 0,
      overrideAccess: true,
      req: r,
    });
    return { suscripcionId: creada.id };
  });
}

/**
 * Pasa a cortesía al cliente (sección 8.6, D18): sin suscripción viva, le da una; con una que cobra, la convierte en el
 * lugar: el medio pasa a `cortesia` con su motivo, el monto a cero, el cupón y el cambio de plan pedido se van, y el estado a `activa`,
 * con su entrada en el historial. Antes, como la baja, completa el débito cortado, pasa cada débito a `cancelando` y pide su cancelación
 * después de confirmar (D47, D49); y anula los cobros por transferencia que nadie informó. En los dos casos anula el diseño y los extras
 * pendientes del cliente (D89 ronda 1): la cortesía cubre el diseño.
 *
 * Se niega con una cortesía que ya lo es, con la baja pedida, con la suscripción terminada y con una transferencia informada que espera
 * la confirmación (primero se confirma o se rechaza). El motivo, de 5 a 200 caracteres, es obligatorio. Opera quien tiene
 * `cobros.administrar`.
 */
export async function pasarACortesia(
  req: PayloadRequest,
  clientaId: number,
  motivo: string,
  deps: Dependencias = dependenciasDeCobros(req.payload),
): Promise<{ suscripcionId: number }> {
  await exigirQuienAdministra(req);
  const limpio = motivoDeLaCortesia(motivo);
  const quien = quienOpera(req);
  const viva = await suscripcionVivaDe(req, clientaId);
  if (viva === null) return darLaCortesia(req, clientaId, limpio, quien, deps);

  const comprobar = (s: Suscripcion, ahora: Date): void => {
    if (s.medio === "cortesia") throw new ReglaIncumplida(MENSAJE_DE_UNA_CORTESIA_QUE_YA_ES);
    if (s.bajaPedidaEn != null && !suscripcionTerminada(s, ahora)) throw new ReglaIncumplida(MENSAJE_DE_LA_CORTESIA_CON_LA_BAJA);
    if (suscripcionTerminada(s, ahora)) throw new ReglaIncumplida("Esta suscripción ya terminó.");
  };
  comprobar(viva, deps.reloj.ahora());

  return cerrarConLosDebitos(req.payload, viva, deps, async (r) => {
    const actual = await leerSuscripcion(r, viva.id);
    const ahora = deps.reloj.ahora();
    comprobar(actual, ahora);
    const { totalDocs: esperando } = await r.payload.count({
      collection: "cobros",
      where: {
        and: [
          { suscripcion: { equals: actual.id } },
          { estado: { equals: "pendiente" } },
          { medio: { equals: "transferencia" } },
          { "transferencia.informadaEn": { exists: true } },
        ],
      },
      overrideAccess: true,
      req: r,
    });
    if (esperando > 0) throw new ReglaIncumplida(MENSAJE_DE_UNA_TRANSFERENCIA_QUE_ESPERA);

    await anularLosCobrosUnicos(r, clientaId, ahora, quien);
    const paraCancelar = await pasarDebitosACancelando(r, actual.id);
    await anularTransferenciasSinInformar(r, actual.id, ahora, quien);
    await r.payload.update({
      collection: "suscripciones",
      id: actual.id,
      data: {
        medio: "cortesia",
        motivoDeCortesia: limpio,
        estado: "activa",
        monto: 0,
        montoSinCupon: 0,
        cupon: null,
        descuento: null,
        periodosConDescuento: null,
        cambioPendiente: SIN_CAMBIO_PEDIDO,
        historial: [
          ...(actual.historial ?? []),
          { en: ahora.toISOString(), de: actual.estado, a: "activa", porque: PORQUE_DE_LA_CORTESIA.replace("{{motivo}}", limpio), quien },
        ],
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
    return { paraCancelar, valor: { suscripcionId: actual.id } };
  });
}

const ETIQUETAS_DE_PLAN: Record<ClaveDePlan, string> = { generico: "genérico", aMedida: "a medida" };
const ETIQUETAS_DE_PERIODICIDAD: Record<Periodicidad, string> = { mensual: "mensual", anual: "anual" };
const PORQUE_DEL_CAMBIO_PEDIDO = "Se pidió pasar al plan {{plan}}, {{periodicidad}}, desde el período siguiente.";
const PORQUE_DEL_CAMBIO_CANCELADO = "Se canceló el cambio de plan pedido.";

/**
 * Programa un cambio de plan o de periodicidad (sección 12, D21, M12): queda en `cambioPendiente`, con quién y cuándo, y vale desde el
 * período siguiente: lo aplica `cobros:avanzar` en la ventana de la renovación, con el precio de la lista vigente. **No cambia nada en el
 * momento:** ni el plan, ni la periodicidad, ni el monto. Deja su entrada en el historial.
 *
 * Con débito automático la periodicidad no se cambia (sección 8.5, D83): el débito cobra con la suya. Se niega también en una cortesía,
 * en una suscripción terminada o con la baja pedida, y si lo pedido es lo que ya tiene. Opera quien tiene `cobros.administrar`.
 */
export async function programarCambioDePlan(
  req: PayloadRequest,
  id: number,
  pedido: { plan: ClaveDePlan; periodicidad: Periodicidad },
  deps: Pick<DependenciasDeCobros, "reloj"> = dependenciasDeCobros(req.payload),
): Promise<void> {
  const persona = await exigir(req, "cobros.administrar");
  if (!CLAVES_DE_PLAN.includes(pedido.plan) || !PERIODICIDADES.includes(pedido.periodicidad)) throw new RangeError("El cambio de plan no tiene un plan o una periodicidad conocidos.");
  const quien = quienOpera(req);
  const { referencia } = await leerSuscripcion(req, id);
  await conCandado(req.payload, referencia, async (r) => {
    const actual = await leerSuscripcion(r, id);
    const ahora = deps.reloj.ahora();
    if (suscripcionTerminada(actual, ahora)) throw new ReglaIncumplida("Esta suscripción ya terminó.");
    if (actual.bajaPedidaEn != null) throw new ReglaIncumplida("Con la baja pedida no se cambia el plan: deshacé la baja primero.");
    if (actual.medio === "cortesia") throw new ReglaIncumplida(MENSAJE_DEL_PLAN_DE_UNA_CORTESIA);
    if (actual.plan === pedido.plan && actual.periodicidad === pedido.periodicidad) throw new ReglaIncumplida(MENSAJE_DEL_MISMO_PLAN);
    if (actual.medio === "automatico" && actual.periodicidad !== pedido.periodicidad) throw new ReglaIncumplida(MENSAJE_DE_LA_PERIODICIDAD_DEL_DEBITO);
    const porque = PORQUE_DEL_CAMBIO_PEDIDO.replace("{{plan}}", ETIQUETAS_DE_PLAN[pedido.plan]).replace("{{periodicidad}}", ETIQUETAS_DE_PERIODICIDAD[pedido.periodicidad]);
    await r.payload.update({
      collection: "suscripciones",
      id,
      data: {
        cambioPendiente: { plan: pedido.plan, periodicidad: pedido.periodicidad, pedidoEn: ahora.toISOString(), pedidoPor: persona.id },
        historial: [...(actual.historial ?? []), { en: ahora.toISOString(), de: actual.estado, a: actual.estado, porque, quien }],
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  });
}

/** Hay un cambio de plan o de periodicidad pedido. */
function hayUnCambioPedido(s: Pick<Suscripcion, "cambioPendiente">): boolean {
  return s.cambioPendiente?.plan != null || s.cambioPendiente?.periodicidad != null;
}


/**
 * Cancela, bajo el candado y en la transacción de quien llama, el cambio pedido de la suscripción (o solo su periodicidad, si queda un
 * plan pedido que todavía vale), con su entrada en el historial.
 */
async function cancelarElCambio(r: PayloadRequest, actual: Suscripcion, ahora: Date, quien: string, soloLaPeriodicidad = false): Promise<void> {
  const quedaElPlan = soloLaPeriodicidad && actual.cambioPendiente?.plan != null;
  await r.payload.update({
    collection: "suscripciones",
    id: actual.id,
    data: {
      cambioPendiente: quedaElPlan ? { ...actual.cambioPendiente, periodicidad: null } : SIN_CAMBIO_PEDIDO,
      historial: [...(actual.historial ?? []), { en: ahora.toISOString(), de: actual.estado, a: actual.estado, porque: PORQUE_DEL_CAMBIO_CANCELADO, quien }],
    },
    depth: 0,
    overrideAccess: true,
    req: r,
  });
}

/** Cancela el cambio de plan pedido de una suscripción (sección 12): vuelve a quedar sin ninguno. Opera quien tiene `cobros.administrar`. */
export async function cancelarCambioDePlan(
  req: PayloadRequest,
  id: number,
  deps: Pick<DependenciasDeCobros, "reloj"> = dependenciasDeCobros(req.payload),
): Promise<void> {
  await exigir(req, "cobros.administrar");
  const quien = quienOpera(req);
  const { referencia } = await leerSuscripcion(req, id);
  await conCandado(req.payload, referencia, async (r) => {
    const actual = await leerSuscripcion(r, id);
    if (!hayUnCambioPedido(actual)) throw new ReglaIncumplida(MENSAJE_SIN_CAMBIO_PEDIDO);
    await cancelarElCambio(r, actual, deps.reloj.ahora(), quien);
  });
}

/** La clave del candado de un cobro: la referencia de su suscripción, o la del cobro si no tiene una (la de `aplicarPagoDelProveedor`, G7). */
async function claveDelCandadoDelCobro(req: PayloadRequest, cobroId: number): Promise<string> {
  const cobro = await req.payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true, select: { referencia: true, suscripcion: true }, req });
  const suscripcionId = idDeRelacion(cobro.suscripcion);
  if (suscripcionId === undefined) return cobro.referencia;
  return (await leerSuscripcion(req, suscripcionId)).referencia;
}

/**
 * Anota la factura de un cobro (sección 12; modelo, sección 5): el texto libre que Axs escribe al emitirla a mano, de 1 a 300 caracteres.
 * No cambia el estado del cobro ni su historial; anotarla otra vez la reemplaza. Escribe como sistema bajo el candado del cobro, así no
 * pisa un pago que se aplica a la vez. Opera quien tiene `cobros.administrar`.
 */
export async function anotarFactura(req: PayloadRequest, cobroId: number, texto: string): Promise<void> {
  await exigir(req, "cobros.administrar");
  const factura = textoDeHasta300(texto, MENSAJE_DE_LA_FACTURA);
  await conCandado(req.payload, await claveDelCandadoDelCobro(req, cobroId), async (r) => {
    await r.payload.update({ collection: "cobros", id: cobroId, data: { factura }, depth: 0, overrideAccess: true, req: r });
  });
}

async function leerRevision(req: PayloadRequest, id: number): Promise<RevisionDeCobro> {
  const revision = await req.payload.findByID({ collection: "revisiones-de-cobros", id, depth: 0, overrideAccess: true, req, disableErrors: true });
  if (!revision) throw new ReglaIncumplida(MENSAJE_DE_UNA_REVISION_QUE_NO_EXISTE);
  return revision;
}

/**
 * La clave del candado de una revisión: la de su suscripción o su cobro (la misma con que se abrió, `abrirRevision`), o la de la propia
 * revisión si no tiene ninguno.
 */
async function claveDelCandadoDeLaRevision(req: PayloadRequest, revision: RevisionDeCobro): Promise<string> {
  const suscripcionId = idDeRelacion(revision.suscripcion);
  if (suscripcionId !== undefined) return (await leerSuscripcion(req, suscripcionId)).referencia;
  const cobroId = idDeRelacion(revision.cobro);
  if (cobroId !== undefined) return claveDelCandadoDelCobro(req, cobroId);
  return `revision:${revision.id}`;
}

/**
 * Cierra una revisión con su nota: `resueltaEn` es ahora y `resueltaPor`, quien opera (sección 6). Escribe como sistema bajo el candado
 * de lo que revisa y relee la revisión antes: una que otra persona resolvió mientras tanto no se resuelve dos veces.
 */
async function cerrarRevision(
  req: PayloadRequest,
  id: number,
  nota: string,
  personaId: number,
  deps: Pick<DependenciasDeCobros, "reloj">,
  antes: (r: PayloadRequest, revision: RevisionDeCobro) => Promise<void> = async () => {},
): Promise<void> {
  const revision = await leerRevision(req, id);
  await conCandado(req.payload, await claveDelCandadoDeLaRevision(req, revision), async (r) => {
    const actual = await leerRevision(r, id);
    if (actual.resueltaEn != null) throw new ReglaIncumplida(MENSAJE_DE_UNA_REVISION_RESUELTA);
    await antes(r, actual);
    await r.payload.update({
      collection: "revisiones-de-cobros",
      id,
      data: { resueltaEn: deps.reloj.ahora().toISOString(), resueltaPor: personaId, nota },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  });
}

/**
 * Marca hecho un reembolso que Axs ya devolvió en Mercado Pago (sección 12; D14): cierra la revisión `reembolsoPedido` con su nota. **No
 * devuelve nada ni llama al proveedor:** el dinero lo devuelve una persona en Mercado Pago, y el estado del cobro lo cambia el aviso del
 * reembolso cuando llega. Pide `cobros.confirmarTransferencias` (el permiso que deja marcar un reembolso, sección 16), y nunca el actor de
 * sistema.
 */
export async function marcarReembolso(
  req: PayloadRequest,
  revisionId: number,
  nota: string,
  deps: Pick<DependenciasDeCobros, "reloj"> = dependenciasDeCobros(req.payload),
): Promise<void> {
  if (esActorDeSistema(req.user)) throw new PermisoDenegado(MENSAJE_DEL_SISTEMA_QUE_NO_REEMBOLSA);
  const persona = await exigir(req, "cobros.confirmarTransferencias");
  const texto = textoDeHasta300(nota, MENSAJE_DE_LA_NOTA);
  const revision = await leerRevision(req, revisionId);
  if (revision.tipo !== "reembolsoPedido") throw new ReglaIncumplida(MENSAJE_SOLO_UN_REEMBOLSO);
  await cerrarRevision(req, revisionId, texto, persona.id, deps);
}

/**
 * Resuelve una revisión de «Para revisar» con una nota (sección 12): guarda quién y cuándo. Un reembolso pedido no se resuelve acá: se
 * marca hecho con `marcarReembolso`, que pide otro permiso. Una revisión `montoDistinto` de una suscripción con una periodicidad pedida que
 * el débito automático no toma (D83) cancela además ese pedido en la misma transacción: si quedara pedido, `cobros:avanzar` abriría otra
 * revisión cada día. Opera quien tiene `cobros.administrar`.
 */
export async function resolverRevision(
  req: PayloadRequest,
  id: number,
  nota: string,
  deps: Pick<DependenciasDeCobros, "reloj"> = dependenciasDeCobros(req.payload),
): Promise<void> {
  if (esActorDeSistema(req.user)) throw new PermisoDenegado("Una revisión la resuelve una persona de Axs.");
  const persona = await exigir(req, "cobros.administrar");
  const texto = textoDeHasta300(nota, MENSAJE_DE_LA_NOTA);
  const revision = await leerRevision(req, id);
  if (revision.tipo === "reembolsoPedido") throw new ReglaIncumplida(MENSAJE_DEL_REEMBOLSO_POR_SU_BOTON);
  const quien = quienOpera(req);
  await cerrarRevision(req, id, texto, persona.id, deps, async (r, actual) => {
    const suscripcionId = idDeRelacion(actual.suscripcion);
    if (actual.tipo !== "montoDistinto" || suscripcionId === undefined) return;
    const s = await leerSuscripcion(r, suscripcionId);
    if (tienePeriodicidadQueNoSeAplica(s)) await cancelarElCambio(r, s, deps.reloj.ahora(), quien, true);
  });
}
