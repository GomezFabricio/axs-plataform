import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { Payload, PayloadRequest, Where } from "payload";
import { ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import type { Cobro, Suscripcion } from "../../payload-types";
import { estadoDeMercadoPago } from "../dominio/estados";
import type { TipoDeRevision } from "../dominio/pagos";
import { entregarSucesos } from "../eventos";
import type { CobroDelDebito, DependenciasDeCobros, EstadoDelDebito, PagoDelProveedor } from "../puertos";
import { abrirRevision, aplicarPagoDelProveedor } from "./aplicarPagoGuardado";
import type { HechoDelProveedor } from "./aplicarPagoGuardado";
import { conCandado } from "./candado";
import { completarLinkCortado } from "./cobroUnico";
import { anotarCancelacionQueNoEntro, cancelarDebitoAnterior } from "./debitos";
import type { FilaDeDebito } from "./debitos";
import { MENSAJE_DEL_PEDIDO_QUE_YA_NO_VALE, completarDebitoCortado, esUnaNegativa, suscripcionTerminada } from "./iniciarSuscripcion";
import { INTENTOS_DE_UN_AVISO, procesarAviso, procesarAvisosPendientes } from "./procesarAviso";

/**
 * `cobros:conciliar` (diseño de suscripciones y cobros, sección 10; D25, D47, D49, D53, D58, nota a D74, D80): pone de acuerdo lo guardado
 * con lo que dice Mercado Pago. Corre cada hora (lo programa el proyecto 8; D44: no se cobra de verdad antes). En este orden:
 *
 * 1. **Los avisos que quedaron:** los `recibido` con más de dos minutos y los `fallido`, por `procesarAviso`. Los que pasaron los cinco
 *    intentos no los toma ningún aviso que llega (`procesarAvisosPendientes`): solo esta corrida los vuelve a probar.
 * 2. **Lo que se cortó al pedir** (D58, nota a D74): el débito `pedido` sin id de toda suscripción no terminada, también la `activa` que dejó
 *    una publicación (D80), con `completarDebitoCortado`, y el link sin id de un cobro único `pendiente`, con `completarLinkCortado`. Las
 *    dos piden con la misma clave de idempotencia, deciden con el candado y nunca suben el intento.
 * 3. **Cada débito que no está cancelado** (el vigente, los `cancelando` y los que esperan autorización): su estado y sus cobros se consultan
 *    fuera de toda transacción y se aplican con `aplicarPagoDelProveedor`, el mismo camino que un aviso (candado y relectura adentro, D49).
 *    Uno `cancelando` que Mercado Pago no dice cancelado se vuelve a cancelar (`cancelarDebitoAnterior`); cada vez que no entra suma un
 *    intento, y con cinco abre `cancelacionQueNoEntra` (D47).
 * 4. **Cada cobro único `pendiente` con link:** sus pagos por referencia, aplicados igual.
 * 5. **Lo que Axs tiene que revisar,** con el candado de la suscripción: un cobro aprobado de un débito no vigente que no extendió, o dos
 *    cobros aprobados del mismo `periodoDesde` (`cobroDuplicado`); un pago aprobado con su referencia que no es de ningún cobro
 *    (`pagoSinCobro`); el débito vigente que cobra otro monto que la suscripción (`montoDistinto`).
 * 6. **Los sucesos** sin entregar (D53).
 *
 * **Nunca crea un cobro en Mercado Pago ni devuelve dinero:** lee, aplica, completa lo que se cortó con su misma clave y repite
 * cancelaciones. **Nunca escribe el estado guardado por el paso del tiempo** (eso es de `cobros:avanzar`, nota a D81): los cambios que
 * deja son los de un pago aplicado, con sus propios sucesos.
 *
 * Toma el candado de toda la corrida (ver `conciliar`): si otra está corriendo, esta no hace nada. Aparte, todo lo que escribe lo escribe con
 * el candado de la suscripción (o del cobro único, o del aviso, G7) y releyendo, así una corrida y un aviso a la vez no aplican nada dos
 * veces. Una suscripción, un cobro o un aviso
 * que falla no frena a los demás: queda una línea en el log, sin datos de nadie, y la corrida siguiente lo vuelve a mirar.
 */

/** Lo que hizo la corrida. Solo números: ningún dato de una clienta. */
export interface ResumenDeConciliar {
  /** Avisos que quedaron procesados o ignorados. */
  avisosReprocesados: number;
  /** Cobros que se crearon o cambiaron por lo que leyó la corrida (sin contar los de los avisos). */
  pagosNuevos: number;
  /** Revisiones que se abrieron mientras corría. */
  revisionesAbiertas: number;
  /** Cancelaciones que se le volvieron a pedir a Mercado Pago. */
  cancelacionesRepetidas: number;
  /** Débitos y links cortados que quedaron con su id. */
  pedidosCompletados: number;
  sucesosEntregados: number;
  /** Lo que no se pudo conciliar (está en el log): la corrida siguiente lo vuelve a mirar. */
  fallidas: number;
  /** Otra conciliación tenía el candado de la corrida: esta no hizo nada. */
  otraCorridaEnCurso: boolean;
}

/**
 * La clave del candado de toda la corrida (sección 10): dos conciliaciones a la vez no se pisan. Se toma con la forma de dos claves
 * (`pg_try_advisory_lock(hashtext('cobros'), hashtext(clave))`), que en Postgres es otro espacio que el de una sola clave de `conCandado`:
 * ninguna referencia puede chocar con él.
 */
export const CLAVE_DEL_CANDADO_DE_LA_CORRIDA = "cobros:conciliar";

/** Un aviso `recibido` más nuevo que esto lo procesa la ruta que lo recibió (sección 10, paso 1). */
export const ANTIGUEDAD_DE_UN_AVISO_RECIBIDO_MS = 2 * 60_000;

/** Con estos intentos sin que entre, la cancelación de un débito abre `cancelacionQueNoEntra` (D47). */
export const INTENTOS_DE_UNA_CANCELACION = 5;

const AVISOS_POR_CORRIDA = 500;

/**
 * Un cobro único `rechazado` sigue mirándose hasta una semana después de que venció su link (ronda 1): un intento rechazado no cierra la
 * preferencia, que acepta otro pago hasta `venceEl` (D56), y el aviso de ese pago se puede haber perdido. La semana cubre un pago que entró
 * sobre la hora y la corrida que lo tiene que ver.
 */
export const MARGEN_DE_UN_LINK_RECHAZADO_MS = 7 * 24 * 3_600_000;

const DETALLE_DEL_DEBITO_QUE_NO_SE_CREO =
  "Mercado Pago rechazó el débito que se pidió al empezar el servicio: el cliente no tiene ningún débito vigente y tiene que elegir cómo pagar.";

const DETALLE_DEL_MISMO_PERIODO = "Hay dos cobros aprobados del mismo período: uno de los dos hay que devolverlo.";
const DETALLE_DEL_MONTO_DEL_DEBITO = "El débito vigente cobra un monto distinto del de la suscripción.";

function detalleDelPagoSinCobro(idDelPago: string): string {
  return `Entró un pago con una referencia nuestra que no tiene cobro: el pago ${idDelPago} de Mercado Pago.`;
}

/** Las revisiones que ya dicen que un cobro aprobado no tenía que entrar: con una de ellas, la detección no abre otra. */
const REVISIONES_DE_UN_COBRO_QUE_SOBRA: readonly TipoDeRevision[] = ["cobroDuplicado", "reembolsoPedido"];

type Dependencias = DependenciasDeCobros;

/** Lo que el proveedor dijo de un débito, leído fuera de toda transacción. */
interface LecturaDeUnDebito {
  idDelDebito: string;
  /** Cómo estaba la fila guardada cuando se leyó. */
  estadoGuardado: FilaDeDebito["estado"];
  debito: EstadoDelDebito;
  cobros: Array<{ cobroDelDebito: CobroDelDebito; pago: PagoDelProveedor }>;
}

function resumenVacio(): ResumenDeConciliar {
  return { avisosReprocesados: 0, pagosNuevos: 0, revisionesAbiertas: 0, cancelacionesRepetidas: 0, pedidosCompletados: 0, sucesosEntregados: 0, fallidas: 0, otraCorridaEnCurso: false };
}

/** Lo único de un error que llega al log: su nombre. El mensaje puede traer datos del pago o de la clienta. */
function nombreDelError(error: unknown): string {
  return error instanceof Error ? error.name : "error desconocido";
}

function anotarLaFalla(payload: Payload, resumen: ResumenDeConciliar, error: unknown, mensaje: string, objeto: Record<string, number> = {}): void {
  resumen.fallidas += 1;
  payload.logger.error({ ...objeto, error: nombreDelError(error) }, mensaje);
}

function tieneId(fila: FilaDeDebito): fila is FilaDeDebito & { idDelDebito: string } {
  return typeof fila.idDelDebito === "string" && fila.idDelDebito !== "";
}

/** Un débito que se pidió y cuya respuesta se perdió: sin id y sin cancelar. */
function estaCortado(fila: FilaDeDebito): boolean {
  return !tieneId(fila) && fila.estado !== "cancelado";
}

/** Un pedido que, al completarse, ya no se podía pagar: igual quedó con su id, que es lo que buscaba la corrida. */
function esUnPedidoQueYaNoVale(error: unknown): boolean {
  return error instanceof ReglaIncumplida && error.message === MENSAJE_DEL_PEDIDO_QUE_YA_NO_VALE;
}

async function ultimaRevision(payload: Payload): Promise<number> {
  const { docs } = await payload.find({ collection: "revisiones-de-cobros", sort: "-id", limit: 1, depth: 0, overrideAccess: true, select: {} });
  return docs[0]?.id ?? 0;
}

async function revisionesDesde(payload: Payload, id: number): Promise<number> {
  const { totalDocs } = await payload.count({ collection: "revisiones-de-cobros", where: { id: { greater_than: id } }, overrideAccess: true });
  return totalDocs;
}

// Paso 1.

async function reprocesarLosAvisos(payload: Payload, deps: Dependencias, resumen: ResumenDeConciliar): Promise<void> {
  // Primero los que pasaron los cinco intentos, leídos antes: uno que llega a cinco en esta corrida no se prueba dos veces. Del que se
  // probó hace más tiempo al más reciente (cada falla mueve `updatedAt`): uno que falla siempre (el aviso de prueba de Mercado Pago, con
  // un `data.id` que no existe) pasa al final y no deja sin turno a los demás detrás del tope de la corrida (ronda 1).
  const { docs: pasados } = await payload.find({
    collection: "avisos-de-pago",
    where: { and: [{ estado: { equals: "fallido" } }, { intentos: { greater_than_equal: INTENTOS_DE_UN_AVISO } }] },
    sort: ["updatedAt", "id"],
    limit: AVISOS_POR_CORRIDA,
    depth: 0,
    overrideAccess: true,
    select: {},
  });
  for (const { id } of pasados) {
    try {
      if ((await procesarAviso(payload, id, deps)) !== "fallido") resumen.avisosReprocesados += 1;
    } catch (error) {
      anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo reprocesar un aviso: sigue con el próximo.", { aviso: id });
    }
  }
  resumen.avisosReprocesados += await procesarAvisosPendientes(payload, deps, {
    antiguedadMinimaMs: ANTIGUEDAD_DE_UN_AVISO_RECIBIDO_MS,
    maximo: AVISOS_POR_CORRIDA,
  });
}

// Paso 2.

async function completarLoCortado(payload: Payload, suscripciones: readonly Suscripcion[], deps: Dependencias, resumen: ResumenDeConciliar): Promise<void> {
  const conUnCorte = suscripciones.filter((s) => s.medio === "automatico" && (s.debitos ?? []).some(estaCortado));
  for (const s of conUnCorte) {
    try {
      if ((await completarDebitoCortado(payload, s.id, deps)) !== null) resumen.pedidosCompletados += 1;
    } catch (error) {
      if (esUnPedidoQueYaNoVale(error)) {
        resumen.pedidosCompletados += 1;
        continue;
      }
      anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo completar un débito cortado: lo vuelve a pedir la corrida siguiente.", { suscripcion: s.id });
      if (esUnaNegativa(error)) await avisarQueQuedoSinDebito(payload, s, deps, resumen);
    }
  }

  const { docs: links } = await payload.find({
    collection: "cobros",
    where: {
      and: [{ estado: { equals: "pendiente" } }, { medio: { equals: "mercadoPago" } }, { concepto: { not_equals: "periodo" } }, { idDelLink: { exists: false } }],
    },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: {},
  });
  for (const { id } of links) {
    try {
      if ((await completarLinkCortado(payload, id, deps)) !== null) resumen.pedidosCompletados += 1;
    } catch (error) {
      if (esUnPedidoQueYaNoVale(error)) resumen.pedidosCompletados += 1;
      else anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo completar un link cortado: lo vuelve a pedir la corrida siguiente.", { cobro: id });
    }
  }
}

/**
 * Mercado Pago dijo que no al débito cortado (un 4xx que es una negativa) y la fila quedó cancelada sin id (D79, ronda 1 b). Si la
 * suscripción ya empezó (la `activa` que deja una publicación, D80) y no tiene otro débito vigente, nadie le va a dar un link a la clienta y
 * se pausaría a los ocho días sin haberlo tenido nunca: abre una revisión `debitoCanceladoPorMercadoPago` para Axs, con el candado de la
 * suscripción, sin repetir una abierta (ronda 1). Una `pendiente` no: está en el alta, delante de quien la pidió.
 */
async function avisarQueQuedoSinDebito(payload: Payload, s: Suscripcion, deps: Dependencias, resumen: ResumenDeConciliar): Promise<void> {
  try {
    await conCandado(payload, s.referencia, async (req) => {
      const actual = await req.payload.findByID({ collection: "suscripciones", id: s.id, depth: 0, overrideAccess: true, req });
      if (actual.estado === "pendiente" || suscripcionTerminada(actual, deps.reloj.ahora())) return;
      if ((actual.debitos ?? []).some((fila) => fila.vigente === true)) return;
      await abrirRevision(req, "debitoCanceladoPorMercadoPago", {
        clienta: idDeRelacion(actual.clienta) ?? null,
        suscripcion: actual.id,
        detalle: DETALLE_DEL_DEBITO_QUE_NO_SE_CREO,
      });
    });
  } catch (error) {
    anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo abrir la revisión de un débito que no se creó.", { suscripcion: s.id });
  }
}

// Pasos 3 y 4: aplicar lo leído.

/** El cobro que guarda lo que dice este hecho: el del cobro del débito, o el cobro único por su referencia. */
async function cobroGuardadoDe(payload: Payload, hecho: { cobroDelDebito?: CobroDelDebito; pago: PagoDelProveedor }): Promise<Cobro | null> {
  const where: Where =
    hecho.cobroDelDebito !== undefined ? { idDelCobroDelDebito: { equals: hecho.cobroDelDebito.id } } : { referencia: { equals: hecho.pago.referencia } };
  const { docs } = await payload.find({ collection: "cobros", where, limit: 1, depth: 0, overrideAccess: true, pagination: false });
  return docs[0] ?? null;
}

/**
 * Aplica un pago leído por el camino de un aviso. Si lo guardado ya dice lo mismo (el mismo pago en el mismo estado) no hay nada que hacer
 * y no se toma ningún candado. Cuenta como nuevo solo si el cobro se creó o cambió.
 */
async function aplicarUnPago(
  payload: Payload,
  hecho: { cobroDelDebito?: CobroDelDebito; pago: PagoDelProveedor },
  deps: Dependencias,
  resumen: ResumenDeConciliar,
): Promise<void> {
  const antes = await cobroGuardadoDe(payload, hecho);
  if (antes !== null && antes.idDelPago === hecho.pago.id && antes.estado === estadoDeMercadoPago(hecho.pago.estado)) return;
  if ((await aplicarPagoDelProveedor(payload, hecho as HechoDelProveedor, "conciliacion", deps)) !== "aplicado") return;
  const despues = await cobroGuardadoDe(payload, hecho);
  if (despues !== null && (antes === null || despues.updatedAt !== antes.updatedAt)) resumen.pagosNuevos += 1;
}

/** Paso 3, la lectura: el estado y los cobros de cada débito que no está cancelado, y los pagos de la referencia. Sin transacción. */
async function leerLosDebitos(s: Suscripcion, deps: Dependencias): Promise<{ lecturas: LecturaDeUnDebito[]; pagos: PagoDelProveedor[] }> {
  const lecturas: LecturaDeUnDebito[] = [];
  for (const fila of (s.debitos ?? []).filter(tieneId)) {
    if (fila.estado === "cancelado") continue;
    const debito = await deps.proveedor.consultarSuscripcion(fila.idDelDebito);
    const cobros: LecturaDeUnDebito["cobros"] = [];
    for (const cobroDelDebito of await deps.proveedor.cobrosDeLaSuscripcion(fila.idDelDebito)) {
      // Un cobro del débito sin ningún intento todavía no tiene nada que aplicar.
      if (cobroDelDebito.idDelPago !== null) cobros.push({ cobroDelDebito, pago: await deps.proveedor.consultarPago(cobroDelDebito.idDelPago) });
    }
    lecturas.push({ idDelDebito: fila.idDelDebito, estadoGuardado: fila.estado, debito, cobros });
  }
  return { lecturas, pagos: await deps.proveedor.pagosPorReferencia(s.referencia) };
}

/** Un débito `cancelando` que el proveedor todavía no dice cancelado: hay que volver a pedir su cancelación. */
function cancelacionPendiente(lectura: LecturaDeUnDebito): boolean {
  return lectura.estadoGuardado === "cancelando" && lectura.debito.estado !== "cancelado";
}

/**
 * Lo que dice el proveedor del estado del débito se aplica si cambia algo: uno guardado `cancelando` solo cuando el proveedor ya lo dice
 * cancelado (si no, se repite la cancelación aparte, y se cuenta).
 */
function hayQueAplicarElDebito(lectura: LecturaDeUnDebito): boolean {
  if (lectura.estadoGuardado === "cancelando") return lectura.debito.estado === "cancelado";
  return lectura.debito.estado !== lectura.estadoGuardado;
}

/** Repite la cancelación de un débito `cancelando` (D47). Si no entra, suma un intento; con cinco, abre `cancelacionQueNoEntra`. */
async function repetirLaCancelacion(payload: Payload, s: Suscripcion, idDelDebito: string, deps: Dependencias, resumen: ResumenDeConciliar): Promise<void> {
  resumen.cancelacionesRepetidas += 1;
  if ((await cancelarDebitoAnterior(payload, s.id, idDelDebito, deps)) === "cancelado") return;
  await conCandado(payload, s.referencia, async (req) => {
    const intentos = await anotarCancelacionQueNoEntro(req, s.id, idDelDebito);
    if (intentos === INTENTOS_DE_UNA_CANCELACION) {
      await abrirRevision(req, "cancelacionQueNoEntra", { clienta: idDeRelacion(s.clienta) ?? null, suscripcion: s.id });
    }
  });
}

// Paso 5.

/** Abre la revisión de un cobro que sobra, salvo que ese cobro ya tenga una que lo diga (abierta o resuelta): Axs ya lo vio. */
async function abrirSiNuncaSeVio(req: PayloadRequest, s: Suscripcion, cobro: Cobro, detalle?: string): Promise<void> {
  const { totalDocs } = await req.payload.count({
    collection: "revisiones-de-cobros",
    where: { and: [{ cobro: { equals: cobro.id } }, { tipo: { in: [...REVISIONES_DE_UN_COBRO_QUE_SOBRA] } }] },
    overrideAccess: true,
    req,
  });
  if (totalDocs > 0) return;
  await abrirRevision(req, "cobroDuplicado", { clienta: idDeRelacion(s.clienta) ?? null, cobro: cobro.id, suscripcion: s.id, ...(detalle === undefined ? {} : { detalle }) });
}

/** Los cobros aprobados de un período que comparten `periodoDesde` con otro anterior (por id): el primero de cada período no sobra. */
function mismosPeriodos(cobros: readonly Cobro[]): Cobro[] {
  const vistos = new Set<number>();
  const sobran: Cobro[] = [];
  for (const cobro of [...cobros].sort((a, b) => a.id - b.id)) {
    if (cobro.periodoDesde == null) continue;
    const desde = new Date(cobro.periodoDesde).getTime();
    if (vistos.has(desde)) sobran.push(cobro);
    else vistos.add(desde);
  }
  return sobran;
}

/**
 * Lo que Axs tiene que revisar de una suscripción, con su candado y releyéndola. Una detección no vuelve a abrir lo que Axs ya resolvió: un
 * cobro que sobra con su revisión (abierta o resuelta), ni un pago sin cobro que ya se revisó (su revisión lo nombra).
 */
async function detectar(payload: Payload, s: Suscripcion, lecturas: readonly LecturaDeUnDebito[], pagos: readonly PagoDelProveedor[]): Promise<void> {
  await conCandado(payload, s.referencia, async (req) => {
    const actual = await req.payload.findByID({ collection: "suscripciones", id: s.id, depth: 0, overrideAccess: true, req });
    const clienta = idDeRelacion(actual.clienta) ?? null;
    const vigente = (actual.debitos ?? []).find((fila) => fila.vigente === true) ?? null;
    const { docs: cobros } = await req.payload.find({
      collection: "cobros",
      where: { and: [{ suscripcion: { equals: actual.id } }, { concepto: { equals: "periodo" } }, { estado: { equals: "aprobado" } }] },
      sort: "id",
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    });

    // Un cobro aprobado de un débito que no es el vigente y que no extendió nada: el de un débito viejo que siguió cobrando (D47).
    for (const cobro of cobros) {
      if (cobro.idDelDebito && cobro.idDelDebito !== vigente?.idDelDebito && cobro.periodoHasta == null) await abrirSiNuncaSeVio(req, actual, cobro);
    }
    for (const cobro of mismosPeriodos(cobros)) await abrirSiNuncaSeVio(req, actual, cobro, DETALLE_DEL_MISMO_PERIODO);

    const delVigente = vigente === null ? undefined : lecturas.find((lectura) => lectura.idDelDebito === vigente.idDelDebito);
    if (delVigente !== undefined && delVigente.debito.monto !== actual.monto) {
      await abrirRevision(req, "montoDistinto", { clienta, suscripcion: actual.id, detalle: DETALLE_DEL_MONTO_DEL_DEBITO });
    }

    // Con un débito cortado, un pago suyo todavía no tiene cómo encontrar su cobro: se mira en la corrida siguiente.
    if ((actual.debitos ?? []).some(estaCortado)) return;
    const deUnCobroDelDebito = new Set(lecturas.flatMap((lectura) => lectura.cobros.map(({ cobroDelDebito }) => cobroDelDebito.idDelPago)));
    for (const pago of pagos) {
      if (estadoDeMercadoPago(pago.estado) !== "aprobado" || deUnCobroDelDebito.has(pago.id)) continue;
      const { totalDocs: conCobro } = await req.payload.count({ collection: "cobros", where: { idDelPago: { equals: pago.id } }, overrideAccess: true, req });
      if (conCobro > 0) continue;
      const detalle = detalleDelPagoSinCobro(pago.id);
      const { totalDocs: yaVisto } = await req.payload.count({
        collection: "revisiones-de-cobros",
        where: { and: [{ tipo: { equals: "pagoSinCobro" } }, { detalle: { equals: detalle } }] },
        overrideAccess: true,
        req,
      });
      if (yaVisto === 0) await abrirRevision(req, "pagoSinCobro", { clienta, suscripcion: actual.id, detalle });
    }
  });
}

/** Pasos 3 y 5 de una suscripción: leer sus débitos, aplicar lo que dicen, repetir sus cancelaciones y buscar lo que hay que revisar. */
async function conciliarUna(payload: Payload, s: Suscripcion, deps: Dependencias, resumen: ResumenDeConciliar): Promise<void> {
  const { lecturas, pagos } = await leerLosDebitos(s, deps);

  for (const lectura of lecturas) {
    if (hayQueAplicarElDebito(lectura)) await aplicarPagoDelProveedor(payload, { debito: lectura.debito }, "conciliacion", deps);
    for (const hecho of lectura.cobros) await aplicarUnPago(payload, hecho, deps, resumen);
  }
  for (const lectura of lecturas) {
    if (cancelacionPendiente(lectura)) await repetirLaCancelacion(payload, s, lectura.idDelDebito, deps, resumen);
  }
  await detectar(payload, s, lecturas, pagos);
}

/**
 * Paso 4: los pagos de cada cobro único con su link que todavía puede recibir uno: `pendiente`, o `rechazado` con el link vivo o vencido
 * hace menos de `MARGEN_DE_UN_LINK_RECHAZADO_MS` (un intento rechazado no cierra la preferencia: ronda 1).
 */
async function conciliarLosLinks(payload: Payload, deps: Dependencias, resumen: ResumenDeConciliar): Promise<void> {
  const desde = new Date(deps.reloj.ahora().getTime() - MARGEN_DE_UN_LINK_RECHAZADO_MS).toISOString();
  const { docs } = await payload.find({
    collection: "cobros",
    where: {
      and: [
        { medio: { equals: "mercadoPago" } },
        { idDelLink: { exists: true } },
        { or: [{ estado: { equals: "pendiente" } }, { and: [{ estado: { equals: "rechazado" } }, { venceEl: { greater_than: desde } }] }] },
      ],
    },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: { referencia: true },
  });
  for (const cobro of docs) {
    try {
      for (const pago of await deps.proveedor.pagosPorReferencia(cobro.referencia)) await aplicarUnPago(payload, { pago }, deps, resumen);
    } catch (error) {
      anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo conciliar un cobro único: sigue con el próximo.", { cobro: cobro.id });
    }
  }
}

async function todasLasSuscripciones(payload: Payload): Promise<Suscripcion[]> {
  const { docs } = await payload.find({ collection: "suscripciones", sort: "id", pagination: false, depth: 0, overrideAccess: true });
  return docs;
}

/**
 * Corre `cobros:conciliar` con las dependencias que se le pasen (ver arriba). Devuelve qué hizo, sin datos de ninguna clienta.
 *
 * Toma el candado de toda la corrida (sección 10, ronda 1): `pg_try_advisory_lock` de sesión, en una conexión propia del pool que se queda
 * con él de punta a punta, fuera de toda transacción (D49: ninguna transacción espera al proveedor). Si otra corrida lo tiene, esta no hace
 * nada y lo dice (`otraCorridaEnCurso`). Lo suelta al terminar, también si falla; si el proceso muere, Postgres lo suelta con la conexión.
 * Los candados de cada suscripción (G7) siguen igual: este solo evita dos corridas a la vez, que se pagan en consultas al proveedor.
 */
export async function conciliar(payload: Payload, deps: DependenciasDeCobros): Promise<ResumenDeConciliar> {
  const cliente = await (payload.db as unknown as PostgresAdapter).pool.connect();
  let romperLaConexion = false;
  try {
    const { rows } = await cliente.query<{ tomado: boolean }>("select pg_try_advisory_lock(hashtext('cobros'), hashtext($1)) as tomado", [
      CLAVE_DEL_CANDADO_DE_LA_CORRIDA,
    ]);
    if (rows[0]?.tomado !== true) return { ...resumenVacio(), otraCorridaEnCurso: true };
    try {
      return await correr(payload, deps);
    } finally {
      try {
        await cliente.query("select pg_advisory_unlock(hashtext('cobros'), hashtext($1))", [CLAVE_DEL_CANDADO_DE_LA_CORRIDA]);
      } catch {
        // Sin poder soltarlo, la conexión se cierra en vez de volver al pool: Postgres lo suelta con ella.
        romperLaConexion = true;
      }
    }
  } finally {
    cliente.release(romperLaConexion);
  }
}

async function correr(payload: Payload, deps: DependenciasDeCobros): Promise<ResumenDeConciliar> {
  const resumen = resumenVacio();
  const desde = await ultimaRevision(payload);

  try {
    await reprocesarLosAvisos(payload, deps, resumen);
  } catch (error) {
    anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo reprocesar los avisos.");
  }

  try {
    await completarLoCortado(payload, await todasLasSuscripciones(payload), deps, resumen);
  } catch (error) {
    anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo completar lo que se cortó.");
  }

  // Releídas: el paso 2 les pudo haber dado su id a los débitos cortados.
  const conDebitos = (await todasLasSuscripciones(payload)).filter((s) => (s.debitos ?? []).some((fila) => tieneId(fila) && fila.estado !== "cancelado"));
  for (const s of conDebitos) {
    try {
      await conciliarUna(payload, s, deps, resumen);
    } catch (error) {
      anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo conciliar una suscripción: sigue con la próxima.", { suscripcion: s.id });
    }
  }

  try {
    await conciliarLosLinks(payload, deps, resumen);
  } catch (error) {
    anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo conciliar los cobros únicos.");
  }

  try {
    resumen.sucesosEntregados = await entregarSucesos(payload, deps);
  } catch (error) {
    // Quedan en la bandeja: los entrega la corrida siguiente.
    anotarLaFalla(payload, resumen, error, "cobros:conciliar no pudo entregar los sucesos.");
  }

  resumen.revisionesAbiertas = await revisionesDesde(payload, desde);
  return resumen;
}
