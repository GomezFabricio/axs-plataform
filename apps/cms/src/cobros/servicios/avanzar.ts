import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { diasDeCobros } from "../../globals/Parametros";
import type { Suscripcion } from "../../payload-types";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { idDeRelacion } from "../../permisos/persona";
import { calcularEstado, finDeLaConservacion, finDeLaGracia } from "../dominio/estados";
import type { EstadoDeSuscripcion } from "../dominio/estados";
import { sumarDias } from "../dominio/periodos";
import { anotarSuceso, entregarSucesos } from "../eventos";
import type { SucesoDeCobro } from "../eventos";
import type { DependenciasDeCobros } from "../puertos";
import { aplicarAumentos } from "./aumentos";
import type { ResumenDeAumentos } from "./aumentos";
import { abrirRevision } from "./aplicarPagoGuardado";
import { conCandado } from "./candado";
import { cancelarDebitoAnterior, pasarACancelandoLosQueCobran } from "./debitos";
import { mandarResumenes } from "./reportes";
import type { ResumenDeReportes } from "./reportes";
import { aSuscripcionParaEstado, hayUnaTransferenciaEnEspera } from "./servicioDisponible";
import { renovarConElCandado } from "./transferencias";

/**
 * `cobros:avanzar` (diseño de suscripciones y cobros, secciones 7, 8.3, 10, 13 y 15; D10, D21, D50, nota a D81): lo que pasa con el
 * paso de los días. Corre una vez por día (lo programa el proyecto 8) y es idempotente: correrla dos veces el mismo día no cambia nada la
 * segunda, y los correos los cuida `avisos-enviados`.
 *
 * **Es la única que escribe el estado guardado de una suscripción por el paso del tiempo y la única que anota los sucesos de esos cambios**
 * (nota a D81). Por cada suscripción no borrada, con el candado de su referencia (G7: uno por suscripción, nunca uno de toda la corrida),
 * la relee y compara el estado que da el reloj (`calcularEstado`, con la transferencia que espera, D39) con el guardado: el guardado puede
 * estar viejo (un rechazo de una transferencia no lo toca, D81), así que nunca se lo da por bueno. Si son distintos, escribe el nuevo con
 * su entrada en el historial y anota su suceso en la misma transacción:
 *
 * - `enGracia`: `suscripcionEnGracia`, con el período que no se pagó y el fin de la gracia (el correo `cobroFallido`, D82); nada si nunca
 *   se pagó un período (un a medida recién publicado: no falló ningún cobro, ola final).
 * - `pausada`: `suscripcionPausada`, con el período y hasta cuándo se conserva el contenido (`sitioPausado`).
 * - `vencida`: la revisión `contenidoParaBorrar` para Axs. El contenido no se borra solo: lo borra una persona (D10, D42).
 * - `dadaDeBaja` (una baja cuyo período terminó): `suscripcionDadaDeBaja` con la causa `baja`, y si faltan, `terminadaEn` y
 *   `seBorraDesde` (`terminadaEn` más los días de conservación, sección 14). Al llegar a `seBorraDesde`, la revisión
 *   `contenidoParaBorrar`, una sola vez.
 *
 * Una suscripción dada de baja (al llegar o después) con un débito que todavía cobra lo pasa a `cancelando` y pide su cancelación después
 * de confirmar: la red de seguridad de la ronda 1 de la tarea 21.
 *
 * Además, en esa misma transacción: `diasDeAvisoAntesDeBorrar` días antes de que termine la conservación de un impago, `borradoProximo`
 * (`avisoDeBorrado`), una vez por fecha; y en una suscripción por transferencia, el cobro del período siguiente
 * (`renovarConElCandado`, sección 8.3). Antes de todo corre `aplicarAumentos` (los avisos y los montos nuevos, los cupones que terminan y
 * los cambios de plan pedidos), así la renovación ya sale con su monto. Después de confirmar entrega los sucesos (los correos) y manda los
 * resúmenes: el día 1 a cada clienta, los lunes a Axs (`mandarResumenes`).
 *
 * Una suscripción que falla no frena a las demás: queda una línea en el log y la corrida siguiente la vuelve a mirar.
 */

export interface ResumenDeAvanzar {
  /** Cuántas suscripciones miró. */
  suscripciones: number;
  cambiosDeEstado: number;
  /** Cobros de renovación por transferencia creados. */
  renovaciones: number;
  fallidas: number;
  aumentos: ResumenDeAumentos;
  reportes: ResumenDeReportes;
  sucesosEntregados: number;
}

type Dias = Awaited<ReturnType<typeof diasDeCobros>>;

/** Por qué cambió el estado, en el historial. */
const PORQUE: Readonly<Partial<Record<EstadoDeSuscripcion, string>>> = {
  enGracia: "Pasó el período pagado sin que entrara el pago.",
  pausada: "Terminó la gracia sin que entrara el pago.",
  vencida: "Terminó la conservación sin que entrara el pago.",
  dadaDeBaja: "Terminó el período de la baja.",
};
const PORQUE_DE_OTRO_CAMBIO = "Lo recalculó cobros:avanzar con el reloj.";
const PORQUE_DE_LA_ESPERA = "Hay una transferencia informada que espera la confirmación de Axs.";

/** El fin del período con que se calcula el estado: lo pagado, o el inicio del servicio si nunca pagó. */
function finDelPeriodo(s: Suscripcion): Date | null {
  const hasta = s.pagadoHasta ?? s.inicioDelServicio;
  return hasta == null ? null : new Date(hasta);
}

function porqueDelCambio(a: EstadoDeSuscripcion, enEspera: boolean): string {
  if (a === "enGracia" && enEspera) return PORQUE_DE_LA_ESPERA;
  return PORQUE[a] ?? PORQUE_DE_OTRO_CAMBIO;
}

/** Los estados con el servicio al día: entrar en la gracia desde uno de estos es que el pago no entró. */
const AL_DIA: readonly EstadoDeSuscripcion[] = ["pendiente", "activa"];

/**
 * El suceso del cambio; nulo si ese estado no tiene uno. Las fechas se fijan acá, al anotarlo (ronda 1 de la tarea 17). Entrar en la gracia
 * con una transferencia informada que espera (D39), o volver a ella desde una pausa, no avisa nada: la clienta ya pagó y espera a Axs. Si
 * Axs la rechaza, el rechazo le llega con su motivo (`transferenciaRechazada`).
 */
function sucesoDelCambio(s: Suscripcion, a: EstadoDeSuscripcion, hasta: Date | null, enEspera: boolean, dias: Dias): SucesoDeCobro | null {
  const base = { clientaId: idDeRelacion(s.clienta)!, suscripcionId: s.id };
  if (a === "dadaDeBaja") return { tipo: "suscripcionDadaDeBaja", ...base, causa: "baja" };
  if (hasta === null) return null;
  // Sin ningún período pagado (un a medida recién publicado, que tiene la gracia para autorizar el débito o transferir, D20) no hubo un cobro
  // que fallara: no se avisa «no pudimos cobrar» (ola final, I2). La franja le dice que falta autorizar el débito.
  if (a === "enGracia" && AL_DIA.includes(s.estado) && !enEspera && s.pagadoHasta != null) return { tipo: "suscripcionEnGracia", ...base, periodo: hasta.toISOString(), finDeLaGracia: finDeLaGracia(hasta, dias).toISOString() };
  if (a === "pausada") {
    return { tipo: "suscripcionPausada", ...base, periodo: hasta.toISOString(), conservadoHasta: finDeLaConservacion(hasta, dias).toISOString() };
  }
  return null;
}

/** Lo que una baja que terminó tiene que tener escrito: cuándo terminó y desde cuándo se puede borrar su contenido (sección 14). */
function datosDeLaBaja(s: Suscripcion, ahora: Date, dias: Dias): { terminadaEn: string; seBorraDesde: string } {
  const terminadaEn = s.terminadaEn ?? s.pagadoHasta ?? ahora.toISOString();
  return { terminadaEn, seBorraDesde: s.seBorraDesde ?? sumarDias(new Date(terminadaEn), dias.diasDeConservacion).toISOString() };
}

/** Si `borradoProximo` ya se anotó para esa fecha: un aviso por fecha de borrado, aunque la corrida se repita. */
async function yaSeAvisoElBorrado(r: PayloadRequest, s: Suscripcion, seBorraDesde: string): Promise<boolean> {
  const { docs } = await r.payload.find({
    collection: "sucesos-pendientes",
    where: { and: [{ suscripcion: { equals: s.id } }, { tipo: { equals: "borradoProximo" } }] },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req: r,
  });
  return docs.some((fila) => (fila.datos as { seBorraDesde?: unknown } | null)?.seBorraDesde === seBorraDesde);
}

/**
 * `diasDeAvisoAntesDeBorrar` días antes de que termine la conservación de un impago (`pausada` o `vencida`), el aviso a la clienta. Si la
 * corrida no anduvo a tiempo sale igual, más tarde: lo que importa es que se entere antes de que una persona borre el contenido. Una baja no
 * lo recibe: eligió irse y su confirmación ya le dijo hasta cuándo puede descargar su contenido.
 */
async function avisarElBorradoProximo(r: PayloadRequest, s: Suscripcion, estado: EstadoDeSuscripcion, ahora: Date, dias: Dias, deps: Pick<DependenciasDeCobros, "reloj">): Promise<void> {
  const hasta = finDelPeriodo(s);
  if ((estado !== "pausada" && estado !== "vencida") || hasta === null) return;
  const seBorraDesde = finDeLaConservacion(hasta, dias);
  if (ahora.getTime() < sumarDias(seBorraDesde, -dias.diasDeAvisoAntesDeBorrar).getTime()) return;
  if (await yaSeAvisoElBorrado(r, s, seBorraDesde.toISOString())) return;
  await anotarSuceso(r, { tipo: "borradoProximo", clientaId: idDeRelacion(s.clienta)!, suscripcionId: s.id, seBorraDesde: seBorraDesde.toISOString() }, deps.reloj);
}

/** Al llegar a `seBorraDesde` de una baja, la revisión `contenidoParaBorrar`, una sola vez: una baja no vuelve. */
async function abrirElBorradoDeUnaBaja(r: PayloadRequest, s: Suscripcion, ahora: Date): Promise<void> {
  if (s.estado !== "dadaDeBaja" || s.seBorraDesde == null || ahora.getTime() < new Date(s.seBorraDesde).getTime()) return;
  const { totalDocs } = await r.payload.count({
    collection: "revisiones-de-cobros",
    where: { and: [{ suscripcion: { equals: s.id } }, { tipo: { equals: "contenidoParaBorrar" } }] },
    overrideAccess: true,
    req: r,
  });
  if (totalDocs === 0) await abrirRevision(r, "contenidoParaBorrar", { clienta: idDeRelacion(s.clienta) ?? null, suscripcion: s.id });
}

interface ResultadoDeUna {
  cambio: boolean;
  renovacion: boolean;
  /** Los débitos que todavía cobraban sobre una suscripción dada de baja: su cancelación se pide después de confirmar. */
  paraCancelar: string[];
}

/** Lo de una suscripción, con su candado: el estado, sus sucesos, sus revisiones y su renovación. */
async function avanzarUna(payload: Payload, suscripcion: Pick<Suscripcion, "id" | "referencia">, dias: Dias, deps: DependenciasDeCobros): Promise<ResultadoDeUna> {
  return conCandado(payload, suscripcion.referencia, async (r) => {
    const s = await r.payload.findByID({ collection: "suscripciones", id: suscripcion.id, depth: 0, overrideAccess: true, req: r });
    const ahora = deps.reloj.ahora();
    if (s.estado === "borrada") return { cambio: false, renovacion: false, paraCancelar: [] };

    const enEspera = await hayUnaTransferenciaEnEspera(r.payload, s.id, r);
    const estado = calcularEstado(aSuscripcionParaEstado(s, enEspera), ahora, dias);
    let actual = s;
    if (estado !== s.estado) {
      actual = await r.payload.update({
        collection: "suscripciones",
        id: s.id,
        data: {
          estado,
          historial: [...(s.historial ?? []), { en: ahora.toISOString(), de: s.estado, a: estado, porque: porqueDelCambio(estado, enEspera), quien: "sistema" }],
          ...(estado === "dadaDeBaja" ? datosDeLaBaja(s, ahora, dias) : {}),
        },
        depth: 0,
        overrideAccess: true,
        req: r,
      });
      const suceso = sucesoDelCambio(s, estado, finDelPeriodo(s), enEspera, dias);
      if (suceso !== null) await anotarSuceso(r, suceso, deps.reloj);
      if (estado === "vencida") await abrirRevision(r, "contenidoParaBorrar", { clienta: idDeRelacion(s.clienta) ?? null, suscripcion: s.id });
    }

    // La red de seguridad: una suscripción dada de baja no tiene ningún débito que siga cobrando (ronda 1 de la tarea 21). Normalmente no
    // queda ninguno (la baja, el arrepentimiento y el descarte los cancelan); si quedó, se pasa a `cancelando` y se pide su cancelación.
    const paraCancelar = estado === "dadaDeBaja" ? await pasarACancelandoLosQueCobran(r, s.id) : [];
    if (paraCancelar.length > 0) {
      r.payload.logger.warn({ suscripcion: s.id, debitos: paraCancelar.length }, "cobros:avanzar encontró un débito vivo en una suscripción dada de baja: lo cancela.");
    }
    await avisarElBorradoProximo(r, actual, estado, ahora, dias, deps);
    await abrirElBorradoDeUnaBaja(r, actual, ahora);
    const renovacion = await renovarConElCandado(r, actual, "sistema", deps);
    return { cambio: estado !== s.estado, renovacion: renovacion?.creado === true, paraCancelar };
  });
}

/** Las suscripciones que el paso de los días todavía puede mover: todas menos las borradas. */
async function suscripcionesParaAvanzar(req: PayloadRequest): Promise<Array<Pick<Suscripcion, "id" | "referencia">>> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { estado: { not_equals: "borrada" } },
    select: { referencia: true },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs;
}

/** Corre `cobros:avanzar` con las dependencias que se le pasen (ver arriba). Devuelve qué hizo, sin datos de ninguna clienta. */
export async function avanzar(payload: Payload, deps: DependenciasDeCobros): Promise<ResumenDeAvanzar> {
  const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  let fallidas = 0;
  // Cada parte, aislada: un aumento que falla al empezar no frena la secuencia de impago ni las renovaciones (ronda 1 de la revisión).
  let aumentos: ResumenDeAumentos = { avisos: 0, montosCambiados: 0, revisiones: 0, fallidas: 0 };
  try {
    aumentos = await aplicarAumentos(payload, deps);
  } catch (error) {
    fallidas += 1;
    payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, "cobros:avanzar no pudo aplicar los aumentos.");
  }
  const dias = await diasDeCobros(req);

  const suscripciones = await suscripcionesParaAvanzar(req);
  let cambiosDeEstado = 0;
  let renovaciones = 0;
  for (const suscripcion of suscripciones) {
    try {
      const resultado = await avanzarUna(payload, suscripcion, dias, deps);
      if (resultado.cambio) cambiosDeEstado += 1;
      if (resultado.renovacion) renovaciones += 1;
      // Después de confirmar, fuera de la transacción (D49). Una cancelación que no entra queda `cancelando` y la repite la conciliación.
      for (const idDelDebito of resultado.paraCancelar) {
        try {
          await cancelarDebitoAnterior(payload, suscripcion.id, idDelDebito, deps);
        } catch (error) {
          payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, "No se pudo pedir la cancelación de un débito: la repite la conciliación.");
        }
      }
    } catch (error) {
      fallidas += 1;
      payload.logger.error(
        { suscripcion: suscripcion.id, error: error instanceof Error ? error.name : "error desconocido" },
        "cobros:avanzar no pudo avanzar una suscripción: sigue con la próxima.",
      );
    }
  }

  let sucesosEntregados = 0;
  try {
    sucesosEntregados = await entregarSucesos(payload, deps);
  } catch (error) {
    // Los sucesos quedan en la bandeja: los entrega la corrida siguiente o la conciliación.
    fallidas += 1;
    payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, "cobros:avanzar no pudo entregar los sucesos.");
  }
  let reportes: ResumenDeReportes = { mensuales: 0, semanal: false };
  try {
    reportes = await mandarResumenes(payload, deps);
  } catch (error) {
    // Lo de cada suscripción ya quedó: un resumen que no sale no lo deshace, y la corrida lo dice.
    fallidas += 1;
    payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, "cobros:avanzar no pudo mandar los resúmenes.");
  }
  return { suscripciones: suscripciones.length, cambiosDeEstado, renovaciones, fallidas, aumentos, reportes, sucesosEntregados };
}
