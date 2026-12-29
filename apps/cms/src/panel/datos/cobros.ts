import type { ClaveDePlan, Periodicidad } from "@axs/cms-client/claves";
import type { PayloadRequest, Where } from "payload";
import { ESTADOS_DE_SUSCRIPCION, calcularEstado, sePuedeBorrarElContenido, tienePeriodicidadQueNoSeAplica } from "../../cobros/dominio/estados";
import type { DiasDeCobro, EstadoDeSuscripcion } from "../../cobros/dominio/estados";
import { diaArgentino } from "../../cobros/dominio/periodos";
import { aumentosSinAvisar } from "../../cobros/servicios/aumentos";
import type { AumentoSinAvisar } from "../../cobros/servicios/aumentos";
import { textoDeFecha } from "../../cobros/servicios/avisar";
import { suscripcionTerminada } from "../../cobros/servicios/iniciarSuscripcion";
import { aSuscripcionParaEstado } from "../../cobros/servicios/servicioDisponible";
import type { TipoDeRevision } from "../../cobros/dominio/pagos";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { diasDeCobros } from "../../globals/Parametros";
import type { Cobro, RevisionDeCobro, Suscripcion } from "../../payload-types";
import { puede } from "../../permisos/motor";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import type { Persona } from "../../permisos/tipos";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * Lo que leen las vistas de cobros del espacio Axs (diseño de suscripciones y cobros, sección 12): «Cobros», la ficha de una suscripción y
 * «Para revisar», más lo que suman el menú, el inicio de Axs y la vista Clientas. Se lee con el acceso de quien mira
 * (`overrideAccess: false`): las reglas de `suscripciones`, `cobros` y `revisiones-de-cobros` deciden lo que ve, con su `campoClienta`. Las
 * acciones que se ofrecen salen de `puede`; quien decide si se hacen es cada servicio.
 *
 * **El estado es el calculado, nunca el guardado** (`calcularEstado` con el reloj y la transferencia que espera, como
 * `servicioDisponible`): el guardado es tan nuevo como la última corrida de `cobros:avanzar`.
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.cobros;
const TEXTOS_DE_LA_SUSCRIPCION = TEXTOS_DEL_PANEL.axs.suscripcion;
const MS_DE_UN_DIA = 86_400_000;
/** Un tope de lo que se lee de una vez: el primer año serán decenas de clientes. */
const LIMITE = 500;

/** El orden de la lista: primero lo que pide atención. */
const ORDEN_DE_LOS_ESTADOS: readonly EstadoDeSuscripcion[] = ["enGracia", "pausada", "vencida", "pendiente", "activa", "dadaDeBaja", "borrada"];

export interface ClienteDeLaLista {
  id: number;
  nombre: string;
}

export interface FilaDeSuscripcion {
  id: number;
  clienta: ClienteDeLaLista;
  plan: ClaveDePlan;
  periodicidad: Periodicidad;
  medio: Suscripcion["medio"];
  /** El calculado con el reloj, nunca el guardado. */
  estado: EstadoDeSuscripcion;
  pagadoHasta: string | null;
  monto: number;
  /** Un aumento que no se le pudo avisar (D83): se marca en la fila. */
  aumentoSinAvisar: boolean;
  /** Tiene un cambio de plan o de periodicidad pedido (D21). */
  cambioPedido: boolean;
}

export interface TransferenciaQueEspera {
  cobroId: number;
  clienta: ClienteDeLaLista;
  /** La suscripción del cobro; nula en el diseño y los extras, que no la tienen (D80). */
  suscripcionId: number | null;
  concepto: string;
  monto: number;
  informadaEn: string;
  /** Días enteros desde que la informó (D39). */
  dias: number;
  /** Lo que escribió el cliente: de dónde y cuándo transfirió. */
  datos: string;
}

export interface ListaDeSuscripciones {
  filas: FilaDeSuscripcion[];
  /** Cuántas hay en cada estado calculado, sin el filtro. */
  cuentas: Record<EstadoDeSuscripcion, number>;
  total: number;
  /** Lo que entró en el mes de Argentina en curso: la suma de los cobros aprobados en el mes. */
  cobradoEnElMes: number;
  /** Las transferencias informadas que esperan la confirmación de Axs, la más vieja primero. */
  transferencias: TransferenciaQueEspera[];
  /** Los clientes sin suscripción viva (D57). */
  sinSuscripcion: ClienteDeLaLista[];
  /** Quien mira puede confirmar o rechazar una transferencia (`cobros.confirmarTransferencias`). */
  puedeConfirmar: boolean;
}

export interface FiltroDeLaLista {
  estado?: EstadoDeSuscripcion | null;
}

export interface OpcionesDeCobros {
  ahora?: Date;
}

const SIN_CUENTAS = (): Record<EstadoDeSuscripcion, number> =>
  Object.fromEntries(ESTADOS_DE_SUSCRIPCION.map((estado) => [estado, 0])) as Record<EstadoDeSuscripcion, number>;

function fecha(valor: string | null | undefined): Date | null {
  return typeof valor === "string" ? new Date(valor) : null;
}

async function personaQueAdministra(req: PayloadRequest): Promise<Persona | null> {
  const persona = await resolverPersona(req);
  return persona !== null && puede(persona, "cobros.administrar") ? persona : null;
}

/** Los nombres de los clientes, con el acceso de quien mira. Uno que no alcanza queda con su número. */
async function clientesPorId(req: PayloadRequest, ids: readonly number[]): Promise<Map<number, ClienteDeLaLista>> {
  const unicos = [...new Set(ids)];
  if (unicos.length === 0) return new Map();
  const { docs } = await req.payload.find({
    collection: "clientas",
    where: { id: { in: unicos } },
    select: { nombre: true },
    depth: 0,
    pagination: false,
    overrideAccess: false,
    req,
  });
  return new Map(docs.map((clienta) => [clienta.id, { id: clienta.id, nombre: clienta.nombre }]));
}

function clienteDe(mapa: ReadonlyMap<number, ClienteDeLaLista>, id: number | undefined): ClienteDeLaLista {
  if (id === undefined) return { id: 0, nombre: TEXTOS.clienteSinNombre };
  return mapa.get(id) ?? { id, nombre: TEXTOS.clienteSinNombre };
}

/** Las suscripciones con una transferencia de un período informada y sin confirmar ni rechazar: sostienen la gracia (D39). */
function suscripcionesQueEsperan(cobrosQueEsperan: readonly Cobro[]): Set<number> {
  return new Set(
    cobrosQueEsperan.flatMap((cobro) => {
      const id = idDeRelacion(cobro.suscripcion);
      return cobro.concepto === "periodo" && id !== undefined ? [id] : [];
    }),
  );
}

/** El estado calculado de una suscripción, con la transferencia que espera (D39): el mismo que usa `servicioDisponible`. */
export function estadoDe(s: Suscripcion, enEspera: boolean, ahora: Date, dias: DiasDeCobro): EstadoDeSuscripcion {
  return calcularEstado(aSuscripcionParaEstado(s, enEspera), ahora, dias);
}

/** Los cobros por transferencia informados que siguen `pendiente`, con el acceso de quien mira. */
async function transferenciasInformadas(req: PayloadRequest, donde: Where[] = []): Promise<Cobro[]> {
  const { docs } = await req.payload.find({
    collection: "cobros",
    where: { and: [{ medio: { equals: "transferencia" } }, { estado: { equals: "pendiente" } }, { "transferencia.informadaEn": { exists: true } }, ...donde] },
    sort: "transferencia.informadaEn",
    limit: LIMITE,
    depth: 0,
    overrideAccess: false,
    req,
  });
  return docs;
}

function conceptoDe(cobro: Pick<Cobro, "concepto" | "extra">): string {
  return cobro.concepto === "extra" && cobro.extra ? TEXTOS_DE_LA_SUSCRIPCION.extras[cobro.extra] : TEXTOS_DE_LA_SUSCRIPCION.conceptos[cobro.concepto];
}

function aTransferencia(cobro: Cobro, clientes: ReadonlyMap<number, ClienteDeLaLista>, ahora: Date): TransferenciaQueEspera {
  const informadaEn = cobro.transferencia!.informadaEn!;
  return {
    cobroId: cobro.id,
    clienta: clienteDe(clientes, idDeRelacion(cobro.clienta)),
    suscripcionId: idDeRelacion(cobro.suscripcion) ?? null,
    concepto: conceptoDe(cobro),
    monto: cobro.monto,
    informadaEn,
    dias: Math.max(0, Math.floor((ahora.getTime() - Date.parse(informadaEn)) / MS_DE_UN_DIA)),
    datos: cobro.transferencia?.datosQueInformo ?? "",
  };
}

/** El primer instante del mes de Argentina en curso. */
function inicioDelMes(ahora: Date): Date {
  return new Date(`${diaArgentino(ahora).slice(0, 7)}-01T00:00:00.000-03:00`);
}

async function cobradoDesde(req: PayloadRequest, desde: Date): Promise<number> {
  const { docs } = await req.payload.find({
    collection: "cobros",
    // Solo lo que sigue cobrado: un cobro devuelto (reembolsado o con contracargo) o en disputa no suma (ola final, M7).
    where: { and: [{ aprobadoEn: { greater_than_equal: desde.toISOString() } }, { estado: { equals: "aprobado" } }] },
    select: { monto: true },
    pagination: false,
    depth: 0,
    overrideAccess: false,
    req,
  });
  return docs.reduce((suma, cobro) => suma + (cobro.monto ?? 0), 0);
}

async function todasLasSuscripciones(req: PayloadRequest): Promise<Suscripcion[]> {
  const { docs } = await req.payload.find({ collection: "suscripciones", sort: "-id", limit: LIMITE, depth: 0, overrideAccess: false, req });
  return docs;
}

/**
 * Los clientes que quien mira alcanza y que no tienen una suscripción viva (ni dada de baja ni borrada, D57), por nombre; sin los
 * anonimizados por «Borrar el contenido» ni los que todavía están en alta (su vista previa se ve en «Altas», D59). Sin `cobros.ver` no lee `suscripciones` y devuelve vacío: «Sin suscripción» es un dato de cobros.
 */
export async function clientesSinSuscripcion(req: PayloadRequest): Promise<ClienteDeLaLista[]> {
  const persona = await resolverPersona(req);
  if (persona === null || !puede(persona, "cobros.ver") || !puede(persona, "clientas.ver")) return [];
  const [{ docs: clientas }, { docs: vivas }] = await Promise.all([
    req.payload.find({
      collection: "clientas",
      // Sin los anonimizados por «Borrar el contenido» ni los que todavía están en alta (su vista previa sin pagar no tiene servicio que cobrar).
      where: { and: [{ anonimizadaEn: { exists: false } }, { enAlta: { not_equals: true } }] },
      select: { nombre: true },
      depth: 0,
      pagination: false,
      overrideAccess: false,
      req,
    }),
    req.payload.find({
      collection: "suscripciones",
      where: { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } },
      select: { clienta: true },
      depth: 0,
      pagination: false,
      overrideAccess: false,
      req,
    }),
  ]);
  const conUna = new Set(vivas.flatMap((s) => (idDeRelacion(s.clienta) === undefined ? [] : [idDeRelacion(s.clienta)!])));
  return clientas
    .filter((clienta) => !conUna.has(clienta.id))
    .map((clienta) => ({ id: clienta.id, nombre: clienta.nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es") || a.id - b.id);
}

/**
 * «Cobros» (sección 12): las suscripciones con su cliente, plan, estado, pagado hasta y monto, filtradas por estado (el calculado); arriba,
 * cuántas hay en cada estado, lo cobrado en el mes, las transferencias que esperan con sus días (D39) y los clientes sin suscripción (D57).
 * Sin `cobros.administrar`, vacía.
 */
export async function listaDeSuscripciones(req: PayloadRequest, filtro: FiltroDeLaLista = {}, opciones: OpcionesDeCobros = {}): Promise<ListaDeSuscripciones> {
  const ahora = opciones.ahora ?? new Date();
  const persona = await personaQueAdministra(req);
  if (persona === null) {
    return { filas: [], cuentas: SIN_CUENTAS(), total: 0, cobradoEnElMes: 0, transferencias: [], sinSuscripcion: [], puedeConfirmar: false };
  }
  const [suscripciones, informadas, dias, cobradoEnElMes, sinSuscripcion] = await Promise.all([
    todasLasSuscripciones(req),
    transferenciasInformadas(req),
    diasDeCobros(req),
    cobradoDesde(req, inicioDelMes(ahora)),
    clientesSinSuscripcion(req),
  ]);
  const enEspera = suscripcionesQueEsperan(informadas);
  const clientes = await clientesPorId(req, [...suscripciones, ...informadas].flatMap((fila) => (idDeRelacion(fila.clienta) === undefined ? [] : [idDeRelacion(fila.clienta)!])));

  const cuentas = SIN_CUENTAS();
  const filas: FilaDeSuscripcion[] = [];
  for (const s of suscripciones) {
    const estado = estadoDe(s, enEspera.has(s.id), ahora, dias);
    cuentas[estado] += 1;
    if (filtro.estado != null && filtro.estado !== estado) continue;
    const vive = !suscripcionTerminada(s, ahora);
    filas.push({
      id: s.id,
      clienta: clienteDe(clientes, idDeRelacion(s.clienta)),
      plan: s.plan,
      periodicidad: s.periodicidad,
      medio: s.medio,
      estado,
      pagadoHasta: s.medio === "cortesia" ? null : (s.pagadoHasta ?? null),
      monto: s.monto,
      aumentoSinAvisar: vive && (await aumentosSinAvisar(req, s, ahora)).length > 0,
      cambioPedido: s.cambioPendiente?.plan != null || s.cambioPendiente?.periodicidad != null,
    });
  }
  filas.sort(
    (a, b) => ORDEN_DE_LOS_ESTADOS.indexOf(a.estado) - ORDEN_DE_LOS_ESTADOS.indexOf(b.estado) || a.clienta.nombre.localeCompare(b.clienta.nombre, "es") || b.id - a.id,
  );
  return {
    filas,
    cuentas,
    total: suscripciones.length,
    cobradoEnElMes,
    transferencias: informadas.map((cobro) => aTransferencia(cobro, clientes, ahora)),
    sinSuscripcion,
    puedeConfirmar: puede(persona, "cobros.confirmarTransferencias"),
  };
}

export interface RenglonDelHistorial {
  en: string;
  de: EstadoDeSuscripcion | null;
  a: EstadoDeSuscripcion;
  porque: string | null;
  quien: string | null;
}

export interface DebitoDeLaFicha {
  intento: number;
  estado: NonNullable<Suscripcion["debitos"]>[number]["estado"];
  vigente: boolean;
  idDelDebito: string | null;
  inicio: string | null;
}

export interface CobroDeLaFicha {
  id: number;
  concepto: string;
  /** «Del 10 de marzo de 2027 al 10 de abril de 2027» o «Pedido el 3 de marzo de 2027». */
  detalle: string;
  monto: number;
  estado: Cobro["estado"];
  medio: Cobro["medio"];
  factura: string | null;
  /** La transferencia que informó el cliente y lo que se resolvió; nula si no es una transferencia informada. */
  transferencia: { informadaEn: string; datos: string; motivoDelRechazo: string | null } | null;
  /** Se ofrece confirmarla o rechazarla: una transferencia informada que espera y quien mira tiene `cobros.confirmarTransferencias`. */
  confirmar: boolean;
  /** El link de un cobro por Mercado Pago que espera el pago y no venció: el que Axs le manda al cliente. */
  urlDePago: string | null;
}

export interface RevisionAbierta {
  id: number;
  tipo: TipoDeRevision;
  /** El tipo en palabras. */
  titulo: string;
  /** Siempre se muestra: es lo que dice qué pasó (también en una revisión de una periodicidad pedida, que usa `montoDistinto`). */
  detalle: string;
  clienta: ClienteDeLaLista | null;
  suscripcionId: number | null;
  cobroId: number | null;
  creada: string;
  /** Un reembolso pedido se marca hecho (con `cobros.confirmarTransferencias`); el resto se resuelve. */
  accion: "resolver" | "reembolso" | null;
  /** Resolverla cancela además la periodicidad pedida que el débito automático no toma (D83). */
  cancelaLaPeriodicidad: boolean;
}

export interface FichaDeSuscripcion {
  id: number;
  clienta: ClienteDeLaLista;
  estado: EstadoDeSuscripcion;
  plan: ClaveDePlan;
  periodicidad: Periodicidad;
  medio: Suscripcion["medio"];
  monto: number;
  montoSinCupon: number;
  pagadoHasta: string | null;
  inicioDelServicio: string | null;
  referencia: string;
  correoDelPagador: string | null;
  motivoDeCortesia: string | null;
  bajaPedidaEn: string | null;
  terminadaEn: string | null;
  seBorraDesde: string | null;
  /** Desde cuándo Axs trabaja en el diseño a medida (D87); nulo si nadie lo marcó. */
  disenoEmpezadoEn: string | null;
  cambioPendiente: { plan: ClaveDePlan | null; periodicidad: Periodicidad | null; pedidoEn: string | null } | null;
  historial: RenglonDelHistorial[];
  debitos: DebitoDeLaFicha[];
  cobros: CobroDeLaFicha[];
  /**
   * El link del débito que espera que el cliente lo autorice (el vigente de una pendiente, o el nuevo de un cambio de medio): el que Axs le
   * manda. Nulo si no hay ninguno esperando o la suscripción terminó.
   */
  linkDePago: string | null;
  aumentosSinAvisar: AumentoSinAvisar[];
  revisiones: RevisionAbierta[];
  acciones: {
    /** Pasar a cortesía: una suscripción viva que cobra. */
    cortesia: boolean;
    /** Crear un cobro de diseño o de un extra para este cliente: no en una cortesía. */
    cobroUnico: boolean;
    cambioDePlan: boolean;
    cancelarCambio: boolean;
    /** Marcar el diseño empezado: una suscripción a medida sin la fecha. */
    disenoEmpezado: boolean;
    /** La suscripción terminó: se ofrece crear otra para el cliente. */
    crearOtra: boolean;
    /** «Borrar el contenido» (la acción es de la tarea 22b): con `clientas.borrar`, vencida o con `seBorraDesde` vencido. */
    borrarContenido: boolean;
    /** Anotar la factura de un cobro. */
    anotarFactura: boolean;
  };
}

/** El link de un débito que espera la autorización del cliente, si hay uno: primero el vigente. */
function linkQueEspera(s: Suscripcion): string | null {
  const esperando = (s.debitos ?? []).filter((fila) => fila.estado === "pendiente" && Boolean(fila.urlDePago));
  const elegido = esperando.find((fila) => fila.vigente === true) ?? esperando[0];
  return elegido?.urlDePago ?? null;
}

function detalleDelCobro(cobro: Cobro): string {
  const desde = fecha(cobro.periodoDesde);
  const hasta = fecha(cobro.periodoHasta);
  if (desde !== null && hasta !== null) {
    return TEXTOS_DE_LA_SUSCRIPCION.periodoDesdeHasta.replace("{{desde}}", textoDeFecha(desde)).replace("{{hasta}}", textoDeFecha(hasta));
  }
  const pedido = fecha(cobro.historial?.[0]?.en ?? cobro.createdAt) ?? new Date(cobro.createdAt);
  return TEXTOS_DE_LA_SUSCRIPCION.pedidoEl.replace("{{fecha}}", textoDeFecha(pedido));
}

function aCobroDeLaFicha(cobro: Cobro, puedeConfirmar: boolean, ahora: Date): CobroDeLaFicha {
  const vigente = cobro.venceEl == null || Date.parse(cobro.venceEl) > ahora.getTime();
  const informadaEn = cobro.transferencia?.informadaEn ?? null;
  return {
    id: cobro.id,
    concepto: conceptoDe(cobro),
    detalle: detalleDelCobro(cobro),
    monto: cobro.monto,
    estado: cobro.estado,
    medio: cobro.medio,
    factura: cobro.factura?.trim() ? cobro.factura : null,
    transferencia:
      informadaEn === null
        ? null
        : { informadaEn, datos: cobro.transferencia?.datosQueInformo ?? "", motivoDelRechazo: cobro.transferencia?.motivoDelRechazo ?? null },
    confirmar: puedeConfirmar && cobro.medio === "transferencia" && cobro.estado === "pendiente" && informadaEn !== null,
    urlDePago: cobro.medio === "mercadoPago" && cobro.estado === "pendiente" && vigente && cobro.urlDePago ? cobro.urlDePago : null,
  };
}

/** Una revisión como la muestra el panel. Los nombres de los clientes los trae quien llama, en una sola lectura. */
function aRevisionAbierta(
  revision: RevisionDeCobro,
  clientes: ReadonlyMap<number, ClienteDeLaLista>,
  suscripciones: ReadonlyMap<number, Suscripcion>,
  persona: Persona,
): RevisionAbierta {
  const clientaId = idDeRelacion(revision.clienta);
  const suscripcionId = idDeRelacion(revision.suscripcion) ?? null;
  const s = suscripcionId === null ? undefined : suscripciones.get(suscripcionId);
  const reembolso = revision.tipo === "reembolsoPedido";
  return {
    id: revision.id,
    tipo: revision.tipo,
    titulo: TEXTOS.tipos[revision.tipo],
    detalle: revision.detalle ?? "",
    clienta: clientaId === undefined ? null : clienteDe(clientes, clientaId),
    suscripcionId,
    cobroId: idDeRelacion(revision.cobro) ?? null,
    creada: revision.createdAt,
    accion: reembolso ? (puede(persona, "cobros.confirmarTransferencias") ? "reembolso" : null) : "resolver",
    cancelaLaPeriodicidad: revision.tipo === "montoDistinto" && s !== undefined && tienePeriodicidadQueNoSeAplica(s),
  };
}

async function revisionesCon(req: PayloadRequest, persona: Persona, donde: Where[]): Promise<RevisionAbierta[]> {
  const { docs } = await req.payload.find({
    collection: "revisiones-de-cobros",
    where: { and: [{ resueltaEn: { exists: false } }, ...donde] },
    sort: "-createdAt",
    limit: LIMITE,
    depth: 0,
    overrideAccess: false,
    req,
  });
  const idsDeSuscripciones = [...new Set(docs.flatMap((revision) => (idDeRelacion(revision.suscripcion) === undefined ? [] : [idDeRelacion(revision.suscripcion)!])))];
  const { docs: suscripciones } =
    idsDeSuscripciones.length === 0
      ? { docs: [] as Suscripcion[] }
      : await req.payload.find({ collection: "suscripciones", where: { id: { in: idsDeSuscripciones } }, depth: 0, pagination: false, overrideAccess: false, req });
  const clientes = await clientesPorId(req, docs.flatMap((revision) => (idDeRelacion(revision.clienta) === undefined ? [] : [idDeRelacion(revision.clienta)!])));
  const porId = new Map(suscripciones.map((s) => [s.id, s]));
  return docs.map((revision) => aRevisionAbierta(revision, clientes, porId, persona));
}

/** «Para revisar» (sección 12): las revisiones abiertas, la más nueva primero. Sin `cobros.administrar`, ninguna. */
export async function revisionesAbiertas(req: PayloadRequest): Promise<RevisionAbierta[]> {
  const persona = await personaQueAdministra(req);
  if (persona === null) return [];
  return revisionesCon(req, persona, []);
}

/** Cuántas revisiones abiertas hay, para el número del menú. Sin `cobros.administrar`, cero (y no se lee nada). */
export async function cantidadDeRevisionesAbiertas(req: PayloadRequest): Promise<number> {
  const persona = await personaQueAdministra(req);
  if (persona === null) return 0;
  const { totalDocs } = await req.payload.count({ collection: "revisiones-de-cobros", where: { resueltaEn: { exists: false } }, overrideAccess: false, req });
  return totalDocs;
}

/**
 * La ficha de una suscripción (sección 12): lo contratado con el estado calculado, el cambio pedido, el historial (lo más nuevo arriba),
 * los débitos con el vigente, los cobros del cliente (también el diseño y los extras, que no tienen suscripción, D80), los aumentos que
 * no se le pudieron avisar, sus revisiones abiertas y las acciones que el permiso de quien mira deja. Nula si quien mira no tiene
 * `cobros.administrar` o no alcanza esa suscripción.
 */
export async function fichaDeSuscripcion(req: PayloadRequest, id: number, opciones: OpcionesDeCobros = {}): Promise<FichaDeSuscripcion | null> {
  const ahora = opciones.ahora ?? new Date();
  const persona = await personaQueAdministra(req);
  if (persona === null || !Number.isSafeInteger(id) || id < 1) return null;
  const { docs } = await req.payload.find({ collection: "suscripciones", where: { id: { equals: id } }, limit: 1, depth: 0, overrideAccess: false, req });
  const s = docs[0];
  if (s === undefined) return null;
  const clientaId = idDeRelacion(s.clienta)!;

  const [{ docs: cobros }, dias, clientes, revisiones] = await Promise.all([
    req.payload.find({ collection: "cobros", where: { clienta: { equals: clientaId } }, sort: "-id", limit: LIMITE, depth: 0, overrideAccess: false, req }),
    diasDeCobros(req),
    clientesPorId(req, [clientaId]),
    revisionesCon(req, persona, [{ or: [{ suscripcion: { equals: s.id } }, { clienta: { equals: clientaId } }] }]),
  ]);
  const enEspera = suscripcionesQueEsperan(cobros.filter((cobro) => cobro.estado === "pendiente" && cobro.transferencia?.informadaEn != null)).has(s.id);
  const estado = estadoDe(s, enEspera, ahora, dias);
  const terminada = suscripcionTerminada(s, ahora);
  const viva = !terminada && !(ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA as readonly string[]).includes(s.estado);
  const cambio = s.cambioPendiente;
  const hayCambio = cambio?.plan != null || cambio?.periodicidad != null;
  const seBorraDesde = fecha(s.seBorraDesde);
  const puedeConfirmar = puede(persona, "cobros.confirmarTransferencias");

  return {
    id: s.id,
    clienta: clienteDe(clientes, clientaId),
    estado,
    plan: s.plan,
    periodicidad: s.periodicidad,
    medio: s.medio,
    monto: s.monto,
    montoSinCupon: s.montoSinCupon,
    pagadoHasta: s.pagadoHasta ?? null,
    inicioDelServicio: s.inicioDelServicio ?? null,
    referencia: s.referencia,
    correoDelPagador: s.correoDelPagador?.trim() ? s.correoDelPagador : null,
    motivoDeCortesia: s.motivoDeCortesia ?? null,
    bajaPedidaEn: s.bajaPedidaEn ?? null,
    terminadaEn: s.terminadaEn ?? null,
    seBorraDesde: s.seBorraDesde ?? null,
    disenoEmpezadoEn: s.disenoEmpezadoEn ?? null,
    cambioPendiente: hayCambio ? { plan: cambio?.plan ?? null, periodicidad: cambio?.periodicidad ?? null, pedidoEn: cambio?.pedidoEn ?? null } : null,
    historial: [...(s.historial ?? [])].reverse().map((entrada) => ({
      en: entrada.en,
      de: entrada.de ?? null,
      a: entrada.a,
      porque: entrada.porque ?? null,
      quien: entrada.quien ?? null,
    })),
    debitos: (s.debitos ?? []).map((fila) => ({
      intento: fila.intento,
      estado: fila.estado,
      vigente: fila.vigente === true,
      idDelDebito: fila.idDelDebito ?? null,
      inicio: fila.inicio ?? null,
    })),
    cobros: cobros.map((cobro) => aCobroDeLaFicha(cobro, puedeConfirmar, ahora)),
    linkDePago: viva ? linkQueEspera(s) : null,
    aumentosSinAvisar: viva ? await aumentosSinAvisar(req, s, ahora) : [],
    revisiones,
    acciones: {
      cortesia: viva && s.medio !== "cortesia" && s.bajaPedidaEn == null,
      // Una cortesía cubre el diseño y no cobra extras (D89 ronda 1).
      cobroUnico: s.medio !== "cortesia" && s.estado !== "borrada",
      cambioDePlan: viva && s.medio !== "cortesia" && s.bajaPedidaEn == null,
      cancelarCambio: hayCambio,
      disenoEmpezado: s.plan === "aMedida" && s.disenoEmpezadoEn == null && viva,
      // Un cliente con el contenido borrado no vuelve a tener suscripción (D90 ronda 1): tampoco se le cobra un diseño o un extra.
      crearOtra: !viva && s.estado !== "borrada",
      borrarContenido: puede(persona, "clientas.borrar") && sePuedeBorrarElContenido(estado, seBorraDesde, ahora),
      anotarFactura: true,
    },
  };
}

export interface ResumenDeCobros {
  activas: number;
  enGracia: number;
  pausadas: number;
  revisionesAbiertas: number;
  sinSuscripcion: number;
}

/**
 * La tarjeta de cobros del inicio de Axs (sección 12, D57): suscripciones activas, en gracia y pausadas (por el estado calculado),
 * revisiones abiertas y clientes sin suscripción. Nula sin `cobros.administrar`.
 */
export async function resumenDeCobros(req: PayloadRequest, opciones: OpcionesDeCobros = {}): Promise<ResumenDeCobros | null> {
  const ahora = opciones.ahora ?? new Date();
  const persona = await personaQueAdministra(req);
  if (persona === null) return null;
  const [suscripciones, informadas, dias, revisiones, sinSuscripcion] = await Promise.all([
    todasLasSuscripciones(req),
    transferenciasInformadas(req, [{ concepto: { equals: "periodo" } }]),
    diasDeCobros(req),
    cantidadDeRevisionesAbiertas(req),
    clientesSinSuscripcion(req),
  ]);
  const enEspera = suscripcionesQueEsperan(informadas);
  const cuentas = SIN_CUENTAS();
  for (const s of suscripciones) cuentas[estadoDe(s, enEspera.has(s.id), ahora, dias)] += 1;
  return { activas: cuentas.activa, enGracia: cuentas.enGracia, pausadas: cuentas.pausada, revisionesAbiertas: revisiones, sinSuscripcion: sinSuscripcion.length };
}

/** El filtro de la lista que llega en la dirección (`?estado=`): un estado conocido, o ninguno. */
export function filtroDeLaDireccion(valor: string | string[] | undefined): FiltroDeLaLista {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return { estado: (ESTADOS_DE_SUSCRIPCION as readonly string[]).includes(texto ?? "") ? (texto as EstadoDeSuscripcion) : null };
}
