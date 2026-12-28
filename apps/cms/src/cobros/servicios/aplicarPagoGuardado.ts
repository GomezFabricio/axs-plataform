import type { Payload, PayloadRequest, Where } from "payload";
import { diasDeCobros } from "../../globals/Parametros";
import { peticionDelSistema } from "../../permisos/actorDeSistema";
import { idDeRelacion } from "../../permisos/persona";
import type { Cobro, Suscripcion } from "../../payload-types";
import { nuevaReferencia } from "../dominio/dinero";
import type { Pesos } from "../dominio/dinero";
import { calcularEstado, estaTerminada, estadoDeMercadoPago, finDeLaConservacion, finDeLaGracia } from "../dominio/estados";
import type { DiasDeCobro, EstadoDeCobro, EstadoDeSuscripcion } from "../dominio/estados";
import { aplicarPago, esUnaLecturaVieja } from "../dominio/pagos";
import type { EfectosDeUnPago, OrigenDelPago, SuscripcionParaUnPago, TipoDeRevision } from "../dominio/pagos";
import { anotarSuceso } from "../eventos";
import type { SucesoDeCobro } from "../eventos";
import type { CobroDelDebito, DependenciasDeCobros, EstadoDelDebito, PagoDelProveedor } from "../puertos";
import { conCandado, tomarOtroCandado } from "./candado";
import { cambiarEstadoDelDebito, cancelarDebitoAnterior, pasarAVigente } from "./debitos";
import { aSuscripcionParaEstado, hayUnaTransferenciaEnEspera, situacionParaUnCobroUnico } from "./servicioDisponible";

/**
 * Aplicar lo que dijo el proveedor sobre un pago o un débito (diseño de suscripciones y cobros, sección 9, pasos 2 a 7; D29, D40, D43,
 * D47, D48, D49, D53). Lo usan el procesamiento de un aviso y la conciliación, que consultan al proveedor **antes** y le pasan lo que
 * leyeron: acá nunca se llama al proveedor dentro de la transacción.
 *
 * 1. **Identificar** (sin transacción): la suscripción por el id del débito o por la referencia; si no, el cobro único por su
 *    referencia. Si no es nuestro, `ignorado`.
 * 2. **Candado** sobre la referencia de la suscripción (o la del cobro único sin suscripción), con `conCandado`: los dos avisos de un
 *    mismo pago, con distinto `data.id`, llegan al mismo candado.
 * 3. **Releer** adentro la suscripción y el cobro. Un cobro del débito se busca por `idDelCobroDelDebito`, la clave del período (D48);
 *    una lectura del proveedor más vieja que lo guardado no se aplica (`esUnaLecturaVieja`).
 * 4. **Aplicar** con `aplicarPago` (pura), **recalcular** el estado con `calcularEstado`, abrir las revisiones y anotar los sucesos en
 *    `sucesos-pendientes`, todo en la misma transacción. Con `avisoId`, el aviso se marca `procesado` también adentro.
 * 5. Después de confirmar, pide la cancelación de los débitos que dejaron de ser vigentes (`cancelarDebitoAnterior`).
 *
 * Una transferencia que Axs confirma o rechaza desde el panel (sección 8.3, tarea 16) entra por `aplicarTransferenciaConfirmada` y
 * `aplicarTransferenciaRechazada`: el mismo `aplicarPago`, la misma extensión y las mismas revisiones, con `fuente: "panel"` y la persona
 * que la resolvió en los historiales; rechazar no cambia el estado guardado (nota a D81). Las llama `transferencias.ts` con el candado ya
 * tomado.
 *
 * Toda la hora sale de `deps.reloj`.
 */

export type FuenteDeUnCambio = "aviso" | "conciliacion";

/** Lo que el proveedor dijo, ya consultado. Un cobro del débito sin `pago` todavía no tiene ningún intento: no hay nada que aplicar. */
export interface HechoDelProveedor {
  cobroDelDebito?: CobroDelDebito;
  pago?: PagoDelProveedor;
  debito?: EstadoDelDebito;
}

export type ResultadoDeAplicar = "aplicado" | "ignorado";

export interface OpcionesDeAplicar {
  /** El aviso que trajo el hecho: se marca `procesado` en la misma transacción, y si otro ya lo procesó no se aplica de nuevo. */
  avisoId?: number;
}

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "reloj">;

type Objetivo =
  | { tipo: "suscripcion"; suscripcionId: number; clave: string }
  | { tipo: "cobroUnico"; cobroId: number; suscripcionId: number | null; clave: string };

const QUIEN = "sistema";

/** La clave del candado de un aviso: lo marcan `fallido` o `ignorado` con ella, y quien lo marca `procesado` la toma también. */
export function claveDelAviso(id: number): string {
  return `aviso:${id}`;
}

/**
 * Un cobro o un aviso de un débito que la suscripción todavía no conoce por su id, mientras tiene un débito pedido sin id que no está
 * cancelado (D79): el pedido llegó a Mercado Pago y su respuesta se perdió. No se aplica como de otro débito (quedaría `cobroDuplicado`
 * para siempre): el aviso queda `fallido` y se reintenta, y cuando `pedirDebito` (o la conciliación) completa el id, el reintento lo
 * encuentra. Su mensaje no lleva datos del cliente ni del pago.
 */
export class DebitoTodaviaSinId extends Error {
  constructor() {
    super("El débito del cobro todavía no tiene su id en la suscripción: se reintenta.");
    this.name = "DebitoTodaviaSinId";
  }
}

/** ¿La suscripción viva espera el id de un débito pedido (un corte), y este no es ninguno de los que conoce? */
function esperaElIdDeUnDebito(s: Suscripcion, idDelDebito: string, ahora: Date): boolean {
  const filas = s.debitos ?? [];
  if (filas.some((fila) => fila.idDelDebito === idDelDebito) || suscripcionTerminada(s, ahora)) return false;
  return filas.some((fila) => (fila.idDelDebito == null || fila.idDelDebito === "") && fila.estado !== "cancelado");
}

/** Un débito así no cobra más: su cobro nunca lo hace vigente (D47). */
const DEBITOS_QUE_NO_VUELVEN = ["cancelando", "cancelado"];

/** Lo que lee Axs en cada revisión. Sin datos del cliente ni del pago: los tiene el cobro o la suscripción que la revisión nombra. */
const DETALLES: Readonly<Record<TipoDeRevision, string>> = Object.freeze({
  cobroDuplicado: "Entró un pago de un débito que ya no es el vigente: no extendió el servicio y hay que devolverlo.",
  montoDistinto: "Entró un monto distinto del que se esperaba: se aplicó igual.",
  contracargo: "Mercado Pago informa un contracargo o una disputa sobre un pago aprobado.",
  reembolsoPedido: "Entró un pago sobre una suscripción terminada: no extendió el servicio y hay que devolverlo.",
  debitoCanceladoPorMercadoPago: "Mercado Pago pausó o canceló el débito vigente: el cliente tiene que cambiar su medio de pago.",
  avisoQueFalla: "Un aviso de pago falló cinco veces.",
  contenidoParaBorrar: "El contenido de este cliente se puede borrar.",
  pagoSinCobro: "Entró un pago con una referencia nuestra que no tiene cobro.",
  extraPagado: "Se pagó un extra: hay que hacerlo.",
  cancelacionQueNoEntra: "La cancelación de un débito no entra después de cinco intentos.",
});

const DETALLE_DEL_REEMBOLSO = "Mercado Pago informa que un pago aprobado se devolvió.";

const DETALLE_DE_UN_COBRO_ANULADO = "Entró un pago por el link de un cobro anulado: no se aplicó y hay que devolverlo.";

const DETALLE_DE_UN_COBRO_DESPUES_DEL_FIN =
  "Entró un pago de un cobro único después de que terminó la suscripción del cliente (o de que se borró su contenido): no se aplicó y hay que devolverlo.";

const DETALLE_DEL_CONTRACARGO_DEL_DOBLE_COBRO =
  "Mercado Pago informa un contracargo o una disputa sobre otro pago de un cobro que ya estaba pagado: no lo devuelvas dos veces.";

const DETALLE_DEL_DOBLE_COBRO = "Entró otro pago aprobado para un cobro que ya estaba pagado: no extendió el servicio y hay que devolverlo.";

/**
 * Abre una revisión para Axs, salvo que ya haya una abierta del mismo tipo para el mismo objeto (sección 6): el objeto es el cobro, o
 * si no la suscripción, o la clienta, o si no hay ninguno el detalle. Un `reembolsoPedido` de un cobro no se repite nunca, tampoco con
 * la de antes resuelta: el aviso del reembolso que hizo Axs no tiene que pedir otro.
 *
 * Quien la llama tiene el candado del objeto (`conCandado` con la referencia de la suscripción o del cobro): así dos procesos no abren
 * la misma a la vez. Escribe con la `req` de quien llama, dentro de su transacción. Devuelve si la abrió.
 */
export async function abrirRevision(
  req: PayloadRequest,
  tipo: TipoDeRevision,
  datos: { clienta?: number | null; cobro?: number | null; suscripcion?: number | null; detalle?: string },
): Promise<boolean> {
  const objeto: Where =
    datos.cobro != null
      ? { cobro: { equals: datos.cobro } }
      : datos.suscripcion != null
        ? { suscripcion: { equals: datos.suscripcion } }
        : datos.clienta != null
          ? { clienta: { equals: datos.clienta } }
          : { detalle: { equals: datos.detalle ?? DETALLES[tipo] } };
  const nuncaSeRepite = tipo === "reembolsoPedido" && datos.cobro != null;
  const { totalDocs } = await req.payload.count({
    collection: "revisiones-de-cobros",
    where: { and: [{ tipo: { equals: tipo } }, objeto, ...(nuncaSeRepite ? [] : [{ resueltaEn: { exists: false } }])] },
    overrideAccess: true,
    req,
  });
  if (totalDocs > 0) return false;

  await req.payload.create({
    collection: "revisiones-de-cobros",
    data: {
      tipo,
      detalle: datos.detalle ?? DETALLES[tipo],
      ...(datos.clienta != null ? { clienta: datos.clienta } : {}),
      ...(datos.cobro != null ? { cobro: datos.cobro } : {}),
      ...(datos.suscripcion != null ? { suscripcion: datos.suscripcion } : {}),
    },
    depth: 0,
    overrideAccess: true,
    req: peticionDelSistema(req),
  });
  return true;
}

function fecha(valor: string | null | undefined): Date | null {
  return typeof valor === "string" ? new Date(valor) : null;
}

function iso(valor: Date | null): string | null {
  return valor === null ? null : valor.toISOString();
}

async function primera<T>(promesa: Promise<{ docs: T[] }>): Promise<T | null> {
  return (await promesa).docs[0] ?? null;
}

/** Paso 1, sin transacción: de quién es lo que dijo el proveedor, y sobre qué referencia se toma el candado. */
async function identificar(payload: Payload, hecho: HechoDelProveedor): Promise<Objetivo | null> {
  const buscarSuscripcion = (where: Where) =>
    primera(payload.find({ collection: "suscripciones", where, limit: 1, depth: 0, overrideAccess: true, pagination: false }));

  const idDelDebito = hecho.cobroDelDebito?.idDelDebito ?? hecho.debito?.id ?? null;
  if (idDelDebito !== null) {
    const referencia = hecho.pago?.referencia ?? hecho.debito?.referencia ?? null;
    const suscripcion =
      (await buscarSuscripcion({ "debitos.idDelDebito": { equals: idDelDebito } })) ??
      (referencia === null ? null : await buscarSuscripcion({ referencia: { equals: referencia } }));
    return suscripcion === null ? null : { tipo: "suscripcion", suscripcionId: suscripcion.id, clave: suscripcion.referencia };
  }

  // Un pago sin su cobro del débito: es de un cobro único. Si su referencia es la de una suscripción, falta saber de qué período es, y
  // entrar sin el cobro del débito crearía otro período (D48): no se aplica.
  const referencia = hecho.pago?.referencia ?? null;
  if (referencia === null) return null;
  const cobro = await primera(
    payload.find({
      collection: "cobros",
      where: { referencia: { equals: referencia } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      pagination: false,
    }),
  );
  if (cobro === null) return null;
  const suscripcionId = idDeRelacion(cobro.suscripcion) ?? null;
  if (suscripcionId === null) return { tipo: "cobroUnico", cobroId: cobro.id, suscripcionId: null, clave: cobro.referencia };
  const { referencia: deLaSuscripcion } = await payload.findByID({
    collection: "suscripciones",
    id: suscripcionId,
    depth: 0,
    overrideAccess: true,
  });
  return { tipo: "cobroUnico", cobroId: cobro.id, suscripcionId, clave: deLaSuscripcion };
}

/**
 * Lo que se hace adentro del candado, con todo lo que hace falta para escribir. `paraCancelar` junta los débitos que dejaron de ser
 * vigentes, para pedir su cancelación después de confirmar.
 */
interface Contexto {
  req: PayloadRequest;
  /** De dónde vino el cambio: un aviso o la conciliación, o el panel cuando Axs confirma o rechaza una transferencia. */
  fuente: FuenteDeUnCambio | "panel";
  /** Quién queda anotado en los historiales: el sistema, o la persona que confirmó o rechazó. */
  quien: string;
  ahora: Date;
  dias: DiasDeCobro;
  reloj: Dependencias["reloj"];
  paraCancelar: string[];
}

async function suscripcionDe(contexto: Contexto, id: number): Promise<Suscripcion> {
  return contexto.req.payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true, req: contexto.req });
}

function suscripcionTerminada(s: Suscripcion, ahora: Date): boolean {
  return s.estado === "borrada" || estaTerminada(aSuscripcionParaEstado(s, false), ahora);
}

/**
 * El suceso que anota un cambio de estado de la suscripción (sección 19); nulo si ese cambio no tiene uno. `primeraVez` lo calcula quien
 * llama: es el primer período que se pagó. `hasta` es el fin del período con que se calculó el estado: la pausa lleva sus fechas.
 */
function sucesoDelCambio(s: Suscripcion, a: EstadoDeSuscripcion, primeraVez: boolean, hasta: Date, dias: DiasDeCobro): SucesoDeCobro | null {
  const base = { clientaId: idDeRelacion(s.clienta)!, suscripcionId: s.id };
  if (a === "activa") return { tipo: "suscripcionActivada", ...base, primeraVez };
  if (a === "pausada") {
    return { tipo: "suscripcionPausada", ...base, periodo: hasta.toISOString(), conservadoHasta: finDeLaConservacion(hasta, dias).toISOString() };
  }
  if (a === "dadaDeBaja") return { tipo: "suscripcionDadaDeBaja", ...base, causa: "baja" };
  return null;
}

/**
 * ¿Es el primer período que se paga (ronda 1 de la revisión de la tarea 15)? Nunca se extendió (`pagadoHasta` vacío) y ningún otro cobro de
 * período de la suscripción se aprobó antes pagando un período (con `periodoHasta`). Un cobro aprobado que no extendió (el de un débito
 * viejo, que abre `cobroDuplicado` y se devuelve) no cuenta: el primero que paga de verdad sigue siendo el primero. Se lee en la
 * transacción, sin contar el cobro que se está aplicando.
 */
async function esElPrimerPeriodoPagado(contexto: Contexto, s: Suscripcion, cobroId: number): Promise<boolean> {
  if (s.pagadoHasta != null) return false;
  const { totalDocs } = await contexto.req.payload.count({
    collection: "cobros",
    where: {
      and: [{ suscripcion: { equals: s.id } }, { concepto: { equals: "periodo" } }, { aprobadoEn: { exists: true } }, { periodoHasta: { exists: true } }, { id: { not_equals: cobroId } }],
    },
    overrideAccess: true,
    req: contexto.req,
  });
  return totalDocs === 0;
}

/**
 * Extiende el servicio hasta `pagadoHasta` (y fija el inicio si es el primer pago), recalcula el estado con el reloj, agrega el cambio
 * al historial y anota su suceso, todo en la transacción (D53). `suscripcionActivada` («saber que pagó») sale cuando la suscripción
 * vuelve a `activa` y también con el primer período pagado aunque el estado guardado ya fuera `activa`: el plan a medida queda `activa`
 * al publicarse, sin pago, y su primer pago es el que lo dice (ronda 1).
 */
async function extenderSuscripcion(contexto: Contexto, s: Suscripcion, cobroId: number, pagadoHasta: Date, fechaDelPago: Date): Promise<void> {
  const cambios = {
    pagadoHasta: pagadoHasta.toISOString(),
    ...(s.inicioDelServicio == null ? { inicioDelServicio: fechaDelPago.toISOString() } : {}),
  };
  const despues = { ...s, ...cambios };
  const enEspera = await hayUnaTransferenciaEnEspera(contexto.req.payload, s.id, contexto.req);
  const estado = calcularEstado(aSuscripcionParaEstado(despues, enEspera), contexto.ahora, contexto.dias);
  const cambiaDeEstado = estado !== s.estado;

  await contexto.req.payload.update({
    collection: "suscripciones",
    id: s.id,
    data: {
      ...cambios,
      ...(cambiaDeEstado
        ? {
            estado,
            historial: [
              ...(s.historial ?? []),
              { en: contexto.ahora.toISOString(), de: s.estado, a: estado, porque: "Entró un pago.", quien: contexto.quien },
            ],
          }
        : {}),
    },
    depth: 0,
    overrideAccess: true,
    req: contexto.req,
  });

  const primeraVez = await esElPrimerPeriodoPagado(contexto, s, cobroId);
  const suceso = cambiaDeEstado || (primeraVez && estado === "activa") ? sucesoDelCambio(s, estado, primeraVez, pagadoHasta, contexto.dias) : null;
  if (suceso !== null) await anotarSuceso(contexto.req, suceso, contexto.reloj);
  // El correo `pagoRecibido` (tarea 17): todo pago que extiende el período, también el que no cambia el estado.
  await anotarSuceso(contexto.req, { tipo: "pagoAprobado", clientaId: idDeRelacion(s.clienta)!, suscripcionId: s.id, cobroId }, contexto.reloj);
}

/** El cobro que se escribe: uno guardado que cambia, o uno nuevo de un período automático. */
type CobroQueSeEscribe = { guardado: Cobro } | { nuevo: { clienta: number; suscripcion: number; idDelCobroDelDebito: string; idDelDebito: string } };

/**
 * Escribe en el cobro lo que dicen los efectos, con su entrada en el historial si cambió de estado, y lo que traiga `adicionales` (el id
 * del pago del proveedor, o cómo se resolvió una transferencia). Devuelve su id. Un cobro nuevo es siempre de un pago del proveedor.
 */
async function escribirCobro(
  contexto: Contexto,
  cobro: CobroQueSeEscribe,
  efectos: EfectosDeUnPago,
  adicionales: Record<string, unknown>,
  montoDeUnoNuevo?: number,
): Promise<number> {
  const antes = "guardado" in cobro ? cobro.guardado : null;
  const cambiaDeEstado = antes === null || antes.estado !== efectos.estadoDelCobro;
  const datos = {
    ...adicionales,
    estado: efectos.estadoDelCobro,
    aprobadoEn: iso(efectos.aprobadoEn),
    ...(efectos.nuevoPagadoHasta === null
      ? {}
      : { periodoDesde: iso(efectos.periodoDesde), periodoHasta: iso(efectos.nuevoPagadoHasta), diasAdelantados: efectos.diasAdelantados }),
    ...(cambiaDeEstado
      ? {
          historial: [
            ...(antes?.historial ?? []),
            { en: contexto.ahora.toISOString(), de: antes?.estado ?? null, a: efectos.estadoDelCobro, fuente: contexto.fuente, quien: contexto.quien },
          ],
        }
      : {}),
  };

  if (antes !== null) {
    await contexto.req.payload.update({ collection: "cobros", id: antes.id, data: datos, depth: 0, overrideAccess: true, req: contexto.req });
    return antes.id;
  }
  const { nuevo } = cobro as Extract<CobroQueSeEscribe, { nuevo: unknown }>;
  if (montoDeUnoNuevo === undefined) throw new RangeError("Un cobro nuevo de un período necesita el monto que cobró el proveedor.");
  const creado = await contexto.req.payload.create({
    collection: "cobros",
    data: { ...nuevo, ...datos, concepto: "periodo", medio: "mercadoPago", monto: montoDeUnoNuevo, referencia: nuevaReferencia() },
    depth: 0,
    overrideAccess: true,
    req: contexto.req,
  });
  return creado.id;
}

function paraUnPago(s: Suscripcion, ahora: Date): SuscripcionParaUnPago {
  return {
    pagadoHasta: fecha(s.pagadoHasta),
    periodicidad: s.periodicidad,
    montoEsperado: s.monto as Pesos,
    medio: s.medio,
    terminada: suscripcionTerminada(s, ahora),
  };
}

function conocido(cobro: Cobro | null): { estado: EstadoDeCobro; idDelPago: string | null; aprobadoEn: Date | null } | null {
  return cobro === null ? null : { estado: cobro.estado, idDelPago: cobro.idDelPago ?? null, aprobadoEn: fecha(cobro.aprobadoEn) };
}

/**
 * Aplica un pago a un cobro que paga un período de la suscripción: lo escribe, extiende el servicio si corresponde y abre lo que pidan
 * los efectos. Una lectura vieja o un aviso que no trae nada nuevo no escriben nada.
 */
async function aplicarAlPeriodo(
  contexto: Contexto,
  s: Suscripcion,
  cobro: CobroQueSeEscribe,
  pago: PagoDelProveedor,
  origen: OrigenDelPago,
): Promise<void> {
  const antes = "guardado" in cobro ? cobro.guardado : null;
  const estado = estadoDeMercadoPago(pago.estado);
  const objeto = { clienta: idDeRelacion(s.clienta) ?? null, suscripcion: s.id };
  if (antes !== null && (await abrirSiEsUnDobleCobro(contexto, antes, pago, estado, objeto))) return;
  if (esUnaLecturaVieja(conocido(antes), { id: pago.id, estado })) return;

  const recibido = { estado, fecha: pago.fecha, monto: pago.monto, origen };
  const efectos = aplicarPago(conocido(antes), recibido, paraUnPago(s, contexto.ahora), contexto.ahora, contexto.dias);
  if (!efectos.cambio && antes?.idDelPago === pago.id) return;

  const cobroId = await escribirCobro(contexto, cobro, efectos, { idDelPago: pago.id }, pago.monto);
  if (efectos.nuevoPagadoHasta !== null) await extenderSuscripcion(contexto, s, cobroId, efectos.nuevoPagadoHasta, efectos.aprobadoEn ?? pago.fecha);
  await abrirLasRevisiones(contexto, efectos.revisiones, estado, { clienta: idDeRelacion(s.clienta) ?? null, cobro: cobroId, suscripcion: s.id });
  const periodo = periodoQueNoEntro(contexto, s, antes, efectos, origen);
  if (periodo !== null) {
    await anotarSuceso(
      contexto.req,
      {
        tipo: "cobroRechazado",
        clientaId: idDeRelacion(s.clienta)!,
        suscripcionId: s.id,
        cobroId,
        periodo: periodo.toISOString(),
        finDeLaGracia: finDeLaGracia(periodo, contexto.dias).toISOString(),
      },
      contexto.reloj,
    );
  }
}

/**
 * El fin del período que el débito vigente no pudo cobrar, de una suscripción que ya empezó; nulo si no es eso. Es el correo `cobroFallido`
 * (tarea 17): la clienta no estaba delante, como sí lo está quien paga un link. Solo la primera vez que el cobro queda rechazado; uno de una
 * suscripción terminada o que nunca empezó no avisa nada. El período se fija acá, al anotar el suceso, y no cuando se entrega.
 */
function periodoQueNoEntro(contexto: Contexto, s: Suscripcion, antes: Cobro | null, efectos: EfectosDeUnPago, origen: OrigenDelPago): Date | null {
  const hasta = s.pagadoHasta ?? s.inicioDelServicio;
  const noEntro =
    origen === "debitoVigente" && efectos.estadoDelCobro === "rechazado" && antes?.estado !== "rechazado" && !suscripcionTerminada(s, contexto.ahora);
  return noEntro && hasta != null ? new Date(hasta) : null;
}

/**
 * Otro pago sobre un cobro ya aprobado (nota a D48, rondas 2 y 3). El id del pago aprobado no se reemplaza, el cobro no cambia y no se
 * extiende otra vez, pero Axs tiene que enterarse: otro pago aprobado es un doble cobro y abre `cobroDuplicado` (hay que devolverlo); un
 * contracargo o una disputa de ese otro pago abren `contracargo`, así Axs no lo devuelve dos veces. Ninguna repite una abierta.
 * Devuelve si era otro pago con dinero sobre un cobro aprobado (lo demás lo juzga `esUnaLecturaVieja`).
 */
async function abrirSiEsUnDobleCobro(
  contexto: Contexto,
  antes: Cobro,
  pago: PagoDelProveedor,
  estado: EstadoDeCobro,
  objeto: { clienta: number | null; suscripcion: number | null },
): Promise<boolean> {
  const otroPago = antes.aprobadoEn != null && antes.idDelPago != null && antes.idDelPago !== pago.id;
  if (!otroPago) return false;
  if (estado === "aprobado") {
    await abrirRevision(contexto.req, "cobroDuplicado", { ...objeto, cobro: antes.id, detalle: DETALLE_DEL_DOBLE_COBRO });
    return true;
  }
  if (estado === "contracargo" || estado === "enDisputa") {
    await abrirRevision(contexto.req, "contracargo", { ...objeto, cobro: antes.id, detalle: DETALLE_DEL_CONTRACARGO_DEL_DOBLE_COBRO });
    return true;
  }
  return false;
}

async function abrirLasRevisiones(
  contexto: Contexto,
  revisiones: readonly TipoDeRevision[],
  estado: EstadoDeCobro,
  objeto: { clienta: number | null; cobro: number; suscripcion: number | null },
): Promise<void> {
  for (const tipo of revisiones) {
    const detalle = tipo === "reembolsoPedido" && estado === "reembolsado" ? DETALLE_DEL_REEMBOLSO : DETALLES[tipo];
    await abrirRevision(contexto.req, tipo, { ...objeto, detalle });
  }
}

/**
 * Un cobro de un débito (D47, D48): solo un cobro del débito vigente extiende; el de uno que se está cancelando o ya se canceló abre
 * `cobroDuplicado`. El de un débito nuevo que todavía espera su autorización (pedido, pendiente, autorizado o pausado y no vigente)
 * prueba que la clienta lo autorizó: el aviso de su pago llegó antes que el de su débito. Pasa a vigente como si hubiera llegado
 * aquel (`pasarAVigente`, y el anterior a cancelar después de confirmar) y el pago se aplica como de un débito vigente (D77). Pasa a
 * vigente con el estado que el proveedor ya dijo de él: uno pausado sigue pausado y abre `debitoCanceladoPorMercadoPago`, como cuando
 * el aviso de un débito vigente dice que se pausó; cualquier otro, autorizado (el cobro prueba la autorización).
 */
async function aplicarCobroDelDebito(contexto: Contexto, leida: Suscripcion, cobroDelDebito: CobroDelDebito, pago: PagoDelProveedor): Promise<void> {
  let s = leida;
  if (esperaElIdDeUnDebito(s, cobroDelDebito.idDelDebito, contexto.ahora)) throw new DebitoTodaviaSinId();
  const fila = (s.debitos ?? []).find((una) => una.idDelDebito === cobroDelDebito.idDelDebito);
  const esperaSuAutorizacion = fila !== undefined && fila.vigente !== true && !DEBITOS_QUE_NO_VUELVEN.includes(fila.estado);
  if (esperaSuAutorizacion && !suscripcionTerminada(s, contexto.ahora)) {
    const pausado = fila.estado === "pausado";
    const anterior = await pasarAVigente(contexto.req, s.id, cobroDelDebito.idDelDebito, pausado ? "pausado" : "autorizado");
    if (anterior?.idDelDebito) contexto.paraCancelar.push(anterior.idDelDebito);
    if (pausado) {
      await abrirRevision(contexto.req, "debitoCanceladoPorMercadoPago", { clienta: idDeRelacion(s.clienta) ?? null, suscripcion: s.id });
    }
    s = await suscripcionDe(contexto, s.id);
  }

  const guardado = await primera(
    contexto.req.payload.find({
      collection: "cobros",
      where: { idDelCobroDelDebito: { equals: cobroDelDebito.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      pagination: false,
      req: contexto.req,
    }),
  );
  const vigente = (s.debitos ?? []).find((fila) => fila.vigente === true)?.idDelDebito ?? null;
  const origen: OrigenDelPago = vigente !== null && vigente === cobroDelDebito.idDelDebito ? "debitoVigente" : "debitoNoVigente";
  const cobro: CobroQueSeEscribe =
    guardado !== null
      ? { guardado }
      : {
          nuevo: {
            clienta: idDeRelacion(s.clienta)!,
            suscripcion: s.id,
            idDelCobroDelDebito: cobroDelDebito.id,
            idDelDebito: cobroDelDebito.idDelDebito,
          },
        };
  await aplicarAlPeriodo(contexto, s, cobro, pago, origen);
}

/**
 * Lo que el proveedor dice de un débito (tópico `subscription_preapproval`, sección 9). El vigente que Mercado Pago pausó o canceló
 * abre `debitoCanceladoPorMercadoPago`; uno nuevo que la clienta autorizó pasa a vigente y el viejo a `cancelando` (sección 8.5); el
 * que se está cancelando queda cancelado cuando el proveedor lo confirma, y si sigue vivo se le vuelve a pedir la cancelación. Un
 * débito autorizado de una suscripción terminada no pasa a vigente: se cancela.
 */
async function aplicarDebito(contexto: Contexto, s: Suscripcion, debito: EstadoDelDebito): Promise<void> {
  if (esperaElIdDeUnDebito(s, debito.id, contexto.ahora)) throw new DebitoTodaviaSinId();
  const fila = (s.debitos ?? []).find((una) => una.idDelDebito === debito.id);
  if (fila === undefined || fila.estado === "cancelado") return;

  if (fila.estado === "cancelando") {
    if (debito.estado === "cancelado") await cambiarEstadoDelDebito(contexto.req, s.id, debito.id, "cancelado", contexto.ahora);
    else contexto.paraCancelar.push(debito.id);
    return;
  }

  if (fila.vigente === true) {
    if (debito.estado === fila.estado) return;
    await cambiarEstadoDelDebito(contexto.req, s.id, debito.id, debito.estado, contexto.ahora);
    if (debito.estado === "pausado" || debito.estado === "cancelado") {
      await abrirRevision(contexto.req, "debitoCanceladoPorMercadoPago", { clienta: idDeRelacion(s.clienta) ?? null, suscripcion: s.id });
    }
    return;
  }

  if (debito.estado === "autorizado" && suscripcionTerminada(s, contexto.ahora)) {
    contexto.paraCancelar.push(debito.id);
    return;
  }
  if (debito.estado === "autorizado") {
    const anterior = await pasarAVigente(contexto.req, s.id, debito.id, "autorizado");
    if (anterior?.idDelDebito) contexto.paraCancelar.push(anterior.idDelDebito);
    return;
  }
  if (debito.estado !== fila.estado) await cambiarEstadoDelDebito(contexto.req, s.id, debito.id, debito.estado, contexto.ahora);
}

/** Un cobro sin período (el diseño, una mitad o un extra): de la «suscripción» solo cuenta el monto esperado, que es el del cobro. */
function sinPeriodo(cobro: Cobro): SuscripcionParaUnPago {
  return { pagadoHasta: null, periodicidad: "mensual", montoEsperado: cobro.monto as Pesos, medio: "automatico", terminada: false };
}

/** De los efectos de un pago sin período se usan el estado, `aprobadoEn` y las revisiones: nunca extiende nada. */
function sinExtender(efectos: EfectosDeUnPago): EfectosDeUnPago {
  return { ...efectos, nuevoPagadoHasta: null, periodoDesde: null, diasAdelantados: 0 };
}

/**
 * Un pago de un cobro único (Checkout Pro). Uno que paga un período extiende como cualquier pago (`origen: cobroUnico`); el diseño y
 * los extras no extienden nada: de sus efectos se usan el estado, `aprobadoEn` y las revisiones.
 */
async function aplicarCobroUnico(contexto: Contexto, cobroId: number, pago: PagoDelProveedor): Promise<void> {
  const guardado = await contexto.req.payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true, req: contexto.req });
  const suscripcionId = idDeRelacion(guardado.suscripcion) ?? null;
  if (guardado.concepto === "periodo" && suscripcionId !== null) {
    await aplicarAlPeriodo(contexto, await suscripcionDe(contexto, suscripcionId), { guardado }, pago, "cobroUnico");
    return;
  }

  const estado = estadoDeMercadoPago(pago.estado);
  // Un cobro anulado (el diseño o un extra que cubrió una cortesía, D89 ronda 1) no se reabre con un pago que llegó tarde por su link: el
  // cobro queda como está, nada se aprueba ni suma un lugar, y el dinero lo devuelve una persona.
  if (guardado.estado === "anulado") {
    if (estado === "aprobado") {
      await abrirRevision(contexto.req, "reembolsoPedido", {
        clienta: idDeRelacion(guardado.clienta) ?? null,
        cobro: guardado.id,
        detalle: `${DETALLE_DE_UN_COBRO_ANULADO} Pago ${pago.id}.`,
      });
    }
    return;
  }
  const objeto = { clienta: idDeRelacion(guardado.clienta) ?? null, suscripcion: suscripcionId };
  if (await abrirSiEsUnDobleCobro(contexto, guardado, pago, estado, objeto)) return;
  if (esUnaLecturaVieja(conocido(guardado), { id: pago.id, estado })) return;
  const recibido = { estado, fecha: pago.fecha, monto: pago.monto, origen: "cobroUnico" as const };
  const efectos = aplicarPago(conocido(guardado), recibido, sinPeriodo(guardado), contexto.ahora, contexto.dias);
  if (!efectos.cambio && guardado.idDelPago === pago.id) return;
  if (await anularSiTermino(contexto, guardado, efectos, `Pago ${pago.id}.`)) return;
  await escribirCobro(contexto, { guardado }, sinExtender(efectos), { idDelPago: pago.id });
  await abrirLasRevisiones(contexto, efectos.revisiones, estado, {
    clienta: idDeRelacion(guardado.clienta) ?? null,
    cobro: guardado.id,
    suscripcion: suscripcionId,
  });
  // La primera vez que el cobro pasa a aprobado (`aprobadoEn` se escribe una sola vez): un pago repetido o una lectura vieja no llegan acá.
  if (guardado.concepto === "extra" && guardado.aprobadoEn == null && efectos.aprobadoEn !== null) await alAprobarseUnExtra(contexto, guardado);
}

/**
 * La primera aprobación de un cobro único cuando al cliente ya no le sirve (ola final de la revisión de la rama, D40, D43): su suscripción
 * terminó (o no tiene una viva) o su contenido se borró. El pago no se aplica: el cobro pasa a `anulado` (nada lo cuenta como pagado: ni el
 * diseño ni un extra, que no suma un lugar ni abre `extraPagado`) y se abre `reembolsoPedido` con lo que lo identifica, una sola vez: otro
 * aviso del mismo pago encuentra el cobro anulado y no abre otra. Una baja con período por delante todavía no terminó: lo pendiente se
 * paga. Devuelve si lo anuló. Quien llama tiene el candado del cobro.
 */
async function anularSiTermino(contexto: Contexto, cobro: Cobro, efectos: EfectosDeUnPago, deQuePago: string): Promise<boolean> {
  const primeraAprobacion = cobro.aprobadoEn == null && efectos.aprobadoEn !== null;
  if (!primeraAprobacion) return false;
  const clienta = idDeRelacion(cobro.clienta)!;
  const situacion = await situacionParaUnCobroUnico(contexto.req, clienta, contexto.ahora);
  if (situacion !== "borrado" && situacion !== "sinServicio") return false;
  await contexto.req.payload.update({
    collection: "cobros",
    id: cobro.id,
    data: {
      estado: "anulado",
      historial: [
        ...(cobro.historial ?? []),
        { en: contexto.ahora.toISOString(), de: cobro.estado, a: "anulado", fuente: contexto.fuente, quien: contexto.quien },
      ],
    },
    depth: 0,
    overrideAccess: true,
    req: contexto.req,
  });
  await abrirRevision(contexto.req, "reembolsoPedido", { clienta, cobro: cobro.id, detalle: `${DETALLE_DE_UN_COBRO_DESPUES_DEL_FIN} ${deQuePago}` });
  return true;
}

/**
 * Lo que pasa al aprobarse un extra (sección 8.4, D19). La sección adicional suma un lugar al cliente, como sistema y en la misma
 * transacción que el cobro; los demás son trabajo de Axs y abren `extraPagado`. Corre una sola vez por cobro: quien llama mira que sea
 * la primera aprobación, con el candado del cobro tomado.
 */
async function alAprobarseUnExtra(contexto: Contexto, cobro: Cobro): Promise<void> {
  const clientaId = idDeRelacion(cobro.clienta)!;
  if (cobro.extra === "seccionAdicional") {
    await sumarUnLugar(contexto.req, clientaId);
    return;
  }
  await abrirRevision(contexto.req, "extraPagado", { clienta: clientaId, cobro: cobro.id });
}

/**
 * Suma un lugar adicional al cliente (`clientas.lugaresAdicionales`), directo en la base con la petición del candado: la colección de
 * clientes tiene hooks de su registro de cambios que no son de esto, y un lugar comprado lo escribe el sistema. Dos secciones del mismo
 * cliente se aprueban con candados distintos (uno por cobro), así que antes de leer se toma el del cliente: sin él, las dos leerían el
 * mismo número y una suma se perdería.
 */
async function sumarUnLugar(req: PayloadRequest, clientaId: number): Promise<void> {
  await tomarOtroCandado(req, `lugares:${clientaId}`);
  const clienta = (await req.payload.db.findOne({ collection: "clientas", where: { id: { equals: clientaId } }, req })) as { lugaresAdicionales?: number | null } | null;
  if (clienta === null) throw new RangeError("El cliente del cobro no existe.");
  await req.payload.db.updateOne({
    collection: "clientas",
    id: clientaId,
    data: { lugaresAdicionales: (clienta.lugaresAdicionales ?? 0) + 1 },
    req,
  });
}

/**
 * Aplica lo que el proveedor dijo (ya consultado, fuera de toda transacción) con el candado de la suscripción o del cobro único.
 * Devuelve `ignorado` si no es nuestro. La conciliación la llama con `fuente: "conciliacion"`.
 */
export async function aplicarPagoDelProveedor(
  payload: Payload,
  hecho: HechoDelProveedor,
  fuente: FuenteDeUnCambio,
  deps: Dependencias,
  opciones: OpcionesDeAplicar = {},
): Promise<ResultadoDeAplicar> {
  const objetivo = await identificar(payload, hecho);
  if (objetivo === null) return "ignorado";

  const paraCancelar: string[] = [];
  await conCandado(payload, objetivo.clave, async (req) => {
    const { avisoId } = opciones;
    if (avisoId !== undefined) {
      const aviso = await req.payload.findByID({ collection: "avisos-de-pago", id: avisoId, depth: 0, overrideAccess: true, req });
      // El candado del aviso, después del de la suscripción: quien lo marca `fallido` o `ignorado` espera a que esto confirme y relee.
      await tomarOtroCandado(req, claveDelAviso(avisoId));
      // Otro proceso lo terminó mientras este consultaba: lo aplicado ya está.
      if (aviso.estado === "procesado") return;
    }
    const contexto: Contexto = { req, fuente, quien: QUIEN, ahora: deps.reloj.ahora(), dias: await diasDeCobros(req), reloj: deps.reloj, paraCancelar };

    if (objetivo.tipo === "cobroUnico") {
      if (hecho.pago !== undefined) await aplicarCobroUnico(contexto, objetivo.cobroId, hecho.pago);
    } else {
      if (hecho.debito !== undefined) await aplicarDebito(contexto, await suscripcionDe(contexto, objetivo.suscripcionId), hecho.debito);
      if (hecho.cobroDelDebito !== undefined && hecho.pago !== undefined) {
        await aplicarCobroDelDebito(contexto, await suscripcionDe(contexto, objetivo.suscripcionId), hecho.cobroDelDebito, hecho.pago);
      }
    }

    if (avisoId !== undefined) {
      await req.payload.update({
        collection: "avisos-de-pago",
        id: avisoId,
        data: { estado: "procesado", procesadoEn: contexto.ahora.toISOString() },
        depth: 0,
        overrideAccess: true,
        req,
      });
    }
  });

  // Después de confirmar: el proveedor nunca se llama con el candado tomado (D49). Si la cancelación no entra, queda `cancelando` y la
  // conciliación la repite.
  if (objetivo.tipo === "suscripcion") {
    for (const idDelDebito of paraCancelar) {
      try {
        await cancelarDebitoAnterior(payload, objetivo.suscripcionId, idDelDebito, deps);
      } catch (error) {
        payload.logger.error(
          { error: error instanceof Error ? error.name : "error desconocido" },
          "No se pudo pedir la cancelación de un débito: la repite la conciliación.",
        );
      }
    }
  }
  return "aplicado";
}

/** Quien confirma o rechaza una transferencia desde el panel (sección 8.3, D81): una persona de Axs, nunca el sistema. */
export interface QuienResuelve {
  /** Como lo anota el historial: `usuario <id>`. */
  quien: string;
  personaId: number;
  /** La copia en texto que queda aunque se borre a la persona (`confirmadaPor` queda vacía, D81). */
  correo: string;
}

async function contextoDelPanel(req: PayloadRequest, quien: string, reloj: Dependencias["reloj"]): Promise<Contexto> {
  return { req, fuente: "panel", quien, ahora: reloj.ahora(), dias: await diasDeCobros(req), reloj, paraCancelar: [] };
}

/**
 * Aplica una transferencia que Axs confirmó (sección 8.3, D39): el cobro pasa a `aprobado` por el mismo camino que un pago del
 * proveedor (`aplicarPago`, `extenderSuscripcion` y las revisiones), con `informadaEn` como fecha del pago y no el día en que se confirma.
 * El monto es el del cobro, que nunca llega de afuera, y es también el que se esperaba. Un cobro de período extiende la suscripción y
 * recalcula su estado; el diseño, sus mitades y los extras solo quedan aprobados (un extra abre lo suyo, como al pagarse por Mercado
 * Pago). El cobro anota quién la confirmó (`confirmadaPor`, `confirmadaEn` y la copia en texto de su correo) y su historial dice
 * `fuente: "panel"` y quién.
 *
 * Quien llama tiene el candado del cobro (el de su suscripción, si tiene una) y le pasa su `req`: todo va en esa transacción. Ya
 * comprobó que el cobro es una transferencia `pendiente` e informada.
 */
export async function aplicarTransferenciaConfirmada(
  req: PayloadRequest,
  cobro: Cobro,
  quienResuelve: QuienResuelve,
  deps: Pick<DependenciasDeCobros, "reloj">,
): Promise<void> {
  const informadaEn = fecha(cobro.transferencia?.informadaEn);
  if (informadaEn === null) throw new RangeError("Una transferencia se confirma con la fecha en que se informó.");
  const contexto = await contextoDelPanel(req, quienResuelve.quien, deps.reloj);
  const resolucion = {
    transferencia: {
      ...cobro.transferencia,
      confirmadaPor: quienResuelve.personaId,
      confirmadaEn: contexto.ahora.toISOString(),
      correoDeQuienResolvio: quienResuelve.correo,
    },
  };
  const recibido = { estado: "aprobado" as const, fecha: informadaEn, monto: cobro.monto as Pesos, origen: "transferencia" as const };
  const clienta = idDeRelacion(cobro.clienta) ?? null;
  const suscripcionId = idDeRelacion(cobro.suscripcion) ?? null;

  if (cobro.concepto === "periodo" && suscripcionId !== null) {
    const s = await suscripcionDe(contexto, suscripcionId);
    const conElMontoDelCobro = { ...paraUnPago(s, contexto.ahora), montoEsperado: cobro.monto as Pesos };
    const efectos = aplicarPago(conocido(cobro), recibido, conElMontoDelCobro, contexto.ahora, contexto.dias);
    await escribirCobro(contexto, { guardado: cobro }, efectos, resolucion);
    if (efectos.nuevoPagadoHasta !== null) await extenderSuscripcion(contexto, s, cobro.id, efectos.nuevoPagadoHasta, efectos.aprobadoEn ?? informadaEn);
    await abrirLasRevisiones(contexto, efectos.revisiones, "aprobado", { clienta, cobro: cobro.id, suscripcion: s.id });
    return;
  }

  const efectos = aplicarPago(conocido(cobro), recibido, sinPeriodo(cobro), contexto.ahora, contexto.dias);
  // Un cobro único confirmado cuando la suscripción del cliente ya terminó (una mitad informada antes de arrepentirse) no se aplica: se
  // anula y se devuelve, como uno que entra por Mercado Pago. La resolución (quién la confirmó) queda escrita igual.
  if (await anularSiTermino(contexto, cobro, efectos, "Transferencia confirmada desde el panel.")) {
    await req.payload.update({ collection: "cobros", id: cobro.id, data: resolucion, depth: 0, overrideAccess: true, req });
    return;
  }
  await escribirCobro(contexto, { guardado: cobro }, sinExtender(efectos), resolucion);
  await abrirLasRevisiones(contexto, efectos.revisiones, "aprobado", { clienta, cobro: cobro.id, suscripcion: suscripcionId });
  if (cobro.concepto === "extra" && cobro.aprobadoEn == null && efectos.aprobadoEn !== null) await alAprobarseUnExtra(contexto, cobro);
}

/**
 * Aplica una transferencia que Axs rechazó (sección 8.3, D39, nota a D81): el cobro pasa a `rechazado` con el motivo y la copia en texto
 * de quién la rechazó, su historial dice `fuente: "panel"` y quién, y se anota el suceso `transferenciaRechazada` (el correo con el motivo
 * lo manda quien lo escucha). **No toca el estado guardado de la suscripción:** sus cambios y sus efectos (el correo de cada paso, las
 * revisiones de `vencida`) son de `cobros:avanzar`, que los ve por la diferencia con lo guardado. El sitio sale del aire en el momento
 * igual: `servicioDisponible` calcula con los datos, y la transferencia ya no espera.
 *
 * Quien llama tiene el candado y le pasa su `req`; ya comprobó que el cobro es una transferencia `pendiente` e informada.
 */
export async function aplicarTransferenciaRechazada(
  req: PayloadRequest,
  cobro: Cobro,
  motivo: string,
  quienResuelve: QuienResuelve,
  deps: Pick<DependenciasDeCobros, "reloj">,
): Promise<void> {
  const ahora = deps.reloj.ahora();
  await req.payload.update({
    collection: "cobros",
    id: cobro.id,
    data: {
      estado: "rechazado",
      transferencia: { ...cobro.transferencia, motivoDelRechazo: motivo, correoDeQuienResolvio: quienResuelve.correo },
      historial: [...(cobro.historial ?? []), { en: ahora.toISOString(), de: cobro.estado, a: "rechazado", fuente: "panel", quien: quienResuelve.quien }],
    },
    depth: 0,
    overrideAccess: true,
    req,
  });
  const suceso: SucesoDeCobro = {
    tipo: "transferenciaRechazada",
    clientaId: idDeRelacion(cobro.clienta)!,
    suscripcionId: idDeRelacion(cobro.suscripcion) ?? null,
    cobroId: cobro.id,
  };
  await anotarSuceso(req, suceso, deps.reloj);
}
