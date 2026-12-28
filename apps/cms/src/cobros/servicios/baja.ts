import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { diasDeCobros } from "../../globals/Parametros";
import { clientaDelEspacio } from "../../panel/filtroDelEspacio";
import type { Cobro, Suscripcion } from "../../payload-types";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { exigir } from "../../permisos/acceso";
import { PermisoDenegado, ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import { calcularEstado } from "../dominio/estados";
import type { DiasDeCobro, EstadoDeSuscripcion } from "../dominio/estados";
import { finDelDiaArgentino, sumarDias } from "../dominio/periodos";
import { anotarSuceso } from "../eventos";
import type { DependenciasDeCobros } from "../puertos";
import { abrirRevision } from "./aplicarPagoGuardado";
import { nombreDelSitio, textoDeFecha, textoDePesos } from "./avisar";
import { conCandado } from "./candado";
import { DebitoPidiendose, cancelarDebitoAnterior, pasarDebitosACancelando } from "./debitos";
import { completarDebitoCortado, esUnaNegativa, pedirDebito, quienOpera, suscripcionTerminada } from "./iniciarSuscripcion";
import { aSuscripcionParaEstado } from "./servicioDisponible";

/**
 * La baja, deshacerla y el arrepentimiento (diseño de suscripciones y cobros, sección 14; D13, D14, D40, D43, D47, D55).
 *
 * - **La baja** (`darDeBaja`): la clienta confirma escribiendo el nombre del sitio. En el mismo pedido escribe `bajaPedidaEn`, el motivo y
 *   **`terminadaEn = pagadoHasta`** (D40): desde ese momento ningún pago extiende, aunque el sitio siga en el aire hasta esa fecha. Cada
 *   débito no cancelado pasa a `cancelando` y su cancelación se pide **en el momento**, después de confirmar (D47, D49); lo que no entra lo
 *   repite la conciliación. Anota `bajaPedida` con esa fecha (el correo `bajaConfirmada`). Que la suscripción terminó (`dadaDeBaja`, con
 *   `seBorraDesde` y el suceso `suscripcionDadaDeBaja` con la causa `baja`) lo escribe `cobros:avanzar` cuando llega `terminadaEn`; si ya
 *   llegó al pedirla (no quedaba período pagado: una cortesía, una pendiente, una en la gracia), lo escribe la baja en el momento.
 * - **Deshacerla** (`deshacerLaBaja`): mientras no pasó `terminadaEn`, borra la baja y, en una suscripción por débito automático, pide un
 *   débito nuevo que empieza en `pagadoHasta` (`pedirDebito`, D47): el de antes ya se canceló y Mercado Pago pide autorizar el nuevo.
 * - **El arrepentimiento** (`arrepentirse`): dentro de `diasDeArrepentimiento` días corridos desde el primer pago, contados hasta el fin del
 *   día de Argentina (D50), escribe el estado `dadaDeBaja` y `terminadaEn = ahora` (el sitio sale del aire en ese momento, aunque el período
 *   pagado siga), cancela los débitos como la baja y abre un `reembolsoPedido` por cada pago del período que se devuelve, con su monto en el
 *   detalle: el dinero lo devuelve una persona desde Mercado Pago (D14). Anota `suscripcionDadaDeBaja` con la causa `arrepentimiento`, que
 *   manda `arrepentimientoRecibido`: si lo dejara para `cobros:avanzar`, saldría con la causa `baja` (D83). Lo llaman el panel
 *   (`arrepentirseDesdeElPanel`) y el botón sin sesión (tarea 21b), que confirmó antes el pedido por correo.
 *
 * **Antes de cerrar los débitos, se completa el que se cortó** (D79): `completarDebitoCortado` no hace nada sobre una suscripción
 * terminada, y sin su id un débito creado en Mercado Pago no se cancela nunca. Bajo el candado no puede quedar ninguno pidiéndose: si otro
 * pedido agregó uno mientras tanto, se completa otra vez y se vuelve a probar, como al descartar una pendiente.
 *
 * **Ningún monto llega de afuera:** lo que se devuelve sale de los cobros aprobados guardados.
 */

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "reloj">;

export type OrigenDelArrepentimiento = "panel" | "sinSesion";

export const LARGO_MAXIMO_DEL_MOTIVO = 300;

export const MENSAJE_SIN_EL_NOMBRE_DEL_SITIO = "Para dar de baja, escribí el nombre del sitio tal como aparece.";
export const MENSAJE_SIN_CLIENTE_ELEGIDO = "Elegí un cliente para ver su suscripción.";
export const MENSAJE_SIN_SUSCRIPCION_VIVA = "Este cliente no tiene una suscripción para dar de baja.";
export const MENSAJE_DE_UNA_SUSCRIPCION_QUE_TERMINO = "Esta suscripción ya terminó.";
export const MENSAJE_DEL_MOTIVO = "El motivo de la baja va en hasta 300 caracteres.";
export const MENSAJE_SIN_BAJA_PARA_DESHACER = "No hay una baja para deshacer.";
export const MENSAJE_DE_LA_BAJA_CUMPLIDA = "La baja ya no se puede deshacer: el servicio terminó.";
export const MENSAJE_SIN_PAGO_PARA_ARREPENTIRSE = "Todavía no hay un pago del que arrepentirse: para irte, usá «Dar de baja el sitio».";

/** `El plazo para arrepentirse terminó el <día>.`, con el día de Argentina como lo lee la clienta. */
export function mensajeDelPlazoVencido(hasta: Date): string {
  return `El plazo para arrepentirse terminó el ${textoDeFecha(hasta)}.`;
}

/** Cuántas veces la baja y el arrepentimiento vuelven a completar un débito que otro pedido agregó mientras tanto, antes de rendirse. */
const VUELTAS = 3;

const PORQUE_DE_LA_BAJA = "Se pidió la baja: el servicio sigue hasta que termine el período pagado.";
const PORQUE_DE_LA_BAJA_EN_EL_MOMENTO = "Se pidió la baja y no quedaba período pagado.";
const PORQUE_DE_DESHACER = "Se deshizo la baja.";
const PORQUE_DEL_ARREPENTIMIENTO = "La clienta se arrepintió de la contratación.";

/** Quién queda en el historial cuando el arrepentimiento no dice quién: el botón sin sesión no tiene una persona. */
const QUIEN_SEGUN_EL_ORIGEN: Readonly<Record<OrigenDelArrepentimiento, string>> = { panel: "panel", sinSesion: "cliente sin sesión" };

async function leerSuscripcion(req: PayloadRequest, id: number): Promise<Suscripcion> {
  return req.payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true, req });
}

/**
 * La suscripción viva del cliente del espacio en que está quien pide (que ya se validó contra su alcance), leída con su propio acceso
 * (`overrideAccess: false`): dos barreras, así una persona de un cliente nunca da de baja lo de otro.
 */
async function suscripcionDelEspacio(req: PayloadRequest): Promise<Suscripcion> {
  const clientaId = await clientaDelEspacio({ req });
  if (clientaId === undefined) throw new PermisoDenegado(MENSAJE_SIN_CLIENTE_ELEGIDO);
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: false,
    req,
  });
  const suscripcion = docs[0];
  if (suscripcion === undefined) throw new ReglaIncumplida(MENSAJE_SIN_SUSCRIPCION_VIVA);
  return suscripcion;
}

/** El estado guardado es uno de los terminados: la suscripción ya no se da de baja, no se deshace ni se arrepiente. */
function terminoGuardada(s: Suscripcion): boolean {
  return (ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA as readonly string[]).includes(s.estado);
}

/** El nombre del sitio que la clienta escribe para confirmar la baja: el mismo `{sitio}` de los correos. */
export async function nombreParaLaBaja(req: PayloadRequest, s: Pick<Suscripcion, "clienta">): Promise<string> {
  const clienta = await req.payload.findByID({ collection: "clientas", id: idDeRelacion(s.clienta)!, depth: 0, overrideAccess: true, req });
  return nombreDelSitio(clienta);
}

/**
 * Hasta cuándo sigue el sitio si se da de baja ahora (sección 14, D40): el fin del período pagado, o ahora si nunca se pagó uno. Si ese fin
 * ya pasó (en la gracia), la baja termina en el momento.
 */
export function finDeLaBaja(s: Pick<Suscripcion, "pagadoHasta">, ahora: Date): Date {
  return s.pagadoHasta == null ? ahora : new Date(s.pagadoHasta);
}

/** Los cobros de período pendientes por transferencia que nadie informó: con la baja ya no hay un período siguiente que pagar. */
async function anularTransferenciasSinInformar(r: PayloadRequest, suscripcionId: number, ahora: Date, quien: string): Promise<void> {
  const { docs } = await r.payload.find({
    collection: "cobros",
    where: {
      and: [
        { suscripcion: { equals: suscripcionId } },
        { estado: { equals: "pendiente" } },
        { medio: { equals: "transferencia" } },
        { "transferencia.informadaEn": { exists: false } },
      ],
    },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req: r,
  });
  for (const cobro of docs) {
    await r.payload.update({
      collection: "cobros",
      id: cobro.id,
      data: { estado: "anulado", historial: [...(cobro.historial ?? []), { en: ahora.toISOString(), de: "pendiente", a: "anulado", quien }] },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  }
}

/**
 * Completa el débito cortado y después corre `paso` bajo el candado de la suscripción; con lo que devuelve (`paraCancelar`, los ids de los
 * débitos que pasó a `cancelando`), pide cada cancelación fuera de la transacción (D49). Un débito que otro pedido agregó mientras tanto
 * hace lanzar `DebitoPidiendose` a `pasarDebitosACancelando`, sin escribir nada: se completa de nuevo y se vuelve a probar.
 */
async function cerrarConLosDebitos<T>(
  payload: Payload,
  s: Pick<Suscripcion, "id" | "referencia">,
  deps: Dependencias,
  paso: (r: PayloadRequest) => Promise<{ paraCancelar: string[]; valor: T }>,
): Promise<T> {
  for (let vuelta = 1; ; vuelta += 1) {
    try {
      await completarDebitoCortado(payload, s.id, deps);
    } catch (error: unknown) {
      // Un 4xx dejó ese débito cancelado: Mercado Pago no creó nada y no hay nada que cancelar. Otro error sube sin cambiar nada.
      if (!esUnaNegativa(error)) throw error;
    }
    let resultado: { paraCancelar: string[]; valor: T };
    try {
      resultado = await conCandado(payload, s.referencia, paso);
    } catch (error: unknown) {
      if (!(error instanceof DebitoPidiendose) || vuelta >= VUELTAS) throw error;
      continue;
    }
    // Confirmado: la suscripción ya no cobra. Cada cancelación no lanza; si no entra, queda `cancelando` y la repite la conciliación.
    for (const idDelDebito of resultado.paraCancelar) await cancelarDebitoAnterior(payload, s.id, idDelDebito, deps);
    return resultado.valor;
  }
}

function comprobarElNombre(escrito: string, esperado: string): void {
  if (escrito.trim() !== esperado.trim()) throw new ReglaIncumplida(MENSAJE_SIN_EL_NOMBRE_DEL_SITIO);
}

function motivoDe(motivo: string | undefined): string | null {
  const recortado = motivo?.trim() ?? "";
  if (recortado.length > LARGO_MAXIMO_DEL_MOTIVO) throw new ReglaIncumplida(MENSAJE_DEL_MOTIVO);
  return recortado === "" ? null : recortado;
}

/**
 * «Dar de baja el sitio» (ver arriba). Opera quien tiene `cobros.darDeBaja`, sobre la suscripción viva del cliente del espacio. Pedirla otra
 * vez con la baja ya pedida no cambia nada. Devuelve hasta cuándo sigue el sitio.
 */
export async function darDeBaja(
  req: PayloadRequest,
  pedido: { nombreDelSitio: string; motivo?: string | undefined },
  deps: Dependencias,
): Promise<{ terminaEn: string }> {
  await exigir(req, "cobros.darDeBaja");
  const s = await suscripcionDelEspacio(req);
  comprobarElNombre(pedido.nombreDelSitio, await nombreParaLaBaja(req, s));
  const motivo = motivoDe(pedido.motivo);
  const quien = quienOpera(req);

  if (s.bajaPedidaEn != null && s.terminadaEn != null) return { terminaEn: new Date(s.terminadaEn).toISOString() };
  if (suscripcionTerminada(s, deps.reloj.ahora())) throw new ReglaIncumplida(MENSAJE_DE_UNA_SUSCRIPCION_QUE_TERMINO);

  return cerrarConLosDebitos(req.payload, s, deps, async (r) => {
    const actual = await leerSuscripcion(r, s.id);
    // Otro pedido de baja llegó primero: vale el suyo.
    if (actual.bajaPedidaEn != null && actual.terminadaEn != null) return { paraCancelar: [], valor: { terminaEn: new Date(actual.terminadaEn).toISOString() } };
    const ahora = deps.reloj.ahora();
    if (terminoGuardada(actual) || suscripcionTerminada(actual, ahora)) throw new ReglaIncumplida(MENSAJE_DE_UNA_SUSCRIPCION_QUE_TERMINO);
    const dias = await diasDeCobros(r);

    const paraCancelar = await pasarDebitosACancelando(r, s.id);
    await anularTransferenciasSinInformar(r, s.id, ahora, quien);

    const terminaEn = finDeLaBaja(actual, ahora);
    const enElMomento = terminaEn.getTime() <= ahora.getTime();
    const a: EstadoDeSuscripcion = enElMomento ? "dadaDeBaja" : actual.estado;
    await r.payload.update({
      collection: "suscripciones",
      id: s.id,
      data: {
        bajaPedidaEn: ahora.toISOString(),
        ...(motivo === null ? {} : { motivoDeBaja: motivo }),
        terminadaEn: terminaEn.toISOString(),
        ...(enElMomento ? { estado: a, seBorraDesde: sumarDias(terminaEn, dias.diasDeConservacion).toISOString() } : {}),
        historial: [
          ...(actual.historial ?? []),
          { en: ahora.toISOString(), de: actual.estado, a, porque: enElMomento ? PORQUE_DE_LA_BAJA_EN_EL_MOMENTO : PORQUE_DE_LA_BAJA, quien },
        ],
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });

    const base = { clientaId: idDeRelacion(actual.clienta)!, suscripcionId: s.id };
    await anotarSuceso(r, { tipo: "bajaPedida", ...base, terminaEn: terminaEn.toISOString() }, deps.reloj);
    if (enElMomento) await anotarSuceso(r, { tipo: "suscripcionDadaDeBaja", ...base, causa: "baja" }, deps.reloj);
    return { paraCancelar, valor: { terminaEn: terminaEn.toISOString() } };
  });
}

/** Lanza si la baja de la suscripción no se puede deshacer: no hay una pedida o su período ya terminó. */
function comprobarQueSeDeshace(s: Suscripcion, ahora: Date): void {
  if (terminoGuardada(s)) throw new ReglaIncumplida(MENSAJE_DE_LA_BAJA_CUMPLIDA);
  if (s.bajaPedidaEn == null) throw new ReglaIncumplida(MENSAJE_SIN_BAJA_PARA_DESHACER);
  if (s.terminadaEn == null || ahora.getTime() >= new Date(s.terminadaEn).getTime()) throw new ReglaIncumplida(MENSAJE_DE_LA_BAJA_CUMPLIDA);
}

/**
 * «Deshacer la baja» (ver arriba): con `cobros.darDeBaja`, mientras no pasó `terminadaEn`. Devuelve el link del débito nuevo para
 * autorizarlo en Mercado Pago; por transferencia no hay débito y no devuelve ninguno. Si el pedido del débito falla, la baja ya quedó
 * deshecha y el error sube: un corte lo completa la conciliación con la misma clave, y una negativa le abre a Axs
 * `debitoCanceladoPorMercadoPago` (D84).
 */
export async function deshacerLaBaja(req: PayloadRequest, deps: Dependencias): Promise<{ urlDePago?: string }> {
  await exigir(req, "cobros.darDeBaja");
  const s = await suscripcionDelEspacio(req);
  comprobarQueSeDeshace(s, deps.reloj.ahora());
  const quien = quienOpera(req);

  const deshecha = await conCandado(req.payload, s.referencia, async (r) => {
    const actual = await leerSuscripcion(r, s.id);
    const ahora = deps.reloj.ahora();
    comprobarQueSeDeshace(actual, ahora);
    return r.payload.update({
      collection: "suscripciones",
      id: s.id,
      data: {
        bajaPedidaEn: null,
        motivoDeBaja: null,
        terminadaEn: null,
        historial: [...(actual.historial ?? []), { en: ahora.toISOString(), de: actual.estado, a: actual.estado, porque: PORQUE_DE_DESHACER, quien }],
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  });

  if (deshecha.medio !== "automatico" || deshecha.pagadoHasta == null) return {};
  const { urlDePago } = await pedirDebito(req.payload, s.id, deps, { inicio: new Date(deshecha.pagadoHasta) });
  return { urlDePago };
}

/** El plazo del arrepentimiento de una suscripción y lo que se devuelve. */
export interface PlazoDelArrepentimiento {
  /** El primer pago: desde ahí se cuentan los días. */
  primerPago: Date;
  /** El último instante en que se puede arrepentir: el fin del día de Argentina, `diasDeArrepentimiento` días después del primer pago. */
  hasta: Date;
  /** Los cobros de período aprobados que se devuelven. */
  cobros: Cobro[];
  /** Lo que se devuelve, en pesos: la suma de esos cobros. */
  monto: number;
}

/**
 * El plazo del arrepentimiento (sección 14, D14, D50): se cuenta desde el primer pago de un período de la suscripción (el `aprobadoEn` más
 * viejo), nunca desde que se creó, y termina a las 23:59:59,999 de Argentina del día `diasDeArrepentimiento` después. Nulo si la
 * suscripción nunca pagó un período: no hay nada de qué arrepentirse ni que devolver (una cortesía, una pendiente). Lee con la `req` de
 * quien llama (la transacción del candado, o la vista de quien ya alcanzó esa suscripción).
 */
export async function plazoDelArrepentimiento(req: PayloadRequest, s: Pick<Suscripcion, "id">, dias: Pick<DiasDeCobro, "diasDeArrepentimiento">): Promise<PlazoDelArrepentimiento | null> {
  const { docs } = await req.payload.find({
    collection: "cobros",
    where: { and: [{ suscripcion: { equals: s.id } }, { concepto: { equals: "periodo" } }, { aprobadoEn: { exists: true } }] },
    sort: "aprobadoEn",
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const primero = docs[0];
  if (primero?.aprobadoEn == null) return null;
  const primerPago = new Date(primero.aprobadoEn);
  const cobros = docs.filter((cobro) => cobro.estado === "aprobado");
  return {
    primerPago,
    hasta: finDelDiaArgentino(sumarDias(primerPago, dias.diasDeArrepentimiento)),
    cobros,
    monto: cobros.reduce((suma, cobro) => suma + cobro.monto, 0),
  };
}

/** El estado con que se juzga si todavía se puede arrepentir: el calculado, así una baja cuyo período pasó ya terminó. */
function estadoDeAhora(s: Suscripcion, ahora: Date, dias: DiasDeCobro): EstadoDeSuscripcion {
  return calcularEstado(aSuscripcionParaEstado(s, false), ahora, dias);
}

/** Lanza si la suscripción ya no se puede arrepentir; si no, devuelve su plazo. */
async function comprobarElArrepentimiento(req: PayloadRequest, s: Suscripcion, ahora: Date, dias: DiasDeCobro): Promise<PlazoDelArrepentimiento> {
  const estado = estadoDeAhora(s, ahora, dias);
  if (terminoGuardada(s) || estado === "dadaDeBaja" || estado === "borrada") throw new ReglaIncumplida(MENSAJE_DE_UNA_SUSCRIPCION_QUE_TERMINO);
  const plazo = await plazoDelArrepentimiento(req, s, dias);
  if (plazo === null) throw new ReglaIncumplida(MENSAJE_SIN_PAGO_PARA_ARREPENTIRSE);
  if (ahora.getTime() > plazo.hasta.getTime()) throw new ReglaIncumplida(mensajeDelPlazoVencido(plazo.hasta));
  return plazo;
}

/**
 * El arrepentimiento (ver arriba), compartido por el panel y el botón sin sesión: no mira permisos, eso lo hace quien llama (el panel, con
 * `cobros.darDeBaja`; la tarea 21b, con el enlace de un solo uso del correo). `quien` es lo que queda en el historial; sin él, el origen.
 * Una suscripción terminada, una que nunca pagó un período o fuera de plazo se rechazan con su mensaje, sin cambiar nada.
 */
export async function arrepentirse(
  payload: Payload,
  suscripcionId: number,
  deps: Dependencias,
  origen: OrigenDelArrepentimiento,
  quien: string = QUIEN_SEGUN_EL_ORIGEN[origen],
): Promise<void> {
  const lectura = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  const fuera = await leerSuscripcion(lectura, suscripcionId);
  // Se comprueba antes de completar un débito cortado, sin candado (solo lee): un pedido fuera de plazo no llama a Mercado Pago. Lo que
  // decide se vuelve a comprobar bajo el candado.
  await comprobarElArrepentimiento(lectura, fuera, deps.reloj.ahora(), await diasDeCobros(lectura));

  await cerrarConLosDebitos(payload, fuera, deps, async (r) => {
    const actual = await leerSuscripcion(r, suscripcionId);
    const ahora = deps.reloj.ahora();
    const dias = await diasDeCobros(r);
    const plazo = await comprobarElArrepentimiento(r, actual, ahora, dias);

    const paraCancelar = await pasarDebitosACancelando(r, suscripcionId);
    await anularTransferenciasSinInformar(r, suscripcionId, ahora, quien);
    await r.payload.update({
      collection: "suscripciones",
      id: suscripcionId,
      data: {
        estado: "dadaDeBaja",
        terminadaEn: ahora.toISOString(),
        seBorraDesde: sumarDias(ahora, dias.diasDeConservacion).toISOString(),
        historial: [...(actual.historial ?? []), { en: ahora.toISOString(), de: actual.estado, a: "dadaDeBaja", porque: PORQUE_DEL_ARREPENTIMIENTO, quien }],
      },
      depth: 0,
      overrideAccess: true,
      req: r,
    });

    const clientaId = idDeRelacion(actual.clienta)!;
    for (const cobro of plazo.cobros) {
      const aprobadoEn = new Date(cobro.aprobadoEn!);
      await abrirRevision(r, "reembolsoPedido", {
        clienta: clientaId,
        cobro: cobro.id,
        suscripcion: suscripcionId,
        detalle: `Arrepentimiento: hay que devolver ${textoDePesos(cobro.monto)} del pago del ${textoDeFecha(aprobadoEn)}.`,
      });
    }
    await anotarSuceso(r, { tipo: "suscripcionDadaDeBaja", clientaId, suscripcionId, causa: "arrepentimiento" }, deps.reloj);
    return { paraCancelar, valor: undefined };
  });
}

/** «Arrepentirme de la contratación» desde el panel: con `cobros.darDeBaja`, sobre la suscripción viva del cliente del espacio. */
export async function arrepentirseDesdeElPanel(req: PayloadRequest, deps: Dependencias): Promise<void> {
  await exigir(req, "cobros.darDeBaja");
  const s = await suscripcionDelEspacio(req);
  await arrepentirse(req.payload, s.id, deps, "panel", quienOpera(req));
}
