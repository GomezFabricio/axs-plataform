import { createLocalReq } from "payload";
import type { Payload, PayloadRequest, Where } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { correoDeAvisosDeAxs } from "../../globals/Parametros";
import type { Suscripcion } from "../../payload-types";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { idDeRelacion } from "../../permisos/persona";
import { diaArgentino, sumarDias } from "../dominio/periodos";
import type { DependenciasDeCobros } from "../puertos";
import { lineaDelResumenMensual, lineaDelResumenSemanal } from "../textos";
import { avisar, destinatariosDeLaSuscripcion, enlaceDelPanel, textoDeFecha, textoDePesos, valoresDeLaClienta } from "./avisar";

/**
 * Los reportes automáticos (diseño de suscripciones y cobros, sección 15; D16). Los manda `cobros:avanzar`, con `avisar` y después de
 * confirmar lo suyo, una sola vez por mes o por semana (`avisos-enviados`):
 *
 * - **El día 1 de cada mes** (en Argentina, D50), a cada clienta que paga: el estado de su suscripción y el próximo cobro, cuántas veces
 *   publicó su sitio en el mes que terminó, cuántos productos cambió y la fecha de su última publicación. Visitas y disponibilidad no
 *   entran: hoy no se miden (las suma el proyecto 8). Una cortesía no lo recibe: no tiene un próximo cobro.
 * - **Los lunes**, a `correoDeAvisosDeAxs`: las revisiones abiertas y las suscripciones que cambiaron de estado en la semana que terminó.
 *   Sin ese correo no se manda.
 *
 * Una clienta cuyo resumen falla no frena a las demás.
 */

export interface ResumenDeReportes {
  /** Resúmenes mensuales que salieron. */
  mensuales: number;
  /** Si salió el semanal de Axs. */
  semanal: boolean;
}

type Dependencias = Pick<DependenciasDeCobros, "correo" | "reloj">;

const LUNES = 1;

/** El primer instante de ese día de Argentina (`AAAA-MM-DD`). */
function inicioDelDia(dia: string): Date {
  return new Date(`${dia}T00:00:00.000-03:00`);
}

/** El primer día del mes anterior al de `dia` (`AAAA-MM-01`). */
function primeroDelMesAnterior(dia: string): string {
  const [anio, mes] = dia.split("-").map(Number) as [number, number];
  const anterior = mes === 1 ? { anio: anio - 1, mes: 12 } : { anio, mes: mes - 1 };
  return `${anterior.anio}-${String(anterior.mes).padStart(2, "0")}-01`;
}

function esLunes(dia: string): boolean {
  return new Date(`${dia}T12:00:00.000Z`).getUTCDay() === LUNES;
}

interface Actividad {
  publicaciones: number;
  productos: number;
  ultimaPublicacion: string | null;
}

/** Lo que la clienta actualizó entre `desde` y `hasta`: sus publicaciones (las versiones publicadas de su sitio) y sus productos. */
async function actividadDe(req: PayloadRequest, clientaId: number, desde: Date, hasta: Date): Promise<Actividad> {
  const publicadas: Where[] = [{ "version.clienta": { equals: clientaId } }, { "version._status": { equals: "published" } }];
  const { totalDocs: publicaciones } = await req.payload.countVersions({
    collection: "sitios",
    where: { and: [...publicadas, { createdAt: { greater_than_equal: desde.toISOString() } }, { createdAt: { less_than: hasta.toISOString() } }] },
    overrideAccess: true,
    req,
  });
  const { docs } = await req.payload.findVersions({
    collection: "sitios",
    where: { and: [...publicadas, { createdAt: { less_than: hasta.toISOString() } }] },
    sort: "-createdAt",
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const { totalDocs: productos } = await req.payload.count({
    collection: "productos",
    where: { and: [{ clienta: { equals: clientaId } }, { updatedAt: { greater_than_equal: desde.toISOString() } }, { updatedAt: { less_than: hasta.toISOString() } }] },
    overrideAccess: true,
    req,
  });
  const ultima = docs[0]?.createdAt;
  return { publicaciones, productos, ultimaPublicacion: ultima ? textoDeFecha(new Date(ultima)) : null };
}

/** Las suscripciones que reciben el resumen: las vivas que pagan y ya tienen un período pagado. */
async function suscripcionesConResumen(req: PayloadRequest): Promise<Suscripcion[]> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: {
      and: [{ estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }, { medio: { not_equals: "cortesia" } }, { pagadoHasta: { exists: true } }],
    },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs;
}

async function resumenMensualDe(req: PayloadRequest, s: Suscripcion, mes: string, desde: Date, hasta: Date, deps: Dependencias): Promise<boolean> {
  const clientaId = idDeRelacion(s.clienta)!;
  const para = await destinatariosDeLaSuscripcion(req, clientaId, s);
  if (para.length === 0) return false;
  const clienta = await req.payload.findByID({ collection: "clientas", id: clientaId, depth: 0, overrideAccess: true, req });
  const resultado = await avisar(
    req,
    {
      tipo: "resumenMensual",
      objeto: `suscripcion:${s.id}`,
      momento: `mes:${mes.slice(0, 7)}`,
      para,
      valores: { ...valoresDeLaClienta(req, clienta), monto: textoDePesos(s.monto), fecha: textoDeFecha(new Date(s.pagadoHasta!)) },
      detalle: lineaDelResumenMensual(await actividadDe(req, clientaId, desde, hasta)),
    },
    deps,
  );
  return resultado === "enviado";
}

async function resumenesMensuales(req: PayloadRequest, hoy: string, deps: Dependencias): Promise<number> {
  const mes = primeroDelMesAnterior(hoy);
  const desde = inicioDelDia(mes);
  const hasta = inicioDelDia(hoy);
  let mandados = 0;
  for (const s of await suscripcionesConResumen(req)) {
    try {
      if (await resumenMensualDe(req, s, mes, desde, hasta, deps)) mandados += 1;
    } catch (error) {
      req.payload.logger.error({ suscripcion: s.id, error: error instanceof Error ? error.name : "error desconocido" }, "Un resumen mensual no se pudo mandar: sigue con el próximo.");
    }
  }
  return mandados;
}

/** Cuántas suscripciones cambiaron de estado desde `desde` (una entrada nueva en su historial), cada una una vez. */
async function cambiosDeEstadoDesde(req: PayloadRequest, desde: Date): Promise<number> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { "historial.en": { greater_than_equal: desde.toISOString() } },
    select: { referencia: true },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return new Set(docs.map((s) => s.id)).size;
}

/** Lo que entró entre `desde` y `hasta`: la suma de los cobros que se aprobaron (la marca `{monto}` del resumen de Axs). */
async function cobradoEntre(req: PayloadRequest, desde: Date, hasta: Date): Promise<number> {
  const { docs } = await req.payload.find({
    collection: "cobros",
    where: { and: [{ aprobadoEn: { greater_than_equal: desde.toISOString() } }, { aprobadoEn: { less_than: hasta.toISOString() } }] },
    select: { monto: true },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs.reduce((suma, cobro) => suma + (cobro.monto ?? 0), 0);
}

async function resumenSemanal(req: PayloadRequest, hoy: string, deps: Dependencias): Promise<boolean> {
  const correo = await correoDeAvisosDeAxs(req);
  if (correo === null) return false;
  const hasta = inicioDelDia(hoy);
  const desde = sumarDias(hasta, -7);
  const { totalDocs: revisionesAbiertas } = await req.payload.count({
    collection: "revisiones-de-cobros",
    where: { resueltaEn: { exists: false } },
    overrideAccess: true,
    req,
  });
  const cambiosDeEstado = await cambiosDeEstadoDesde(req, desde);
  try {
    const resultado = await avisar(
      req,
      {
        tipo: "resumenSemanal",
        objeto: "axs",
        momento: `semana:${hoy}`,
        para: [correo],
        // Las cinco marcas, por si Axs las usa al editar el texto: el resumen es de toda la plataforma.
        valores: { cliente: "Axs", sitio: "todos los sitios", monto: textoDePesos(await cobradoEntre(req, desde, hasta)), fecha: textoDeFecha(hasta), enlace: enlaceDelPanel(req.payload) },
        detalle: lineaDelResumenSemanal({ revisionesAbiertas, cambiosDeEstado }),
      },
      deps,
    );
    return resultado === "enviado";
  } catch (error) {
    req.payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, "El resumen semanal de Axs no se pudo mandar.");
    return false;
  }
}

/** Manda los resúmenes que tocan hoy en Argentina: el mensual el día 1, el semanal los lunes. */
export async function mandarResumenes(payload: Payload, deps: Dependencias): Promise<ResumenDeReportes> {
  const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  const hoy = diaArgentino(deps.reloj.ahora());
  const mensuales = hoy.endsWith("-01") ? await resumenesMensuales(req, hoy, deps) : 0;
  const semanal = esLunes(hoy) ? await resumenSemanal(req, hoy, deps) : false;
  return { mensuales, semanal };
}
