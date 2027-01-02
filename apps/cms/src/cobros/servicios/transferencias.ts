import type { PayloadRequest } from "payload";
import { diasDeCobros } from "../../globals/Parametros";
import type { Cobro, Suscripcion } from "../../payload-types";
import { exigir } from "../../permisos/acceso";
import { esActorDeSistema } from "../../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import { nuevaReferencia } from "../dominio/dinero";
import { sumarDias } from "../dominio/periodos";
import { anotarSuceso } from "../eventos";
import { dependenciasDeCobros } from "../proveedor";
import type { DependenciasDeCobros } from "../puertos";
import { aplicarTransferenciaConfirmada, aplicarTransferenciaRechazada } from "./aplicarPagoGuardado";
import type { QuienResuelve } from "./aplicarPagoGuardado";
import { conCandado } from "./candado";
import { exigirQuienAdministra, quienOpera, suscripcionTerminada } from "./iniciarSuscripcion";

/**
 * Las transferencias (diseño de suscripciones y cobros, sección 8.3; D39, D62, D81). La clienta transfiere desde su banco y lo informa
 * («Ya transferí»); una persona de Axs lo ve en la cuenta y lo confirma, o lo rechaza con un motivo. **Informar no mueve dinero:** solo
 * guarda `informadaEn` y lo que la clienta escribió. Mientras espera, la transferencia sostiene la gracia (`servicioDisponible`).
 *
 * - **Informar** lo hace una persona con `cobros.pagar` sobre un cobro de su cliente, o el actor de sistema (el alta sola del proyecto
 *   6, donde quien contrata todavía no tiene cuenta: B1). Un cobro de otro cliente y uno que no existe se rechazan con el mismo 403.
 * - **Confirmar y rechazar** los hace una persona con `cobros.confirmarTransferencias` (de plataforma, requiere `cobros.administrar`);
 *   nunca el sistema. Confirmar aplica el pago con `aplicarPago`, con `informadaEn` como fecha del pago (D39); rechazar deja el cobro
 *   rechazado y anota `transferenciaRechazada`, sin tocar el estado guardado (nota a D81). Las dos son idempotentes: confirmar una confirmada o rechazar una rechazada no cambia nada; confirmar una
 *   rechazada o rechazar una confirmada se rechaza.
 * - **El monto** es siempre el del cobro: ningún pedido trae uno.
 *
 * Todo lo que cambia un cobro corre con `conCandado` sobre la referencia de su suscripción (la del cobro, si no tiene una), la misma
 * clave con que se aplican los avisos y la conciliación (G7): una transferencia y un pago de la misma suscripción no se pisan.
 */

export const LARGO_MAXIMO_DE_UNA_TRANSFERENCIA = 300;

export const MENSAJE_DE_LO_QUE_SE_INFORMA = "Escribí de dónde y cuándo transferiste, en hasta 300 caracteres.";
export const MENSAJE_DEL_MOTIVO_DEL_RECHAZO = "Escribí el motivo del rechazo, en hasta 300 caracteres.";
export const MENSAJE_DEL_COBRO_AJENO = "Ese cobro no es de un cliente tuyo.";
export const MENSAJE_DEL_COBRO_QUE_NO_ESPERA = "Este cobro no espera una transferencia.";
export const MENSAJE_DE_LA_TRANSFERENCIA_YA_INFORMADA = "Esta transferencia ya se informó: Axs la está revisando.";
export const MENSAJE_SIN_INFORMAR = "Esta transferencia todavía no se informó.";
export const MENSAJE_DE_UNA_TRANSFERENCIA_CONFIRMADA = "Esta transferencia ya se confirmó.";
export const MENSAJE_DE_UNA_TRANSFERENCIA_RECHAZADA = "Esta transferencia ya se rechazó.";
export const MENSAJE_DEL_SISTEMA_QUE_NO_CONFIRMA = "Una transferencia la confirma o la rechaza una persona de Axs.";

type Dependencias = Pick<DependenciasDeCobros, "reloj">;

export interface CobroDeRenovacion {
  cobroId: number;
  venceEl: string;
  /** Falso si ya había uno para ese período y se devolvió ese. */
  creado: boolean;
}

/** Un texto de 1 a 300 caracteres sin contar los espacios de los bordes, o el mensaje de quien llama. */
function textoDeHasta300(valor: unknown, mensaje: string): string {
  const texto = typeof valor === "string" ? valor.trim() : "";
  if (texto.length === 0 || texto.length > LARGO_MAXIMO_DE_UNA_TRANSFERENCIA) throw new ReglaIncumplida(mensaje);
  return texto;
}

async function leerCobro(req: PayloadRequest, id: number): Promise<Cobro> {
  return req.payload.findByID({ collection: "cobros", id, depth: 0, overrideAccess: true, req });
}

/**
 * La clave del candado de un cobro: la referencia de su suscripción, o la del cobro si no tiene una. Es la que usa `aplicarPagoDelProveedor`
 * (su paso 1), así que una transferencia y un aviso de la misma suscripción esperan uno al otro.
 */
async function claveDelCandado(req: PayloadRequest, cobroId: number): Promise<string> {
  const cobro = await req.payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true, select: { referencia: true, suscripcion: true }, req });
  const suscripcionId = idDeRelacion(cobro.suscripcion);
  if (suscripcionId === undefined) return cobro.referencia;
  const { referencia } = await req.payload.findByID({ collection: "suscripciones", id: suscripcionId, depth: 0, overrideAccess: true, select: { referencia: true }, req });
  return referencia;
}

/**
 * Que la persona alcance el cobro: lo busca con su propio acceso (`cobros.ver` con el filtro por cliente). Uno que no ve y uno que no
 * existe dan el mismo `PermisoDenegado`: el rechazo no dice si el cobro existe.
 */
async function comprobarQueLoAlcanza(req: PayloadRequest, cobroId: number): Promise<void> {
  let alcanzados = 0;
  try {
    ({ totalDocs: alcanzados } = await req.payload.count({ collection: "cobros", where: { id: { equals: cobroId } }, overrideAccess: false, req }));
  } catch {
    alcanzados = 0;
  }
  if (alcanzados === 0) throw new PermisoDenegado(MENSAJE_DEL_COBRO_AJENO);
}

/**
 * Si el servidor acepta que se informe una transferencia para ese cobro: uno por transferencia que sigue `pendiente`. No mira el plazo
 * (`venceEl`): una renovación vence en `pagadoHasta`, y en la gracia, pausada o vencida es justo la que hay que pagar (D39). La usan
 * `informarTransferencia` y la pantalla de la suscripción, así ofrecen lo mismo que se acepta (tarea 20, ronda 1).
 */
export function seAceptaLaTransferencia(cobro: Pick<Cobro, "medio" | "estado">): boolean {
  return cobro.medio === "transferencia" && cobro.estado === "pendiente";
}

/**
 * La clienta informa que transfirió (sección 8.3, paso 2): el cobro guarda `transferencia.informadaEn` (la hora del reloj de cobros) y lo
 * que escribió, de 1 a 300 caracteres. No cambia el estado del cobro ni extiende nada. El cobro tiene que ser una transferencia
 * `pendiente`. Informar otra vez lo mismo no cambia nada (un reintento del alta); informar otra cosa se rechaza y vale la primera: su
 * `informadaEn` es la fecha del pago.
 */
export async function informarTransferencia(
  req: PayloadRequest,
  cobroId: number,
  datos: string,
  deps: Dependencias = dependenciasDeCobros(req.payload),
): Promise<void> {
  const delSistema = esActorDeSistema(req.user);
  if (!delSistema) await exigir(req, "cobros.pagar");
  const texto = textoDeHasta300(datos, MENSAJE_DE_LO_QUE_SE_INFORMA);
  if (!delSistema) await comprobarQueLoAlcanza(req, cobroId);

  await conCandado(req.payload, await claveDelCandado(req, cobroId), async (r) => {
    const cobro = await leerCobro(r, cobroId);
    if (!seAceptaLaTransferencia(cobro)) throw new ReglaIncumplida(MENSAJE_DEL_COBRO_QUE_NO_ESPERA);
    if (cobro.transferencia?.informadaEn != null) {
      if (cobro.transferencia.datosQueInformo === texto) return;
      throw new ReglaIncumplida(MENSAJE_DE_LA_TRANSFERENCIA_YA_INFORMADA);
    }
    await r.payload.update({
      collection: "cobros",
      id: cobroId,
      data: { transferencia: { ...cobro.transferencia, informadaEn: deps.reloj.ahora().toISOString(), datosQueInformo: texto } },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
    // El correo `transferenciaInformada` para Axs (tarea 17, D81): se manda después de confirmar.
    const suscripcionId = idDeRelacion(cobro.suscripcion) ?? null;
    await anotarSuceso(r, { tipo: "transferenciaInformada", clientaId: idDeRelacion(cobro.clienta)!, suscripcionId, cobroId }, deps.reloj);
  });
}

/**
 * Quien confirma o rechaza: una persona con `cobros.confirmarTransferencias`, nunca el actor de sistema (solo una persona de Axs mueve
 * dinero, sección 8.3). Su correo se lee de la base, no del `user` de la petición: es la copia que queda en el cobro.
 */
async function quienResuelve(req: PayloadRequest): Promise<QuienResuelve> {
  if (esActorDeSistema(req.user)) throw new PermisoDenegado(MENSAJE_DEL_SISTEMA_QUE_NO_CONFIRMA);
  const persona = await exigir(req, "cobros.confirmarTransferencias");
  const fila = await req.payload.db.findOne<{ id: number; email?: unknown }>({ collection: "usuarios", where: { id: { equals: persona.id } }, select: { email: true }, req });
  if (typeof fila?.email !== "string") throw new RangeError("La persona que resuelve la transferencia no está en la base.");
  return { quien: quienOpera(req), personaId: persona.id, correo: fila.email };
}

/** Lo que tienen que cumplir confirmar y rechazar: una transferencia informada que todavía espera. */
function comprobarQueEspera(cobro: Cobro): void {
  if (cobro.medio !== "transferencia" || cobro.estado !== "pendiente") throw new ReglaIncumplida(MENSAJE_DEL_COBRO_QUE_NO_ESPERA);
  if (cobro.transferencia?.informadaEn == null) throw new ReglaIncumplida(MENSAJE_SIN_INFORMAR);
}

/**
 * Axs confirma una transferencia que vio en la cuenta (sección 8.3, paso 3): el cobro pasa a `aprobado` y, si es de un período, la
 * suscripción se extiende con `informadaEn` como fecha del pago (D39: dentro de la gracia, desde el fin del período anterior; después,
 * desde `informadaEn`). Confirmarla otra vez no cambia nada; una rechazada no se confirma.
 */
export async function confirmarTransferencia(
  req: PayloadRequest,
  cobroId: number,
  deps: Dependencias = dependenciasDeCobros(req.payload),
): Promise<void> {
  const quien = await quienResuelve(req);
  await conCandado(req.payload, await claveDelCandado(req, cobroId), async (r) => {
    const cobro = await leerCobro(r, cobroId);
    if (cobro.medio === "transferencia" && cobro.estado === "aprobado") return;
    if (cobro.medio === "transferencia" && cobro.estado === "rechazado") throw new ReglaIncumplida(MENSAJE_DE_UNA_TRANSFERENCIA_RECHAZADA);
    comprobarQueEspera(cobro);
    await aplicarTransferenciaConfirmada(r, cobro, quien, deps);
  });
}

/**
 * Axs rechaza una transferencia que no encontró (sección 8.3, paso 3), con un motivo de 1 a 300 caracteres que le llega a la clienta. El
 * cobro pasa a `rechazado` y se anota `transferenciaRechazada`. El estado guardado de la suscripción no cambia (lo mueve `cobros:avanzar`,
 * nota a D81), pero el sitio sale del aire en el momento si ya no hay gracia: `servicioDisponible` deja de ver la transferencia que la
 * sostenía. Rechazarla otra vez no cambia nada; una confirmada no se rechaza.
 */
export async function rechazarTransferencia(
  req: PayloadRequest,
  cobroId: number,
  motivo: string,
  deps: Dependencias = dependenciasDeCobros(req.payload),
): Promise<void> {
  const quien = await quienResuelve(req);
  const texto = textoDeHasta300(motivo, MENSAJE_DEL_MOTIVO_DEL_RECHAZO);
  await conCandado(req.payload, await claveDelCandado(req, cobroId), async (r) => {
    const cobro = await leerCobro(r, cobroId);
    if (cobro.medio === "transferencia" && cobro.estado === "rechazado") return;
    if (cobro.medio === "transferencia" && cobro.estado === "aprobado") throw new ReglaIncumplida(MENSAJE_DE_UNA_TRANSFERENCIA_CONFIRMADA);
    comprobarQueEspera(cobro);
    await aplicarTransferenciaRechazada(r, cobro, texto, quien, deps);
  });
}

/**
 * El cobro del período siguiente de una suscripción por transferencia (sección 8.3, paso 4): lo crea `cobros:avanzar`
 * `diasDeAvisoDeRenovacion` días antes de `pagadoHasta`, `pendiente`, con el monto de la suscripción y `venceEl = pagadoHasta`. Opera quien
 * tiene `cobros.administrar` o el actor de sistema.
 *
 * Devuelve nulo si no corresponde: la suscripción no es por transferencia, nunca se pagó (el primer período lo crea el alta), pidió la
 * baja, terminó, o todavía no llegó el día del aviso. **No crea otro si ya hay uno para ese período:** un cobro de período por
 * transferencia `pendiente` (informado o no), o uno aprobado que vence en el mismo `pagadoHasta`; devuelve ese con `creado: false`. Uno
 * rechazado no cuenta: después de un rechazo la clienta tiene que poder pagar otra vez. El cobro nuevo anota `renovacionPedida` (su correo).
 */
export async function crearCobroDeRenovacion(
  req: PayloadRequest,
  suscripcion: Pick<Suscripcion, "id" | "referencia">,
  deps: Dependencias = dependenciasDeCobros(req.payload),
): Promise<CobroDeRenovacion | null> {
  await exigirQuienAdministra(req);
  const quien = quienOpera(req);
  return conCandado(req.payload, suscripcion.referencia, async (r) => {
    const s = await r.payload.findByID({ collection: "suscripciones", id: suscripcion.id, depth: 0, overrideAccess: true, req: r });
    return renovarConElCandado(r, s, quien, deps);
  });
}

/**
 * Lo de `crearCobroDeRenovacion` para quien ya tiene el candado de la suscripción y la leyó adentro (`cobros:avanzar`, que pasa por cada
 * suscripción con su propio candado): escribe con `r`, en su transacción. Quien llama ya decidió quién opera.
 */
export async function renovarConElCandado(r: PayloadRequest, s: Suscripcion, quien: string, deps: Dependencias): Promise<CobroDeRenovacion | null> {
  const ahora = deps.reloj.ahora();
  if (s.medio !== "transferencia" || s.pagadoHasta == null || s.bajaPedidaEn != null || suscripcionTerminada(s, ahora)) return null;
  const { diasDeAvisoDeRenovacion } = await diasDeCobros(r);
  const venceEl = new Date(s.pagadoHasta).toISOString();
  if (ahora.getTime() < sumarDias(new Date(venceEl), -diasDeAvisoDeRenovacion).getTime()) return null;

  const { docs } = await r.payload.find({
    collection: "cobros",
    where: {
      and: [
        { suscripcion: { equals: s.id } },
        { concepto: { equals: "periodo" } },
        { medio: { equals: "transferencia" } },
        { or: [{ estado: { equals: "pendiente" } }, { and: [{ estado: { equals: "aprobado" } }, { venceEl: { equals: venceEl } }] }] },
      ],
    },
    sort: "id",
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req: r,
  });
  const yaEsta = docs[0];
  if (yaEsta !== undefined) return { cobroId: yaEsta.id, venceEl: new Date(yaEsta.venceEl ?? venceEl).toISOString(), creado: false };

  const cobro = await r.payload.create({
    collection: "cobros",
    data: {
      clienta: idDeRelacion(s.clienta)!,
      suscripcion: s.id,
      concepto: "periodo",
      monto: s.monto,
      medio: "transferencia",
      estado: "pendiente",
      referencia: nuevaReferencia(),
      venceEl,
      historial: [{ en: ahora.toISOString(), a: "pendiente", quien }],
    },
    depth: 0,
    overrideAccess: true,
    req: r,
  });
  // El correo `renovacionPorTransferencia` (tarea 17): solo con el cobro nuevo, así pedirlo otra vez no avisa de nuevo.
  await anotarSuceso(r, { tipo: "renovacionPedida", clientaId: idDeRelacion(s.clienta)!, suscripcionId: s.id, cobroId: cobro.id }, deps.reloj);
  return { cobroId: cobro.id, venceEl, creado: true };
}
