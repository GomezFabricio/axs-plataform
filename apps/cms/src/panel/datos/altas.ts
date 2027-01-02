import type { PayloadRequest, Where } from "payload";
import { MINUTOS_DE_UN_ENVIO_COLGADO } from "../../altas/dominio/tokenDeVista";
import { embudo } from "../../altas/servicios/panel";
import type { Embudo } from "../../altas/servicios/panel";
import { SON_CONSULTAS } from "../../altas/servicios/consultas";
import type { Alta } from "../../payload-types";
import { puede } from "../../permisos/motor";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import type { Persona } from "../../permisos/tipos";

/**
 * Lo que leen las vistas de «Altas» del espacio Axs (diseño del alta con vista previa, sección 12): la lista con sus tres pestañas y el
 * embudo, y la ficha de un alta. Se lee con el acceso de quien mira (`overrideAccess: false`): la regla de `altas` (`altas.ver`) decide lo
 * que ve. Las acciones que se ofrecen salen de `puede` y del estado del alta; quien decide si se hacen es cada servicio (`altas/servicios/panel`).
 *
 * Las tres huellas de `altas` no se leen nunca: tienen lectura cerrada para toda persona, y esta capa ni las pide.
 */

const MS_DE_UN_DIA = 86_400_000;
const MS_DE_UN_MINUTO = 60_000;
const DIAS_DE_LAS_PAGADAS = 30;
/** Un tope de lo que se lee de una vez: el primer año serán decenas de altas. */
const LIMITE = 200;

export const PESTANAS_DE_ALTAS = ["vistasPrevias", "pagadas", "consultas"] as const;
export type PestanaDeAltas = (typeof PESTANAS_DE_ALTAS)[number];

/** Lo que pide atención en una alta pagada (D44): los accesos que no llegaron. */
export type MotivoDeAtencion = "pendiente" | "fallido" | "correoEnUso";

/** La pestaña que pide la dirección (`?pestana=`): una que no existe, o ninguna, es la primera. */
export function pestanaDeLaDireccion(valor: unknown): PestanaDeAltas {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return PESTANAS_DE_ALTAS.find((pestana) => pestana === texto) ?? "vistasPrevias";
}

export interface FilaDeAlta {
  id: number;
  /** La marca, o el nombre, o nada (una vencida o descartada ya perdió sus datos). */
  titulo: string | null;
  rubro: NonNullable<Alta["rubro"]> | null;
  plan: Alta["plan"];
  origen: Alta["origen"];
  estado: Alta["estado"];
  venceEl: string | null;
  createdAt: string;
  /** Cómo salió el correo con los accesos (solo una pagada lo tiene), o `null`. */
  envio: NonNullable<NonNullable<Alta["accesos"]>["envio"]> | null;
  /** Por qué pide atención (solo en «Pagadas»), o `null`. */
  atencion: MotivoDeAtencion | null;
  necesitaAtencion: boolean;
}

export interface ListaDeAltas {
  pestana: PestanaDeAltas;
  filas: FilaDeAlta[];
  /** Cuántas hay en cada pestaña. */
  cuentas: Record<PestanaDeAltas, number>;
  embudo: Embudo;
  puedeAdministrar: boolean;
}

const SIN_CUENTAS = (): Record<PestanaDeAltas, number> => ({ vistasPrevias: 0, pagadas: 0, consultas: 0 });

/**
 * Por qué una alta pagada pide atención en `ahora`: el correo de accesos no salió (`fallido`), el correo ya tenía una cuenta
 * (`correoEnUso`, Axs lo resuelve a mano) o el envío quedó `pendiente` hace más de `MINUTOS_DE_UN_ENVIO_COLGADO` (el proceso murió antes del
 * correo). `entregadosEn` es la hora del último intento. Sin `accesos`, nada.
 */
export function motivoDeAtencion(alta: Pick<Alta, "estado" | "accesos">, ahora: Date): MotivoDeAtencion | null {
  if (alta.estado !== "pagada") return null;
  const envio = alta.accesos?.envio;
  if (envio === "fallido" || envio === "correoEnUso") return envio;
  if (envio !== "pendiente") return null;
  const ultimo = alta.accesos?.entregadosEn;
  if (ultimo === null || ultimo === undefined) return "pendiente";
  return ahora.getTime() - new Date(ultimo).getTime() > MINUTOS_DE_UN_ENVIO_COLGADO * MS_DE_UN_MINUTO ? "pendiente" : null;
}

function aFila(alta: Alta, ahora: Date): FilaDeAlta {
  const atencion = motivoDeAtencion(alta, ahora);
  const titulo = alta.marca?.trim() || alta.nombre?.trim() || null;
  return {
    id: alta.id,
    titulo,
    rubro: alta.rubro ?? null,
    plan: alta.plan,
    origen: alta.origen,
    estado: alta.estado,
    venceEl: alta.venceEl ?? null,
    createdAt: alta.createdAt,
    envio: alta.estado === "pagada" ? (alta.accesos?.envio ?? null) : null,
    atencion,
    necesitaAtencion: atencion !== null,
  };
}

/** Qué filas trae cada pestaña. Las pagadas son las de los últimos 30 días y, siempre, las que tienen los accesos sin resolver. */
function dondeDeLaPestana(pestana: PestanaDeAltas, ahora: Date): Where {
  switch (pestana) {
    case "vistasPrevias":
      return { and: [{ plan: { equals: "generico" } }, { estado: { in: ["vistaPrevia", "pagando"] } }] };
    case "pagadas":
      return {
        and: [
          { plan: { equals: "generico" } },
          { estado: { equals: "pagada" } },
          {
            or: [
              { updatedAt: { greater_than_equal: new Date(ahora.getTime() - DIAS_DE_LAS_PAGADAS * MS_DE_UN_DIA).toISOString() } },
              { "accesos.envio": { in: ["pendiente", "fallido", "correoEnUso"] } },
            ],
          },
        ],
      };
    case "consultas":
      return SON_CONSULTAS;
  }
}

function personaConAltasVer(persona: Persona | null): persona is Persona {
  return persona !== null && puede(persona, "altas.ver");
}

/**
 * La lista de una pestaña con cuántas hay en cada una y el embudo de 30 días. Sin `altas.ver`, vacía. Las pagadas traen primero las que
 * piden atención (D44) y después las más nuevas; las vistas previas y las consultas, las más nuevas primero.
 */
export async function listaDeAltas(req: PayloadRequest, pestana: PestanaDeAltas, ahora: Date = new Date()): Promise<ListaDeAltas> {
  const persona = await resolverPersona(req);
  if (!personaConAltasVer(persona)) return { pestana, filas: [], cuentas: SIN_CUENTAS(), embudo: { creadas: 0, pagadas: 0, vencidas: 0 }, puedeAdministrar: false };

  const contar = async (cual: PestanaDeAltas): Promise<number> =>
    (await req.payload.count({ collection: "altas", where: dondeDeLaPestana(cual, ahora), overrideAccess: false, req })).totalDocs;
  const [{ docs }, vistasPrevias, pagadas, consultas, delEmbudo] = await Promise.all([
    req.payload.find({
      collection: "altas",
      where: dondeDeLaPestana(pestana, ahora),
      sort: pestana === "pagadas" ? ["-updatedAt", "-id"] : ["-createdAt", "-id"],
      limit: LIMITE,
      pagination: false,
      depth: 0,
      overrideAccess: false,
      req,
    }),
    contar("vistasPrevias"),
    contar("pagadas"),
    contar("consultas"),
    embudo(req, ahora),
  ]);
  const filas = docs.map((alta) => aFila(alta, ahora));
  // Primero lo que pide atención, sin cambiar el orden de lo demás.
  const ordenadas = pestana === "pagadas" ? [...filas.filter((fila) => fila.necesitaAtencion), ...filas.filter((fila) => !fila.necesitaAtencion)] : filas;
  return { pestana, filas: ordenadas, cuentas: { vistasPrevias, pagadas, consultas }, embudo: delEmbudo, puedeAdministrar: puede(persona, "altas.administrar") };
}

export interface RenglonDelHistorialDelAlta {
  en: string;
  de: Alta["estado"] | null;
  a: Alta["estado"];
  porque: string | null;
  quien: string | null;
}

/** Qué acciones de la ficha se ofrecen: las que el estado del alta y el permiso de quien mira dejan. Los servicios vuelven a juzgar todo. */
export interface AccionesDeLaFicha {
  enlaceNuevo: boolean;
  extender: boolean;
  mandarEnlace: boolean;
  descartar: boolean;
  cambiarCorreo: boolean;
  reenviarAccesos: boolean;
  marcarContactada: boolean;
}

export interface FichaDelAlta {
  id: number;
  referencia: string;
  estado: Alta["estado"];
  origen: Alta["origen"];
  plan: Alta["plan"];
  rubro: NonNullable<Alta["rubro"]> | null;
  rubroLibre: string | null;
  nombre: string | null;
  marca: string | null;
  correo: string | null;
  whatsapp: string | null;
  mensaje: string | null;
  createdAt: string;
  venceEl: string | null;
  reabiertaEn: string | null;
  intentosDePago: number;
  condiciones: { aceptadasEn: string; version: string | null } | null;
  accesos: { envio: MotivoDeAtencion | "enviado" | null; entregadosEn: string | null; intentos: number } | null;
  saltadaPorque: NonNullable<Alta["saltadaPorque"]> | null;
  /** La limpieza empezó a vencerla: las acciones esperan (D64). */
  seEstaVenciendo: boolean;
  atencion: MotivoDeAtencion | null;
  creadaPor: string | null;
  clienta: { id: number } | null;
  sitio: { id: number } | null;
  suscripcion: { id: number } | null;
  historial: RenglonDelHistorialDelAlta[];
  acciones: AccionesDeLaFicha;
}

/** La suscripción del cliente del alta, si quien mira puede ver la ficha de cobros (`cobros.administrar`): la de ahora, o la última. */
async function suscripcionDelCliente(req: PayloadRequest, persona: Persona, alta: Alta): Promise<{ id: number } | null> {
  const clientaId = idDeRelacion(alta.clienta);
  if (clientaId === undefined || !puede(persona, "cobros.administrar")) return null;
  const delAlta = idDeRelacion(alta.suscripcion);
  if (delAlta !== undefined) return { id: delAlta };
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { clienta: { equals: clientaId } },
    sort: "-id",
    limit: 1,
    pagination: false,
    depth: 0,
    select: {},
    overrideAccess: false,
    req,
  });
  return docs[0] === undefined ? null : { id: docs[0].id };
}

function quienCreo(alta: Alta): string | null {
  const creadora = alta.creadaPor;
  if (typeof creadora === "object" && creadora !== null) return creadora.nombre?.trim() || creadora.email;
  return null;
}

function accionesDe(alta: Alta, puedeAdministrar: boolean): AccionesDeLaFicha {
  const sinAcciones: AccionesDeLaFicha = { enlaceNuevo: false, extender: false, mandarEnlace: false, descartar: false, cambiarCorreo: false, reenviarAccesos: false, marcarContactada: false };
  if (!puedeAdministrar) return sinAcciones;
  const enLimpieza = alta.venciendoDesde !== null && alta.venciendoDesde !== undefined;
  const esUnaConsulta = alta.plan === "aMedida" || alta.estado === "consulta" || alta.estado === "contactada";
  if (esUnaConsulta) return { ...sinAcciones, marcarContactada: alta.estado === "consulta", descartar: alta.estado !== "descartada" };
  const abierta = (alta.estado === "vistaPrevia" || alta.estado === "pagando") && !enLimpieza;
  const entregada = alta.accesos?.entregadosEn !== null && alta.accesos?.entregadosEn !== undefined;
  return {
    enlaceNuevo: abierta,
    extender: abierta && alta.venceEl !== null && alta.venceEl !== undefined,
    mandarEnlace: abierta && (alta.correo ?? "").trim() !== "",
    descartar: alta.estado === "vistaPrevia" || alta.estado === "pagando" || alta.estado === "pagada",
    cambiarCorreo: (abierta || alta.estado === "pagada") && !enLimpieza,
    reenviarAccesos: alta.estado === "pagada" && entregada && idDeRelacion(alta.accesos?.persona) !== undefined,
    marcarContactada: false,
  };
}

/**
 * La ficha de un alta: sus datos, el historial, a qué cliente, sitio y suscripción lleva, y las acciones que se ofrecen. `null` si no existe o
 * quien mira no puede verla (`altas.ver`): la vista responde «no encontrada» igual que una ruta que no existe.
 */
export async function fichaDelAlta(req: PayloadRequest, id: number, ahora: Date = new Date()): Promise<FichaDelAlta | null> {
  const persona = await resolverPersona(req);
  if (!personaConAltasVer(persona)) return null;
  const { docs } = await req.payload.find({
    collection: "altas",
    where: { id: { equals: id } },
    limit: 1,
    pagination: false,
    depth: 1,
    populate: { usuarios: { nombre: true, email: true } },
    overrideAccess: false,
    req,
  });
  const alta = docs[0];
  if (alta === undefined) return null;

  const clientaId = idDeRelacion(alta.clienta);
  const sitioId = idDeRelacion(alta.sitio);
  const atencion = motivoDeAtencion(alta, ahora);
  const accesos = alta.accesos ?? null;
  return {
    id: alta.id,
    referencia: alta.referencia,
    estado: alta.estado,
    origen: alta.origen,
    plan: alta.plan,
    rubro: alta.rubro ?? null,
    rubroLibre: alta.rubroLibre ?? null,
    nombre: alta.nombre ?? null,
    marca: alta.marca ?? null,
    correo: alta.correo ?? null,
    whatsapp: alta.whatsapp ?? null,
    mensaje: alta.mensaje ?? null,
    createdAt: alta.createdAt,
    venceEl: alta.venceEl ?? null,
    reabiertaEn: alta.reabiertaEn ?? null,
    intentosDePago: alta.intentosDePago ?? 0,
    condiciones: alta.condiciones?.aceptadasEn ? { aceptadasEn: alta.condiciones.aceptadasEn, version: alta.condiciones.version ?? null } : null,
    accesos: accesos === null || (accesos.envio == null && accesos.entregadosEn == null) ? null : { envio: accesos.envio ?? null, entregadosEn: accesos.entregadosEn ?? null, intentos: accesos.intentos ?? 0 },
    saltadaPorque: alta.saltadaPorque ?? null,
    seEstaVenciendo: alta.venciendoDesde !== null && alta.venciendoDesde !== undefined,
    atencion,
    creadaPor: quienCreo(alta),
    clienta: clientaId === undefined || !puede(persona, "clientas.ver") ? null : { id: clientaId },
    sitio: sitioId === undefined || !puede(persona, "sitio.ver") ? null : { id: sitioId },
    suscripcion: await suscripcionDelCliente(req, persona, alta),
    // Lo último primero; a la misma hora, lo que se anotó después.
    historial: [...(alta.historial ?? [])]
      .reverse()
      .map((entrada) => ({ en: entrada.en, de: entrada.de ?? null, a: entrada.a, porque: entrada.porque ?? null, quien: entrada.quien ?? null }))
      .sort((a, b) => new Date(b.en).getTime() - new Date(a.en).getTime()),
    acciones: accionesDe(alta, puede(persona, "altas.administrar")),
  };
}
