import type { PayloadRequest } from "payload";
import { calcularEstado } from "../../cobros/dominio/estados";
import type { EstadoDeSuscripcion } from "../../cobros/dominio/estados";
import { sumarDias, sumarPeriodo } from "../../cobros/dominio/periodos";
import { aumentosSinAvisar, periodosPagados } from "../../cobros/servicios/aumentos";
import { finDeLaBaja, nombreParaLaBaja, plazoDelArrepentimiento } from "../../cobros/servicios/baja";
import type { AumentoSinAvisar } from "../../cobros/servicios/aumentos";
import { textoDeFecha } from "../../cobros/servicios/avisar";
import { estadoDelPago } from "../../cobros/servicios/estadoDelPago";
import { seAceptaLaTransferencia } from "../../cobros/servicios/transferencias";
import { suscripcionTerminada } from "../../cobros/servicios/iniciarSuscripcion";
import { listaVigente, SinListaVigente } from "../../cobros/servicios/listaVigente";
import { aSuscripcionParaEstado, hayUnaTransferenciaEnEspera, situacionParaUnCobroUnico } from "../../cobros/servicios/servicioDisponible";
import { datosDeTransferencia, diasDeCobros, textosDeCobros } from "../../globals/Parametros";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { ESTADOS_CON_FRANJA } from "../../cobros/textos";
import type { EstadoConFranja } from "../../cobros/textos";
import type { Cobro, Suscripcion } from "../../payload-types";
import { puede } from "../../permisos/motor";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import { espacioDeLaPeticion } from "../espacio";
import { RUTA_DE_SUSCRIPCION } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * Lo que lee la vista «Suscripción» del espacio de un cliente y la franja de cobros (diseño de suscripciones y cobros, sección 11). Se lee
 * con el acceso de quien mira (`overrideAccess: false`): lo que ve lo deciden las reglas de `suscripciones` y `cobros`, con su
 * `campoClienta`. Las acciones que se ofrecen salen de `puede`; quien decide si se hacen es cada servicio.
 *
 * **El estado es el calculado, nunca el guardado:** el `estado` de la suscripción es tan nuevo como la última corrida de `cobros:avanzar`
 * (después de un rechazo queda viejo hasta entonces), así que se calcula con `calcularEstado`, el reloj y la transferencia que espera,
 * como lo hace `servicioDisponible` para el sitio.
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.suscripcion;

/** Desde cuántos días adelantados se muestran: Mercado Pago cobra por fecha un día antes, y un día no es un pago adelantado. */
export const DIAS_ADELANTADOS_QUE_SE_MUESTRAN = 2;

const ESTADOS_QUE_SE_PAGAN_AHORA: readonly EstadoDeSuscripcion[] = ["pendiente", "enGracia", "pausada", "vencida"];
const LIMITE_DE_COBROS = 100;

export interface ResumenDeLaSuscripcion {
  /** El estado calculado con el reloj, nunca el guardado. */
  estado: EstadoDeSuscripcion;
  plan: Suscripcion["plan"];
  periodicidad: Suscripcion["periodicidad"];
  medio: Suscripcion["medio"];
  monto: number;
  cupon: { codigo: string; descuento: number; hasta: string | null } | null;
  pagadoHasta: string | null;
  /** Cuándo se cobra el período siguiente; nulo en una cortesía, con la baja pedida o si terminó. */
  proximoCobro: string | null;
  aumentosSinAvisar: AumentoSinAvisar[];
}

export interface RenglonDeCobro {
  id: number;
  concepto: string;
  /** «Del 10 de marzo de 2027 al 10 de abril de 2027» o «Pedido el 3 de marzo de 2027». */
  detalle: string;
  monto: number;
  /** En palabras: «Pagado», «No entró», «Esperando la confirmación», «Para pagar» o «Devuelto». */
  estado: string;
  /** Desde dos (D41); nulo si son menos. */
  diasAdelantados: number | null;
  /** Se puede pagar con un link desde acá (un extra o el diseño que cargó Axs). */
  pagar: boolean;
  /** Es una transferencia que espera que el cliente avise que la hizo. */
  yaTransferi: boolean;
}

export interface AccionesDeLaSuscripcion {
  pagarAhora: boolean;
  cambiarMedio: boolean;
  /** El precio de una sección adicional si se ofrece comprarla; nulo si no. */
  comprarSeccion: number | null;
  /** Quien mira tiene `cobros.pagar`: sin él, la vista dice a quién pedírselo. */
  puedePagar: boolean;
}

/** La baja, deshacerla y el arrepentimiento (sección 14), como los ve quien mira: lo que ofrecen sale de `cobros.darDeBaja`. */
export interface DatosDeLaBaja {
  /** Se ofrece «Dar de baja el sitio»: el nombre que se escribe para confirmar y hasta cuándo seguiría el sitio (nulo: sale en el momento). */
  ofrecer: { nombreDelSitio: string; sigueHasta: string | null } | null;
  /** La baja ya pedida: hasta cuándo sigue el sitio y si se ofrece deshacerla. */
  pedida: { terminaEn: string; deshacer: boolean } | null;
  /** Se ofrece «Arrepentirme de la contratación»: el último instante del plazo y lo que se devuelve. */
  arrepentimiento: { hasta: string; monto: number } | null;
  /** La suscripción terminó: hasta cuándo se guarda el contenido para descargarlo (nulo si no se sabe). */
  terminada: { guardadoHasta: string | null } | null;
}

export interface DatosDeSuscripcion {
  suscripcion: ResumenDeLaSuscripcion | null;
  cobros: RenglonDeCobro[];
  acciones: AccionesDeLaSuscripcion;
  baja: DatosDeLaBaja;
  /** Volvió del checkout con una referencia de este cliente que todavía no tiene el pago confirmado. */
  esperandoConfirmacion: boolean;
  /** Los datos para transferir de Axs (parámetro `datosDeTransferencia`) cuando hay una transferencia que pagar; nulo si no. */
  datosDeTransferencia: string | null;
}

export interface OpcionesDeLosDatos {
  ahora?: Date;
  /** La referencia con que volvió del checkout (`external_reference` de Mercado Pago o `referencia`). */
  referenciaDeVuelta?: string | null;
}

const SIN_ACCIONES: AccionesDeLaSuscripcion = { pagarAhora: false, cambiarMedio: false, comprarSeccion: null, puedePagar: false };
const SIN_BAJA: DatosDeLaBaja = { ofrecer: null, pedida: null, arrepentimiento: null, terminada: null };

function fecha(valor: string | null | undefined): Date | null {
  return typeof valor === "string" ? new Date(valor) : null;
}

/** El estado de la suscripción en `ahora`, con la transferencia que espera (D39), y si hay una esperando. */
async function estadoYEspera(req: PayloadRequest, s: Suscripcion, ahora: Date): Promise<{ estado: EstadoDeSuscripcion; enEspera: boolean }> {
  const dias = await diasDeCobros(req);
  const enEspera = await hayUnaTransferenciaEnEspera(req.payload, s.id, req);
  return { estado: calcularEstado(aSuscripcionParaEstado(s, enEspera), ahora, dias), enEspera };
}

/** El estado de la suscripción en `ahora`, con la transferencia que espera (D39). Lo usan la vista y la franja. */
export async function estadoCalculado(req: PayloadRequest, s: Suscripcion, ahora: Date): Promise<EstadoDeSuscripcion> {
  return (await estadoYEspera(req, s, ahora)).estado;
}

/** La suscripción que se muestra: la más nueva del cliente que no se borró (a lo sumo una está viva), con el acceso de quien mira. */
async function suscripcionDe(req: PayloadRequest, clientaId: number): Promise<Suscripcion | null> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_equals: "borrada" } }] },
    sort: "-id",
    limit: 1,
    depth: 0,
    overrideAccess: false,
    req,
  });
  return docs[0] ?? null;
}

async function cuponDe(req: PayloadRequest, s: Suscripcion): Promise<ResumenDeLaSuscripcion["cupon"]> {
  const descuento = s.descuento ?? 0;
  const cuponId = idDeRelacion(s.cupon);
  if (descuento <= 0 || cuponId === undefined) return null;
  const pagados = await periodosPagados(req, s);
  if (s.periodosConDescuento != null && pagados >= s.periodosConDescuento) return null;
  // El código lo escribió el cliente al contratar: se lee como sistema, solo el de su propia suscripción (que ya alcanzó con su acceso).
  const cupon = await req.payload.findByID({ collection: "cupones", id: cuponId, depth: 0, select: { codigo: true }, overrideAccess: true, req, disableErrors: true });
  if (!cupon) return null;
  let hasta: Date | null = null;
  if (s.periodosConDescuento != null && s.pagadoHasta != null) {
    hasta = new Date(s.pagadoHasta);
    for (let quedan = s.periodosConDescuento - pagados; quedan > 0; quedan -= 1) hasta = sumarPeriodo(hasta, s.periodicidad);
  }
  return { codigo: cupon.codigo, descuento, hasta: hasta?.toISOString() ?? null };
}

async function resumenDe(req: PayloadRequest, s: Suscripcion, ahora: Date): Promise<ResumenDeLaSuscripcion> {
  const estado = await estadoCalculado(req, s, ahora);
  // El próximo cobro es el fin del período pagado mientras no pasó: después, lo que hay que pagar ya está atrasado (y lo dice el estado).
  const pagadoHasta = s.pagadoHasta == null ? null : new Date(s.pagadoHasta);
  const sigue = s.medio !== "cortesia" && s.bajaPedidaEn == null && !suscripcionTerminada(s, ahora) && pagadoHasta !== null && pagadoHasta > ahora;
  return {
    estado,
    plan: s.plan,
    periodicidad: s.periodicidad,
    medio: s.medio,
    monto: s.monto,
    cupon: await cuponDe(req, s),
    pagadoHasta: s.medio === "cortesia" ? null : (s.pagadoHasta ?? null),
    proximoCobro: sigue ? (s.pagadoHasta ?? null) : null,
    aumentosSinAvisar: await aumentosSinAvisar(req, s, ahora),
  };
}

/**
 * Un cobro que ya no se puede pagar y que nunca movió dinero: anulado, o un link pendiente con el plazo vencido. Una transferencia que el
 * servidor todavía acepta (`seAceptaLaTransferencia`) nunca, aunque su plazo haya pasado: una renovación vence en `pagadoHasta`, y en la
 * gracia, pausada o vencida es justo la que hay que pagar (ronda 1).
 */
function sinDinero(cobro: Cobro, ahora: Date): boolean {
  if (cobro.estado === "anulado") return true;
  if (seAceptaLaTransferencia(cobro)) return false;
  return cobro.estado === "pendiente" && cobro.venceEl != null && Date.parse(cobro.venceEl) < ahora.getTime();
}

/** El último estado de un cobro en palabras (sección 11): uno por período, porque un reintento escribe sobre el mismo cobro (D48). */
function palabrasDe(cobro: Cobro): string {
  switch (cobro.estado) {
    case "aprobado":
      return TEXTOS.palabras.pagado;
    case "rechazado":
      return TEXTOS.palabras.noEntro;
    case "reembolsado":
    case "contracargo":
      return TEXTOS.palabras.devuelto;
    case "enDisputa":
      return TEXTOS.palabras.esperando;
    case "pendiente":
    case "anulado":
      // Un período del débito y una transferencia avisada esperan a que se confirmen; un link o una transferencia sin avisar, a que se paguen.
      if (cobro.transferencia?.informadaEn != null) return TEXTOS.palabras.esperando;
      if (cobro.concepto === "periodo" && cobro.medio === "mercadoPago") return TEXTOS.palabras.esperando;
      return TEXTOS.palabras.paraPagar;
  }
}

function detalleDe(cobro: Cobro): string {
  const desde = fecha(cobro.periodoDesde);
  const hasta = fecha(cobro.periodoHasta);
  if (desde !== null && hasta !== null) return TEXTOS.periodoDesdeHasta.replace("{{desde}}", textoDeFecha(desde)).replace("{{hasta}}", textoDeFecha(hasta));
  const pedido = fecha(cobro.historial?.[0]?.en ?? cobro.createdAt) ?? new Date(cobro.createdAt);
  return TEXTOS.pedidoEl.replace("{{fecha}}", textoDeFecha(pedido));
}

/**
 * Un renglón de un cobro. `losUnicosSePagan` es falso cuando la suscripción del cliente ya terminó (o su contenido se borró): el diseño, sus
 * mitades y los extras que quedaron pendientes no se ofrecen, porque un pago que entrara se devolvería (ola final, D40, D43).
 */
function renglonDe(cobro: Cobro, puedePagar: boolean, losUnicosSePagan: boolean): RenglonDeCobro {
  const pendiente = cobro.estado === "pendiente";
  const dias = cobro.diasAdelantados ?? 0;
  const sePaga = puedePagar && (cobro.concepto === "periodo" || losUnicosSePagan);
  return {
    id: cobro.id,
    concepto: cobro.concepto === "extra" && cobro.extra ? TEXTOS.extras[cobro.extra] : TEXTOS.conceptos[cobro.concepto],
    detalle: detalleDe(cobro),
    monto: cobro.monto,
    estado: palabrasDe(cobro),
    diasAdelantados: dias >= DIAS_ADELANTADOS_QUE_SE_MUESTRAN ? dias : null,
    pagar: sePaga && pendiente && cobro.medio === "mercadoPago" && cobro.concepto !== "periodo",
    yaTransferi: sePaga && seAceptaLaTransferencia(cobro) && cobro.transferencia?.informadaEn == null,
  };
}

async function cobrosDe(req: PayloadRequest, clientaId: number): Promise<Cobro[]> {
  const { docs } = await req.payload.find({
    collection: "cobros",
    where: { clienta: { equals: clientaId } },
    sort: "-id",
    limit: LIMITE_DE_COBROS,
    depth: 0,
    overrideAccess: false,
    req,
  });
  return docs;
}

async function precioDeLaSeccion(req: PayloadRequest, ahora: Date): Promise<number | null> {
  try {
    return (await listaVigente(req, ahora)).extras.seccionAdicional.monto;
  } catch (error) {
    if (error instanceof SinListaVigente) return null;
    throw error;
  }
}

async function accionesDe(req: PayloadRequest, s: Suscripcion | null, resumen: ResumenDeLaSuscripcion | null, puedePagar: boolean, ahora: Date): Promise<AccionesDeLaSuscripcion> {
  if (!puedePagar || s === null || resumen === null || suscripcionTerminada(s, ahora)) return { ...SIN_ACCIONES, puedePagar };
  const automatica = s.medio === "automatico";
  // Comprar un extra pide el correo de quien paga y la dirección de vuelta de la suscripción (D80): sin ellos el pedido se rechaza.
  const conPagador = Boolean(s.correoDelPagador?.trim()) && Boolean(s.urlDeRetorno?.trim());
  // Un extra se compra para un sitio que ya tiene servicio: antes del primer pago, lo que hay que hacer es pagar.
  const empezo = s.pagadoHasta != null || s.inicioDelServicio != null;
  return {
    puedePagar,
    pagarAhora: automatica && ESTADOS_QUE_SE_PAGAN_AHORA.includes(resumen.estado),
    cambiarMedio: automatica && s.pagadoHasta != null && s.bajaPedidaEn == null,
    // Una cortesía no cobra extras (D89 ronda 1): el servicio lo rechaza, y la pantalla no lo ofrece.
    comprarSeccion: s.plan === "generico" && s.medio !== "cortesia" && conPagador && empezo ? await precioDeLaSeccion(req, ahora) : null,
  };
}

/**
 * Lo de la baja (sección 14). Una suscripción terminada (guardada así, o con `terminadaEn` alcanzado aunque `cobros:avanzar` no haya
 * corrido) solo dice hasta cuándo se guarda el contenido. Si no, con `cobros.darDeBaja`: la baja pedida con «Deshacer la baja», o «Dar de
 * baja el sitio»; y dentro del plazo, el arrepentimiento con lo que se devuelve. Las reglas son las del servicio (`baja.ts`): la vista solo
 * decide qué botón mostrar, y el servicio vuelve a juzgar.
 */
async function bajaDe(req: PayloadRequest, s: Suscripcion | null, puedeDarDeBaja: boolean, ahora: Date): Promise<DatosDeLaBaja> {
  if (s === null) return SIN_BAJA;
  const dias = await diasDeCobros(req);
  const estado = calcularEstado(aSuscripcionParaEstado(s, false), ahora, dias);
  if ((ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA as readonly string[]).includes(s.estado) || estado === "dadaDeBaja") {
    const terminadaEn = fecha(s.terminadaEn);
    const guardadoHasta = s.seBorraDesde ?? (terminadaEn === null ? null : sumarDias(terminadaEn, dias.diasDeConservacion).toISOString());
    return { ...SIN_BAJA, terminada: { guardadoHasta } };
  }
  const pedida = s.bajaPedidaEn != null && s.terminadaEn != null ? { terminaEn: s.terminadaEn, deshacer: puedeDarDeBaja } : null;
  if (!puedeDarDeBaja) return { ...SIN_BAJA, pedida };
  const hasta = finDeLaBaja(s, ahora);
  const ofrecer = pedida === null ? { nombreDelSitio: await nombreParaLaBaja(req, s), sigueHasta: hasta > ahora ? hasta.toISOString() : null } : null;
  const plazo = await plazoDelArrepentimiento(req, s, dias, ahora);
  const arrepentimiento = plazo.vale && plazo.monto > 0 ? { hasta: plazo.hasta.toISOString(), monto: plazo.monto } : null;
  return { ofrecer, pedida, arrepentimiento, terminada: null };
}

/** Los estados de un cobro que ya pagaron (el aviso entró): una disputa sigue pagada hasta que se resuelva. */
const COBROS_PAGADOS: readonly Cobro["estado"][] = ["aprobado", "enDisputa"];

/**
 * La referencia de la vuelta es de este cliente y lo que se pagó en ese checkout todavía no se confirmó (ronda 1). Se mira lo que el
 * checkout pagaba, nunca `pagadoHasta` ni lo que diga la dirección de vuelta (`status`, `collection_status`): cuenta lo guardado, que
 * cambia cuando entra el aviso.
 *
 * - Un cobro único (un extra, el diseño): su propio estado (`estadoDelPago`).
 * - La suscripción: el débito nuevo de un cambio de medio que se fue a autorizar, y el último cobro de período, que es el que se paga en la
 *   gracia, pausada o vencida (un reintento escribe sobre el mismo, D48). Espera mientras ese cobro no está pagado; sin ningún cobro,
 *   mientras no hubo un primer pago.
 */
async function esperaLaConfirmacion(req: PayloadRequest, s: Suscripcion | null, cobros: readonly Cobro[], referencia: string, ahora: Date): Promise<boolean> {
  if (s === null || s.referencia !== referencia) {
    if (!cobros.some((cobro) => cobro.referencia === referencia && cobro.concepto !== "periodo")) return false;
    return (await estadoDelPago(req.payload, referencia, ahora)) === "esperandoPago";
  }
  // Un débito nuevo de un cambio de medio que todavía no se autorizó. El vigente no: Mercado Pago no siempre avisa su autorización antes
  // de cobrar, y lo que dice si se pagó es su cobro.
  const debitoQueEspera = (s.debitos ?? []).some((fila) => fila.vigente !== true && (fila.estado === "pedido" || fila.estado === "pendiente"));
  if (debitoQueEspera) return true;
  const ultimoPeriodo = cobros.find((cobro) => cobro.concepto === "periodo" && idDeRelacion(cobro.suscripcion) === s.id);
  if (ultimoPeriodo === undefined) return s.pagadoHasta == null;
  return !COBROS_PAGADOS.includes(ultimoPeriodo.estado);
}

/**
 * La suscripción del cliente y sus cobros, como los ve quien mira: el plan, la periodicidad, el monto, el cupón y hasta cuándo, hasta
 * cuándo está pagado y el próximo cobro; cada cobro con su último estado en palabras; y las acciones que su permiso le deja (`cobros.pagar`).
 * Sin `cobros.ver`, nada.
 */
export async function datosDeLaSuscripcion(req: PayloadRequest, clientaId: number, opciones: OpcionesDeLosDatos = {}): Promise<DatosDeSuscripcion> {
  const ahora = opciones.ahora ?? new Date();
  const persona = await resolverPersona(req);
  if (!puede(persona, "cobros.ver")) {
    return { suscripcion: null, cobros: [], acciones: SIN_ACCIONES, baja: SIN_BAJA, esperandoConfirmacion: false, datosDeTransferencia: null };
  }

  const puedePagar = puede(persona, "cobros.pagar");
  const [s, cobros] = await Promise.all([suscripcionDe(req, clientaId), cobrosDe(req, clientaId)]);
  const resumen = s === null ? null : await resumenDe(req, s, ahora);
  const referencia = opciones.referenciaDeVuelta?.trim() ?? "";
  const situacion = puedePagar ? await situacionParaUnCobroUnico(req, clientaId, ahora) : null;
  const losUnicosSePagan = situacion !== "borrado" && situacion !== "sinServicio";
  const renglones = cobros.filter((cobro) => !sinDinero(cobro, ahora)).map((cobro) => renglonDe(cobro, puedePagar, losUnicosSePagan));
  return {
    suscripcion: resumen,
    cobros: renglones,
    acciones: await accionesDe(req, s, resumen, puedePagar, ahora),
    baja: await bajaDe(req, s, puede(persona, "cobros.darDeBaja"), ahora),
    esperandoConfirmacion: referencia !== "" && (await esperaLaConfirmacion(req, s, cobros, referencia, ahora)),
    datosDeTransferencia: renglones.some((renglon) => renglon.yaTransferi) ? await datosDeTransferencia(req) : null,
  };
}

/** La franja de cobros arriba del espacio de un cliente. */
export interface Franja {
  texto: string;
  /** Lleva a la suscripción, sin la ruta del panel por delante; nula para quien no ve los cobros. */
  accion: { etiqueta: string; ruta: string } | null;
}

function tieneFranja(estado: EstadoDeSuscripcion): estado is EstadoConFranja {
  return (ESTADOS_CON_FRANJA as readonly string[]).includes(estado);
}

/**
 * La franja de un estado (sección 11), pura: en `enGracia`, `pausada` y `vencida`, el texto del parámetro de ese estado y el botón que
 * lleva a pagar; sin `cobros.ver`, solo que avise a quien administra (nunca el estado del pago). En los demás estados, ninguna. Recibe los
 * textos de los parámetros (`cobros.textosDeLaFranja`) porque los edita Axs.
 */
export function franjaDe(estado: EstadoDeSuscripcion, puedeVer: boolean, textos: Readonly<Record<EstadoConFranja, string>>): Franja | null {
  if (!tieneFranja(estado)) return null;
  if (!puedeVer) return { texto: TEXTOS_DEL_PANEL.axs.franja.sinPermiso, accion: null };
  return { texto: textos[estado], accion: { etiqueta: TEXTOS_DEL_PANEL.axs.franja.accion, ruta: RUTA_DE_SUSCRIPCION } };
}

/**
 * La franja de quien hace la petición, en el espacio de un cliente: el estado calculado de la suscripción viva de ese cliente, salvo que
 * una transferencia avisada espere la confirmación de Axs (la clienta ya pagó: D39, como la nota de D83 con `cobroFallido`). Se lee
 * como sistema (la franja la ve también quien no tiene `cobros.ver`, que recibe solo el aviso sin datos). Fuera del espacio de un cliente,
 * sin persona o sin suscripción viva, ninguna.
 */
export async function franjaDelEspacio(req: PayloadRequest, ahora: Date = new Date()): Promise<Franja | null> {
  const persona = await resolverPersona(req);
  if (persona === null) return null;
  const espacio = await espacioDeLaPeticion(req);
  if (espacio?.tipo !== "clienta") return null;
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: espacio.clienta } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const s = docs[0];
  if (s === undefined) return null;
  const { estado, enEspera } = await estadoYEspera(req, s, ahora);
  // Con una transferencia avisada que Axs todavía no confirmó, el pago no «no entró»: espera (D39). Sin franja, como sin `cobroFallido`.
  if (!tieneFranja(estado) || enEspera) return null;
  const textos = await textosDeCobros(req);
  // En la gracia de un débito que nunca cobró un período (un a medida recién publicado, D20) no falló ningún pago: falta autorizarlo (ola
  // final, I2). Por transferencia sigue el texto de la gracia.
  const sinAutorizar = estado === "enGracia" && s.pagadoHasta == null && s.medio === "automatico";
  return franjaDe(estado, puede(persona, "cobros.ver"), sinAutorizar ? { ...textos.textosDeLaFranja, enGracia: textos.franjaDelDebitoSinAutorizar } : textos.textosDeLaFranja);
}
