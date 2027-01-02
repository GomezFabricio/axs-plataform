import type { ClaveDePlan, Periodicidad } from "@axs/cms-client/claves";
import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { diasDeCobros } from "../../globals/Parametros";
import type { AvisoEnviado, ListaDePrecios, Suscripcion } from "../../payload-types";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { idDeRelacion } from "../../permisos/persona";
import { diaDeCalendario } from "../../secciones/contrato/promocion";
import { precioDeLista } from "../dominio/cotizacion";
import { pesos } from "../dominio/dinero";
import { diaArgentino, sumarDias, sumarPeriodo } from "../dominio/periodos";
import type { DependenciasDeCobros } from "../puertos";
import { lineaDelPrecioDeHoy } from "../textos";
import { abrirRevision } from "./aplicarPagoGuardado";
import { avisar, destinatariosDeLaSuscripcion, textoDeFecha, textoDePesos, valoresDeLaClienta } from "./avisar";
import { claveDelCandadoDeUnaLista, conCandado } from "./candado";
import { suscripcionTerminada } from "./iniciarSuscripcion";
import { aListaParaCotizar, listaVigente, proximaLista, SinListaVigente } from "./listaVigente";

/**
 * El monto de cada suscripción: los aumentos de precio, los cupones que terminan y los cambios de plan pedidos (diseño de suscripciones y
 * cobros, sección 13; D2, D21, D51, D60). Lo corre `cobros:avanzar`, y es **el único lugar que cambia el monto de una suscripción viva**:
 *
 * - **El aviso.** Una lista nueva (la próxima, o la vigente si `cobros:avanzar` no corrió a tiempo) vale para toda suscripción que ya
 *   empezó, no es cortesía, no pidió la baja y paga otro precio de lista. A cada una le manda el correo `aumento` con su precio de hoy, el
 *   nuevo y desde cuándo, una vez por suscripción y por lista (`avisos-enviados`, objeto la suscripción y momento la lista). Con el primero
 *   escribe `primerAvisoEn` en la lista, con el candado de la lista y antes de mandar nada: desde ahí la lista no se edita (D51), y una
 *   edición que corre a la vez termina antes (el correo lleva sus precios) o la encuentra avisada (arrastre de la tarea 4).
 * - **La aplicación.** Desde el día de vigencia, el monto nuevo se aplica solo a la suscripción cuyo `aumento` de esa lista salió hace al
 *   menos `diasDeAvisoDeAumento` días (`enviadoEn`); las demás esperan a que su aviso cumpla el plazo. La mensual lo paga desde ese día; la
 *   anual, en su renovación (`diasDeAvisoDeRenovacion` días antes de `pagadoHasta`). Un aviso que no salió porque no había adaptador de
 *   correo sale una vez cuando lo hay, y el plazo cuenta desde ahí; uno que el adaptador rechazó no se reintenta y ese aumento no se
 *   aplica (sección 18, ruling de la revisión de la tarea 17).
 * - **Los cupones.** Cuando la suscripción pagó todos los períodos de su cupón, pasa al precio sin cupón y recibe `finDelDescuento`. Un
 *   aumento conserva lo que le queda del cupón: el precio nuevo menos el descuento copiado, nunca menos de un peso (D9).
 * - **El cambio de plan pedido** (`cambioPendiente`, M12) vale desde el período siguiente: en la ventana de la renovación toma el precio
 *   de la lista vigente. En un débito automático la periodicidad no se cambia (el débito cobra con la suya): queda pedido y en el log.
 *
 * En un débito automático el monto nuevo se le pide al proveedor (`cambiarMontoDeSuscripcion`) **fuera de toda transacción** (D49) y
 * recién después se escribe, con el candado de la suscripción y releyéndola: si cambió en el medio, no se escribe y la corrida siguiente
 * vuelve a probar. Un débito pausado no acepta el cambio: queda una revisión `montoDistinto` y el monto sigue hasta que el débito ande.
 * Una suscripción que falla no frena a las demás.
 */

export interface ResumenDeAumentos {
  /** Correos `aumento` y `finDelDescuento` que salieron. */
  avisos: number;
  montosCambiados: number;
  revisiones: number;
  fallidas: number;
}

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "correo" | "reloj">;
type Dias = Awaited<ReturnType<typeof diasDeCobros>>;

interface Contexto {
  req: PayloadRequest;
  ahora: Date;
  dias: Dias;
  vigente: ListaDePrecios | null;
  listasParaAvisar: ListaDePrecios[];
  deps: Dependencias;
  resumen: ResumenDeAumentos;
}

const ESTADOS_DE_UN_DEBITO_QUE_NO_ACEPTA_EL_CAMBIO = ["pausado"] as const;

/** El precio de lista de ese plan y esa periodicidad en esa lista, ya con el descuento anual. */
function precioEn(lista: ListaDePrecios, plan: ClaveDePlan, periodicidad: Periodicidad): number {
  return precioDeLista(aListaParaCotizar(lista), plan, periodicidad);
}

/** La suscripción ya empezó: pagó o se publicó. Una pendiente que nadie pagó todavía no tiene un precio que avisar. */
function empezo(s: Suscripcion): boolean {
  return s.pagadoHasta != null || s.inicioDelServicio != null;
}

/**
 * La lista le cambia el precio a esta suscripción: ya empezó, sigue viva, no pidió la baja y su precio de lista es otro. Las cortesías no
 * llegan acá: `suscripcionesQuePagan` no las trae.
 */
function afectadaPor(s: Suscripcion, lista: ListaDePrecios, ahora: Date): boolean {
  if (!empezo(s) || s.bajaPedidaEn != null || suscripcionTerminada(s, ahora)) return false;
  return precioEn(lista, s.plan, s.periodicidad) !== s.montoSinCupon;
}

/** Le queda cupón: tiene un descuento copiado y le faltan períodos por pagar con él (sin cantidad, es para siempre). */
function quedaCupon(s: Suscripcion, pagados: number): boolean {
  if ((s.descuento ?? 0) <= 0) return false;
  return s.periodosConDescuento == null || pagados < s.periodosConDescuento;
}

/** Lo que se cobra con ese precio de lista: menos el descuento copiado mientras le quede cupón, y nunca menos de un peso (D9). */
function conCupon(precio: number, s: Suscripcion, pagados: number): number {
  return quedaCupon(s, pagados) ? Math.max(1, precio - (s.descuento ?? 0)) : precio;
}

/** Cuántos períodos pagó la suscripción: sus cobros de período aprobados que extendieron el servicio. */
export async function periodosPagados(req: PayloadRequest, s: Suscripcion): Promise<number> {
  if ((s.descuento ?? 0) <= 0 || s.periodosConDescuento == null) return 0;
  const { totalDocs } = await req.payload.count({
    collection: "cobros",
    where: {
      and: [{ suscripcion: { equals: s.id } }, { concepto: { equals: "periodo" } }, { aprobadoEn: { exists: true } }, { periodoHasta: { exists: true } }],
    },
    overrideAccess: true,
    req,
  });
  return totalDocs;
}

/** Llegó la ventana de la renovación: faltan `diasDeAvisoDeRenovacion` días o menos para `pagadoHasta` (o ya pasó). */
function enLaVentanaDeLaRenovacion(s: Suscripcion, contexto: Pick<Contexto, "ahora" | "dias">): boolean {
  if (s.pagadoHasta == null) return false;
  return contexto.ahora.getTime() >= sumarDias(new Date(s.pagadoHasta), -contexto.dias.diasDeAvisoDeRenovacion).getTime();
}

/** El primer instante del día de vigencia de la lista, en Argentina (un campo de solo fecha: su día UTC, D50). */
function inicioDeLaVigencia(lista: ListaDePrecios): Date {
  return new Date(`${diaDeCalendario(lista.vigenteDesde)}T00:00:00.000-03:00`);
}

function laLista(lista: ListaDePrecios): string {
  return `lista:${lista.id}`;
}

/**
 * Desde cuándo paga el precio nuevo, si su aviso sale ahora: el día de vigencia o el día en que el aviso cumple el plazo, lo que llegue
 * después. Una anual, desde la primera renovación a partir de ahí.
 */
function desdeCuando(s: Suscripcion, lista: ListaDePrecios, contexto: Pick<Contexto, "ahora" | "dias">): Date {
  const vigencia = inicioDeLaVigencia(lista);
  const plazo = sumarDias(contexto.ahora, contexto.dias.diasDeAvisoDeAumento);
  const base = vigencia.getTime() > plazo.getTime() ? vigencia : plazo;
  if (s.periodicidad !== "anual" || s.pagadoHasta == null) return base;
  let renovacion = new Date(s.pagadoHasta);
  while (renovacion.getTime() < base.getTime()) renovacion = sumarPeriodo(renovacion, "anual");
  return renovacion;
}

async function filaDelAumento(req: PayloadRequest, s: Suscripcion, lista: ListaDePrecios): Promise<AvisoEnviado | null> {
  const { docs } = await req.payload.find({
    collection: "avisos-enviados",
    where: { and: [{ tipo: { equals: "aumento" } }, { objeto: { equals: `suscripcion:${s.id}` } }, { momento: { equals: laLista(lista) } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0] ?? null;
}

/**
 * Escribe `primerAvisoEn` en la lista si todavía no lo tiene, con el candado de la lista, y devuelve la lista releída ahí: lo que se avisa
 * sale de esa lectura. En una lista que todavía no rige se escribe con la API local (`overrideAccess`, que deja escribir el campo cerrado,
 * y sus hooks dejan pasar una lista futura sin avisar); en una que ya rige, porque el aviso sale tarde, directo en la base, porque el hook
 * de la lista vigente rechazaría cualquier cambio (arrastre de la tarea 4).
 */
async function fijarElPrimerAviso(payload: Payload, lista: ListaDePrecios, ahora: Date): Promise<ListaDePrecios> {
  return conCandado(payload, claveDelCandadoDeUnaLista(lista.id), async (r) => {
    const guardada = await r.payload.findByID({ collection: "listas-de-precios", id: lista.id, depth: 0, overrideAccess: true, req: r });
    if (guardada.primerAvisoEn) return guardada;
    const primerAvisoEn = ahora.toISOString();
    if (diaDeCalendario(guardada.vigenteDesde)! <= diaArgentino(ahora)) {
      await r.payload.db.updateOne({ collection: "listas-de-precios", id: lista.id, data: { primerAvisoEn }, req: r });
    } else {
      await r.payload.update({ collection: "listas-de-precios", id: lista.id, data: { primerAvisoEn }, depth: 0, overrideAccess: true, req: r });
    }
    return { ...guardada, primerAvisoEn };
  });
}

/** El aviso de una lista a una suscripción, si todavía no salió (o no salió por falta de adaptador). */
async function avisarElAumento(payload: Payload, s: Suscripcion, lista: ListaDePrecios, pagados: number, contexto: Contexto): Promise<void> {
  const fila = await filaDelAumento(contexto.req, s, lista);
  if (fila !== null && !(fila.noSalio === true && fila.enviadoEn == null)) return;

  // Sin nadie a quien avisarle no se manda nada, y la lista no queda avisada por esta suscripción.
  const clientaId = idDeRelacion(s.clienta)!;
  const para = await destinatariosDeLaSuscripcion(contexto.req, clientaId, s);
  if (para.length === 0) {
    contexto.req.payload.logger.info({ suscripcion: s.id }, "Un aviso de aumento no tiene a quién mandarse: el aumento no se aplica sin él.");
    return;
  }
  const fijada = await fijarElPrimerAviso(payload, lista, contexto.ahora);
  if (!afectadaPor(s, fijada, contexto.ahora)) return;
  const clienta = await contexto.req.payload.findByID({ collection: "clientas", id: clientaId, depth: 0, overrideAccess: true, req: contexto.req });
  const nuevo = conCupon(precioEn(fijada, s.plan, s.periodicidad), s, pagados);
  const resultado = await avisar(
    contexto.req,
    {
      tipo: "aumento",
      objeto: `suscripcion:${s.id}`,
      momento: laLista(fijada),
      para,
      valores: { ...valoresDeLaClienta(contexto.req, clienta), monto: textoDePesos(nuevo), fecha: textoDeFecha(desdeCuando(s, fijada, contexto)) },
      detalle: lineaDelPrecioDeHoy(textoDePesos(s.monto)),
    },
    contexto.deps,
    { reintentarSiNoSalio: true },
  );
  if (resultado === "enviado") contexto.resumen.avisos += 1;
}

/**
 * El aviso de esa lista salió hace al menos `diasDeAvisoDeAumento` días. En una anual, además, el período que se renueva empieza en la fecha
 * que dijo su aviso o después (`desdeCuando`): una renovación atrasada (`pagadoHasta` ya pasado, con la ventana abierta) sigue con su precio
 * hasta la renovación siguiente (ronda 1 de la revisión).
 */
async function avisoConPlazo(s: Suscripcion, lista: ListaDePrecios, contexto: Contexto): Promise<boolean> {
  const enviadoEn = (await filaDelAumento(contexto.req, s, lista))?.enviadoEn;
  if (enviadoEn == null) return false;
  const enviado = new Date(enviadoEn);
  if (enviado.getTime() > sumarDias(contexto.ahora, -contexto.dias.diasDeAvisoDeAumento).getTime()) return false;
  if (s.periodicidad !== "anual" || s.pagadoHasta == null) return true;
  const renueva = new Date(s.pagadoHasta).getTime();
  return renueva >= inicioDeLaVigencia(lista).getTime() && renueva >= sumarDias(enviado, contexto.dias.diasDeAvisoDeAumento).getTime();
}

interface CambioQueVale {
  plan: ClaveDePlan;
  periodicidad: Periodicidad;
  /** La periodicidad pedida que no se aplica: un débito automático cobra con la suya. Queda pedida y Axs recibe una revisión. */
  periodicidadQueQueda: Periodicidad | null;
}

/**
 * El cambio de plan pedido, si ya vale (ventana de la renovación); nulo si no. En un débito automático la periodicidad no se cambia (el
 * débito cobra con la suya): el plan del mismo pedido se aplica igual y la periodicidad queda pedida (ronda 1 de la revisión).
 */
function cambioQueVale(s: Suscripcion, contexto: Contexto): CambioQueVale | null {
  const pedido = s.cambioPendiente;
  if (pedido == null || (pedido.plan == null && pedido.periodicidad == null)) return null;
  if (contexto.vigente === null || !enLaVentanaDeLaRenovacion(s, contexto)) return null;
  const periodicidad = pedido.periodicidad ?? s.periodicidad;
  const queQueda = s.medio === "automatico" && periodicidad !== s.periodicidad ? periodicidad : null;
  return { plan: pedido.plan ?? s.plan, periodicidad: queQueda === null ? periodicidad : s.periodicidad, periodicidadQueQueda: queQueda };
}

interface MontoQueCorresponde {
  plan: ClaveDePlan;
  periodicidad: Periodicidad;
  montoSinCupon: number;
  monto: number;
  aplicaElCambioDePlan: boolean;
  /** La periodicidad pedida que no se pudo aplicar a un débito automático, o nula. */
  periodicidadQueQueda: Periodicidad | null;
  terminaElCupon: boolean;
}

/** Lo que la suscripción tiene que cobrar desde ahora: el cambio de plan que vale, si no el aumento con su aviso viejo, y el cupón. */
async function montoQueCorresponde(s: Suscripcion, pagados: number, contexto: Contexto): Promise<MontoQueCorresponde> {
  const cambio = cambioQueVale(s, contexto);
  let plan = s.plan;
  let periodicidad = s.periodicidad;
  let montoSinCupon = s.montoSinCupon;
  if (cambio !== null && contexto.vigente !== null && (cambio.plan !== s.plan || cambio.periodicidad !== s.periodicidad || cambio.periodicidadQueQueda === null)) {
    ({ plan, periodicidad } = cambio);
    montoSinCupon = precioEn(contexto.vigente, plan, periodicidad);
  } else if (
    contexto.vigente !== null &&
    afectadaPor(s, contexto.vigente, contexto.ahora) &&
    (s.periodicidad === "mensual" || enLaVentanaDeLaRenovacion(s, contexto)) &&
    (await avisoConPlazo(s, contexto.vigente, contexto))
  ) {
    montoSinCupon = precioEn(contexto.vigente, plan, periodicidad);
  }
  const teniaCupon = (s.descuento ?? 0) > 0 && s.monto !== s.montoSinCupon;
  return {
    plan,
    periodicidad,
    montoSinCupon,
    monto: conCupon(montoSinCupon, s, pagados),
    aplicaElCambioDePlan: cambio !== null && (cambio.plan !== s.plan || cambio.periodicidadQueQueda === null),
    periodicidadQueQueda: cambio?.periodicidadQueQueda ?? null,
    terminaElCupon: teniaCupon && !quedaCupon(s, pagados),
  };
}

/** Lo que tiene que seguir igual entre la lectura de afuera y la del candado para escribir lo que se le pidió al proveedor. */
function huella(s: Suscripcion): string {
  const vigente = (s.debitos ?? []).find((fila) => fila.vigente === true);
  return JSON.stringify([s.monto, s.montoSinCupon, s.plan, s.periodicidad, s.cambioPendiente?.plan ?? null, s.cambioPendiente?.periodicidad ?? null, vigente?.idDelDebito ?? null]);
}

/**
 * En un débito automático, le pide el monto nuevo al proveedor, afuera de toda transacción. Devuelve si se puede escribir: no, si el débito
 * vigente todavía no tiene id (la conciliación lo completa) o está pausado (queda la revisión). Un error del proveedor sube.
 */
async function pedirElMontoAlProveedor(payload: Payload, s: Suscripcion, monto: number, contexto: Contexto): Promise<boolean> {
  if (s.medio !== "automatico" || monto === s.monto) return true;
  const vigente = (s.debitos ?? []).find((fila) => fila.vigente === true);
  if (vigente === undefined) return true;
  if (!vigente.idDelDebito) return false;
  if ((ESTADOS_DE_UN_DEBITO_QUE_NO_ACEPTA_EL_CAMBIO as readonly string[]).includes(vigente.estado)) {
    const abierta = await conCandado(payload, s.referencia, (r) =>
      abrirRevision(r, "montoDistinto", {
        clienta: idDeRelacion(s.clienta) ?? null,
        suscripcion: s.id,
        detalle: `El débito vigente está pausado y no acepta el monto nuevo (${textoDePesos(monto)}): sigue cobrando ${textoDePesos(s.monto)} hasta que vuelva a andar.`,
      }),
    );
    if (abierta) contexto.resumen.revisiones += 1;
    return false;
  }
  await contexto.deps.proveedor.cambiarMontoDeSuscripcion(vigente.idDelDebito, pesos(monto));
  return true;
}

/** Avisa y ajusta el monto de una suscripción. */
async function ajustarUna(payload: Payload, s: Suscripcion, contexto: Contexto): Promise<void> {
  const pagados = await periodosPagados(contexto.req, s);
  for (const lista of contexto.listasParaAvisar) {
    if (afectadaPor(s, lista, contexto.ahora)) await avisarElAumento(payload, s, lista, pagados, contexto);
  }

  const objetivo = await montoQueCorresponde(s, pagados, contexto);
  if (objetivo.periodicidadQueQueda !== null) await avisarLaPeriodicidadQueQueda(payload, s, objetivo.periodicidadQueQueda, contexto);
  const igual =
    objetivo.monto === s.monto && objetivo.montoSinCupon === s.montoSinCupon && objetivo.plan === s.plan && objetivo.periodicidad === s.periodicidad;
  if (igual && !objetivo.aplicaElCambioDePlan) return;
  if (!(await pedirElMontoAlProveedor(payload, s, objetivo.monto, contexto))) return;

  const antes = huella(s);
  const escrito = await conCandado(payload, s.referencia, async (r) => {
    const releida = await r.payload.findByID({ collection: "suscripciones", id: s.id, depth: 0, overrideAccess: true, req: r });
    if (huella(releida) !== antes) return false;
    await r.payload.update({
      collection: "suscripciones",
      id: s.id,
      data: {
        monto: objetivo.monto,
        montoSinCupon: objetivo.montoSinCupon,
        plan: objetivo.plan,
        periodicidad: objetivo.periodicidad,
        ...(objetivo.aplicaElCambioDePlan
          ? {
              cambioPendiente:
                objetivo.periodicidadQueQueda === null
                  ? { plan: null, periodicidad: null, pedidoEn: null, pedidoPor: null }
                  : { ...s.cambioPendiente, plan: null, periodicidad: objetivo.periodicidadQueQueda },
            }
          : {}),
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
    return true;
  });
  if (!escrito) return;
  contexto.resumen.montosCambiados += 1;
  if (objetivo.terminaElCupon) await avisarElFinDelDescuento(s, objetivo.monto, contexto);
}

/**
 * Una periodicidad pedida que no se puede aplicar a un débito automático: una revisión para Axs (sin repetir una abierta), que decide si
 * pide un débito nuevo (sección 8.5) o deja el pedido. Sin ella el cliente quedaría con la periodicidad vieja sin que nadie lo vea.
 */
async function avisarLaPeriodicidadQueQueda(payload: Payload, s: Suscripcion, periodicidad: Periodicidad, contexto: Contexto): Promise<void> {
  const abierta = await conCandado(payload, s.referencia, (r) =>
    abrirRevision(r, "montoDistinto", {
      clienta: idDeRelacion(s.clienta) ?? null,
      suscripcion: s.id,
      detalle: `Se pidió pasar a la periodicidad ${periodicidad}, pero el débito automático cobra con la suya: hace falta un débito nuevo. El cambio sigue pedido.`,
    }),
  );
  if (abierta) contexto.resumen.revisiones += 1;
}

/** El correo `finDelDescuento`, una vez por suscripción: el descuento termina con el período que ya pagó. */
async function avisarElFinDelDescuento(s: Suscripcion, monto: number, contexto: Contexto): Promise<void> {
  const clientaId = idDeRelacion(s.clienta)!;
  const para = await destinatariosDeLaSuscripcion(contexto.req, clientaId, s);
  if (para.length === 0) return;
  const clienta = await contexto.req.payload.findByID({ collection: "clientas", id: clientaId, depth: 0, overrideAccess: true, req: contexto.req });
  const termina = s.pagadoHasta == null ? contexto.ahora : new Date(s.pagadoHasta);
  const resultado = await avisar(
    contexto.req,
    {
      tipo: "finDelDescuento",
      objeto: `suscripcion:${s.id}`,
      momento: `cupon:${idDeRelacion(s.cupon) ?? "copiado"}`,
      para,
      valores: { ...valoresDeLaClienta(contexto.req, clienta), monto: textoDePesos(monto), fecha: textoDeFecha(termina) },
    },
    contexto.deps,
  );
  if (resultado === "enviado") contexto.resumen.avisos += 1;
}

/** Las suscripciones que pueden cambiar de monto: las vivas que no son cortesía. Una cortesía no se toca nunca, aunque antes pagara. */
async function suscripcionesQuePagan(req: PayloadRequest): Promise<Suscripcion[]> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }, { medio: { not_equals: "cortesia" } }] },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs;
}

async function laVigente(req: PayloadRequest, ahora: Date): Promise<ListaDePrecios | null> {
  try {
    return await listaVigente(req, ahora);
  } catch (error) {
    if (error instanceof SinListaVigente) return null;
    throw error;
  }
}

/**
 * Avisa los aumentos, los aplica cuando su aviso cumple el plazo, termina los cupones y aplica los cambios de plan pedidos, suscripción por
 * suscripción (ver arriba). Devuelve cuántos correos salieron, cuántos montos cambiaron, cuántas revisiones abrió y cuántas suscripciones
 * fallaron.
 */
export async function aplicarAumentos(payload: Payload, deps: Dependencias): Promise<ResumenDeAumentos> {
  const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  const ahora = deps.reloj.ahora();
  const vigente = await laVigente(req, ahora);
  const proxima = await proximaLista(req, ahora);
  const contexto: Contexto = {
    req,
    ahora,
    dias: await diasDeCobros(req),
    vigente,
    listasParaAvisar: [vigente, proxima].filter((lista): lista is ListaDePrecios => lista !== null),
    deps,
    resumen: { avisos: 0, montosCambiados: 0, revisiones: 0, fallidas: 0 },
  };

  for (const s of await suscripcionesQuePagan(req)) {
    try {
      await ajustarUna(payload, s, contexto);
    } catch (error) {
      contexto.resumen.fallidas += 1;
      payload.logger.error({ suscripcion: s.id, error: error instanceof Error ? error.name : "error desconocido" }, "El monto de una suscripción no se pudo ajustar: sigue con la próxima.");
    }
  }
  return contexto.resumen;
}

/** Un aumento de precio que una suscripción todavía no recibió por correo (D83, ruling de las tareas 17 y 18). */
export interface AumentoSinAvisar {
  /** El primer instante del día de vigencia de la lista, en Argentina. */
  vigenteDesde: string;
  /** Lo que pasaría a pagar por período con esa lista, con lo que le quede del cupón. */
  monto: number;
}

/**
 * Las listas que le cambian el precio a esta suscripción y cuyo aviso no le llegó: no salió (sin adaptador de correo), el adaptador lo
 * rechazó, o no tenía a quién mandárselo. Mira la lista vigente y la próxima que ya empezó a avisarse (`primerAvisoEn`); una próxima que
 * `cobros:avanzar` todavía no avisó a nadie no cuenta, porque su aviso sale a tiempo. Una cortesía no tiene aumentos. Lo muestra el panel
 * a quien ve los cobros, para que un aumento no llegue sin que nadie lo diga. Lee como sistema, con la petición de quien llama.
 */
export async function aumentosSinAvisar(req: PayloadRequest, s: Suscripcion, ahora: Date): Promise<AumentoSinAvisar[]> {
  if (s.medio === "cortesia") return [];
  const listas = [await laVigente(req, ahora), await proximaLista(req, ahora, { soloAvisada: true })].filter(
    (lista): lista is ListaDePrecios => lista !== null && afectadaPor(s, lista, ahora),
  );
  if (listas.length === 0) return [];
  const pagados = await periodosPagados(req, s);
  const sinAvisar: AumentoSinAvisar[] = [];
  for (const lista of listas) {
    if ((await filaDelAumento(req, s, lista))?.enviadoEn != null) continue;
    sinAvisar.push({ vigenteDesde: inicioDeLaVigencia(lista).toISOString(), monto: conCupon(precioEn(lista, s.plan, s.periodicidad), s, pagados) });
  }
  return sinAvisar;
}
