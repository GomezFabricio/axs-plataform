import type { Payload, PayloadRequest, Where } from "payload";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { correoDeAvisosDeAxs, textosDeCobros } from "../../globals/Parametros";
import type { AvisoEnviado, Clienta, Cobro, Suscripcion } from "../../payload-types";
import { peticionDelSistema } from "../../permisos/actorDeSistema";
import { puede } from "../../permisos/motor";
import { personaDe } from "../../permisos/persona";
import { CorreoDePayload } from "../adaptadores/correoDePayload";
import { diaArgentino } from "../dominio/periodos";
import { alSuceder } from "../eventos";
import type { Oyente, SucesoDeCobro } from "../eventos";
import type { DependenciasDeCobros } from "../puertos";
import { relojDelSistema } from "../reloj";
import { conCandado } from "./candado";
import {
  completarMarcas,
  esCorreoParaAxs,
  lineaDelMotivoDelRechazo,
  marcasDe,
  pieDeLosCorreosALaClienta,
} from "../textos";
import type { MarcaDeCorreo, TipoDeCorreo } from "../textos";

/**
 * Los correos de cobros (diseño de suscripciones y cobros, secciones 6, 7 y 18; D26, D53, D55, nota a D81).
 *
 * - **Uno por suceso.** `avisar` inserta la fila `(tipo, objeto, momento)` en `avisos-enviados` y recién después manda; si la fila ya
 *   estaba, no manda (`yaEnviado`). Un envío que falla no se reintenta: la fila ya está, el cobro no se deshace y queda una línea en el
 *   log sin el destinatario (`falloElEnvio`). Un correo que no salió porque no había adaptador (`noSalio` del puerto) deja la fila marcada
 *   (`noSalio`): nunca se intentó, y quien lo necesita (el aviso de un aumento, D51) lo manda una vez cuando hay adaptador con
 *   `reintentarSiNoSalio` (ruling de la revisión de la tarea 17).
 * - **Después de confirmar.** Los correos los manda el oyente de los sucesos (`oyenteDeCorreos`), que corre en `entregarSucesos`, fuera
 *   de toda transacción: `avisar` se niega a correr dentro de una. Si el oyente falla antes de insertar la fila (la base, un dato que
 *   falta), el suceso queda sin entregar y la conciliación lo reintenta.
 * - **Los textos son parámetros** (`textosDeCobros`): cada correo es su asunto y su cuerpo con las marcas completadas. Ningún correo sale
 *   con una marca sin su valor. Al de la clienta se le agrega al pie el enlace al botón de arrepentimiento (D55); al del rechazo de una
 *   transferencia, la línea con el motivo que escribió Axs.
 * - **A quién:** el correo de quien paga de la suscripción y las personas del cliente con `cobros.ver` (por `puede`, nunca por el nombre
 *   de un perfil); los de Axs, a `correoDeAvisosDeAxs`, y sin él no se mandan. Ningún log lleva un correo ni un monto.
 */

export type ResultadoDeAvisar = "enviado" | "yaEnviado" | "falloElEnvio";

export interface AvisoDeCorreo {
  tipo: TipoDeCorreo;
  /** A qué se refiere el correo: `suscripcion:12`, `cobro:34`. */
  objeto: string;
  /** Cuándo pasó lo que avisa: el período, el instante del rechazo. Con `tipo` y `objeto`, la clave que no se repite. */
  momento: string;
  para: string[];
  /** El valor de cada marca que la plantilla lleva. */
  valores: Partial<Record<MarcaDeCorreo, string>>;
  /** Una línea fija que va después del cuerpo (el motivo de un rechazo). */
  detalle?: string;
}

export type DependenciasDeLosCorreos = Pick<DependenciasDeCobros, "correo" | "reloj">;

export interface OpcionesDeAvisar {
  /**
   * Si la fila ya estaba marcada `noSalio` (el CMS no tenía adaptador de correo y el correo nunca se intentó), se manda ahora, una sola vez:
   * la fila se reclama bajo un candado antes de mandar, así dos corridas a la vez no lo mandan dos veces. Una fila de un envío que el
   * adaptador rechazó no se reintenta nunca (sección 18). Sin la opción, una fila que ya estaba es `yaEnviado`, como siempre.
   */
  reintentarSiNoSalio?: boolean;
}

/** La variable de entorno con la dirección del sitio de Axs: de ahí sale el enlace al botón de arrepentimiento del pie (D55, D64). */
export const VARIABLE_DEL_SITIO_DE_AXS = "URL_DEL_SITIO_DE_AXS";

export const MENSAJE_DENTRO_DE_UNA_TRANSACCION =
  "Un correo de cobros se manda después de confirmar: avisar no corre dentro de una transacción.";

const SERVIDORES_LOCALES = new Set(["localhost", "127.0.0.1"]);

/**
 * El origen del sitio de Axs (`URL_DEL_SITIO_DE_AXS`), o `null` si la variable falta o no es `https://` (o `http://` de un servidor
 * local). Es el único origen al que responde el CORS del botón de arrepentimiento (D64).
 */
export function origenDelSitioDeAxs(entorno: Record<string, string | undefined> = process.env): string | null {
  const dicha = entorno[VARIABLE_DEL_SITIO_DE_AXS]?.trim() ?? "";
  let url: URL | null = null;
  try {
    url = dicha === "" ? null : new URL(dicha);
  } catch {
    url = null;
  }
  const sirve = url !== null && (url.protocol === "https:" || (url.protocol === "http:" && SERVIDORES_LOCALES.has(url.hostname)));
  return url !== null && sirve ? url.origin : null;
}

/**
 * El enlace al botón de arrepentimiento del sitio de Axs (`URL_DEL_SITIO_DE_AXS` y `RUTA_DEL_ARREPENTIMIENTO`). Sin la variable, o con una
 * que no es `https://` (o `http://` de un servidor local), lanza: un correo a la clienta no sale sin ese enlace, y el suceso queda para la
 * corrida siguiente.
 */
export function enlaceDelBotonDeArrepentimiento(entorno: Record<string, string | undefined> = process.env): string {
  const origen = origenDelSitioDeAxs(entorno);
  if (origen === null) {
    throw new Error(`Falta ${VARIABLE_DEL_SITIO_DE_AXS} (https://...): un correo a la clienta no sale sin el enlace al botón de arrepentimiento.`);
  }
  return `${origen}${RUTA_DEL_ARREPENTIMIENTO}`;
}

/** El panel, que es a donde lleva la marca `{enlace}`: la dirección del CMS (`serverURL`) y `/admin`. */
export function enlaceDelPanel(payload: Pick<Payload, "config">): string {
  return new URL("/admin", payload.config.serverURL).href;
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** El día de Argentina de un instante, como lo lee la clienta: «17 de marzo de 2027» (D50). */
export function textoDeFecha(instante: Date): string {
  const [anio, mes, dia] = diaArgentino(instante).split("-").map(Number) as [number, number, number];
  return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}

/** Un monto en pesos enteros como lo lee la clienta: «$29.900» (D23). */
export function textoDePesos(monto: number): string {
  return `$${String(monto).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

function nombreDelError(error: unknown): string {
  return error instanceof Error ? error.name : "error desconocido";
}

/** Cada destinatario una vez, recortado y en minúsculas: dos personas con el mismo correo reciben uno solo. */
function sinRepetir(para: readonly string[]): string[] {
  return [...new Set(para.map((correo) => correo.trim().toLowerCase()).filter((correo) => correo !== ""))];
}

/** Lanza si la plantilla lleva una marca que no tiene su valor: ningún correo sale con `{codigo}` escrito tal cual. */
function comprobarLasMarcas(tipo: TipoDeCorreo, textos: readonly string[], valores: AvisoDeCorreo["valores"]): void {
  for (const marca of textos.flatMap(marcasDe)) {
    if (typeof valores[marca as MarcaDeCorreo] !== "string") throw new RangeError(`Al correo ${tipo} le falta el valor de {${marca}}.`);
  }
}

/** Lo que identifica un correo que se manda una sola vez: la clave única de su fila en `avisos-enviados`. */
type ClaveDeUnCorreo = { tipo: string; objeto: string; momento: string };

function dondeEstaElAviso(aviso: ClaveDeUnCorreo): Where {
  return { and: [{ tipo: { equals: aviso.tipo } }, { objeto: { equals: aviso.objeto } }, { momento: { equals: aviso.momento } }] };
}

async function filaDelAviso(req: PayloadRequest, aviso: ClaveDeUnCorreo): Promise<AvisoEnviado | null> {
  const { docs } = await req.payload.find({ collection: "avisos-enviados", where: dondeEstaElAviso(aviso), limit: 1, depth: 0, overrideAccess: true, req });
  return docs[0] ?? null;
}

/**
 * Reclama una fila que no salió para mandarla ahora: bajo el candado de la fila la relee y, si sigue sin salir y sin `enviadoEn`, le
 * saca la marca. Devuelve si la reclamó: otra corrida que llegó primero ya la está mandando.
 */
async function reclamarLaQueNoSalio(req: PayloadRequest, fila: AvisoEnviado): Promise<boolean> {
  return conCandado(req.payload, `avisoEnviado:${fila.id}`, async (r) => {
    const guardada = await r.payload.findByID({ collection: "avisos-enviados", id: fila.id, depth: 0, overrideAccess: true, req: r });
    if (guardada.noSalio !== true || guardada.enviadoEn != null) return false;
    await r.payload.update({ collection: "avisos-enviados", id: fila.id, data: { noSalio: false }, depth: 0, overrideAccess: true, req: r });
    return true;
  });
}

/**
 * La fila del aviso, o `null` si ya estaba: la insertó otra entrega de este suceso, también una que corre a la vez. Con
 * `reintentarSiNoSalio`, una fila que no salió se reclama y se devuelve.
 */
async function reservarElAviso(req: PayloadRequest, aviso: ClaveDeUnCorreo, opciones: OpcionesDeAvisar): Promise<number | null> {
  const previa = await filaDelAviso(req, aviso);
  if (previa !== null) return opciones.reintentarSiNoSalio === true && (await reclamarLaQueNoSalio(req, previa)) ? previa.id : null;
  try {
    const fila = await req.payload.create({
      collection: "avisos-enviados",
      data: { tipo: aviso.tipo, objeto: aviso.objeto, momento: aviso.momento },
      depth: 0,
      overrideAccess: true,
      req: peticionDelSistema(req),
    });
    return fila.id;
  } catch (error) {
    // La clave es única: si otra entrega la insertó primero, este correo ya es suyo.
    if ((await filaDelAviso(req, aviso)) !== null) return null;
    throw error;
  }
}

/** Marca la fila: el correo no salió porque no había adaptador. Si no se puede marcar, queda como un envío fallido y una línea en el log. */
async function marcarQueNoSalio(req: PayloadRequest, fila: number, tipo: string): Promise<void> {
  try {
    await req.payload.update({ collection: "avisos-enviados", id: fila, data: { noSalio: true }, depth: 0, overrideAccess: true, req: peticionDelSistema(req) });
  } catch (error) {
    req.payload.logger.error({ tipo, error: nombreDelError(error) }, "Un correo de cobros no salió y no quedó anotado que no salió.");
  }
}

/** Un correo ya armado que se manda una sola vez por `(tipo, objeto, momento)`: el asunto y el texto salen completos de quien llama. */
export interface CorreoDeUnaVez extends ClaveDeUnCorreo {
  para: string[];
  asunto: string;
  texto: string;
}

/**
 * Manda un correo ya armado una sola vez por `(tipo, objeto, momento)`: inserta la fila en `avisos-enviados` y después lo manda a cada
 * destinatario, de a uno (ninguno ve el correo de otro). Es lo que comparten los correos de cobros (`avisar`) y los del alta (que usan
 * tipos `altas.<correo>`, D72): la reserva, el envío y la marca `noSalio`. El `tipo` es un texto: cada módulo pone los suyos.
 *
 * Lanza, sin insertar nada, si se lo llama dentro de una transacción o sin destinatarios. Un envío que falla no lanza: devuelve
 * `falloElEnvio` y la fila queda sin `enviadoEn`; si no salió porque no había adaptador, además queda marcada `noSalio` (con
 * `reintentarSiNoSalio`, la corrida siguiente la manda). Ningún log lleva el destinatario ni el texto.
 */
export async function mandarUnaVez(
  req: PayloadRequest,
  correo: CorreoDeUnaVez,
  deps: DependenciasDeLosCorreos,
  opciones: OpcionesDeAvisar = {},
): Promise<ResultadoDeAvisar> {
  if (req.transactionID !== undefined) throw new Error(MENSAJE_DENTRO_DE_UNA_TRANSACCION);
  const para = sinRepetir(correo.para);
  if (para.length === 0) throw new RangeError("Un correo de cobros necesita al menos un destinatario.");

  const fila = await reservarElAviso(req, correo, opciones);
  if (fila === null) return "yaEnviado";

  let rechazado = false;
  let noSalio = false;
  for (const destinatario of para) {
    try {
      // Sin un adaptador de verdad el correo no sale: no cuenta como enviado (D51). No es un rechazo: nunca se intentó.
      if ((await deps.correo.enviar({ para: destinatario, asunto: correo.asunto, texto: correo.texto })) === "noSalio") noSalio = true;
    } catch (error) {
      rechazado = true;
      req.payload.logger.error({ tipo: correo.tipo, error: nombreDelError(error) }, "Un correo de cobros no se pudo mandar: no se reintenta.");
    }
  }
  // Un rechazo del adaptador gana: ese correo no se reintenta nunca, aunque a otro destinatario no le haya salido.
  if (noSalio && !rechazado) await marcarQueNoSalio(req, fila, correo.tipo);
  if (rechazado || noSalio) return "falloElEnvio";

  try {
    await req.payload.update({
      collection: "avisos-enviados",
      id: fila,
      data: { enviadoEn: deps.reloj.ahora().toISOString() },
      depth: 0,
      overrideAccess: true,
      req: peticionDelSistema(req),
    });
  } catch (error) {
    req.payload.logger.error({ tipo: correo.tipo, error: nombreDelError(error) }, "Un correo de cobros salió pero no quedó anotado cuándo.");
  }
  return "enviado";
}

/**
 * Manda un correo de cobros una sola vez por `(tipo, objeto, momento)`. La plantilla sale de los parámetros; al de la clienta se le agrega
 * el pie. El reservar, mandar y marcar es `mandarUnaVez`.
 *
 * Lanza, sin insertar nada, si se lo llama dentro de una transacción, sin destinatarios, con una marca sin su valor o sin la dirección
 * del sitio de Axs para el pie.
 */
export async function avisar(
  req: PayloadRequest,
  aviso: AvisoDeCorreo,
  deps: DependenciasDeLosCorreos,
  opciones: OpcionesDeAvisar = {},
): Promise<ResultadoDeAvisar> {
  if (req.transactionID !== undefined) throw new Error(MENSAJE_DENTRO_DE_UNA_TRANSACCION);
  const para = sinRepetir(aviso.para);
  if (para.length === 0) throw new RangeError("Un correo de cobros necesita al menos un destinatario.");

  const plantilla = (await textosDeCobros(req)).correos[aviso.tipo];
  comprobarLasMarcas(aviso.tipo, [plantilla.asunto, plantilla.cuerpo], aviso.valores);
  const partes = [
    completarMarcas(plantilla.cuerpo, aviso.valores),
    ...(aviso.detalle === undefined ? [] : [aviso.detalle]),
    ...(esCorreoParaAxs(aviso.tipo) ? [] : [pieDeLosCorreosALaClienta(enlaceDelBotonDeArrepentimiento())]),
  ];
  return mandarUnaVez(
    req,
    { tipo: aviso.tipo, objeto: aviso.objeto, momento: aviso.momento, para, asunto: completarMarcas(plantilla.asunto, aviso.valores), texto: partes.join("\n\n") },
    deps,
    opciones,
  );
}

type PersonaGuardada = { id: number; email?: unknown };

/**
 * Las personas de ese cliente que ven sus cobros: las de tipo clienta que lo tienen entre sus clientas y tienen `cobros.ver`, juzgado con
 * `puede` del motor (una persona inactiva no recibe nada). Nunca se elige por el nombre de un perfil. Lee la base sin hooks.
 */
export async function destinatariosDeLaClienta(req: PayloadRequest, clientaId: number): Promise<string[]> {
  const { docs } = await req.payload.db.find<PersonaGuardada>({
    collection: "usuarios",
    where: { and: [{ tipo: { equals: "clienta" } }, { clientas: { in: [clientaId] } }] },
    select: { email: true, tipo: true, alcance: true, perfiles: true, clientas: true },
    sort: "id",
    limit: 0,
    pagination: false,
    req,
  });
  const correos: string[] = [];
  for (const fila of docs) {
    if (typeof fila.email === "string" && puede(await personaDe(req, fila), "cobros.ver")) correos.push(fila.email);
  }
  return correos;
}

/** Lo que el oyente arma de cada suceso: el correo sin destinatarios, de quién es, y para la clienta, su suscripción. */
interface CorreoDeUnSuceso {
  aviso: Omit<AvisoDeCorreo, "para">;
  suscripcion: Suscripcion | null;
}

function instante(valor: string | null | undefined): Date | null {
  return typeof valor === "string" ? new Date(valor) : null;
}

/** Si la suscripción ya quedó pagada más allá de ese período: el aviso de que no se pagó llegaría tarde. */
function yaSePagoDespuesDe(s: Suscripcion, periodo: Date): boolean {
  const pagadoHasta = instante(s.pagadoHasta);
  return pagadoHasta !== null && pagadoHasta.getTime() > periodo.getTime();
}

async function leerSuscripcion(req: PayloadRequest, id: number): Promise<Suscripcion> {
  return req.payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true, req });
}

async function leerCobro(req: PayloadRequest, id: number): Promise<Cobro> {
  return req.payload.findByID({ collection: "cobros", id, depth: 0, overrideAccess: true, req });
}

/** La suscripción viva del cliente (la que paga el diseño y los extras, D80), o `null`. */
async function suscripcionVivaDe(req: PayloadRequest, clientaId: number): Promise<Suscripcion | null> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0] ?? null;
}

/**
 * El nombre del sitio como lo lee la clienta: su dominio, o el nombre del cliente si no tiene uno. Es la marca `{sitio}` de los correos y lo
 * que la clienta escribe para confirmar la baja (sección 14).
 */
export function nombreDelSitio(clienta: Pick<Clienta, "nombre" | "dominio">): string {
  return clienta.dominio?.trim() || clienta.nombre;
}

/** `{cliente}`, `{sitio}` y `{enlace}`, que todo correo puede llevar. Los usan también los correos que manda `cobros:avanzar`. */
export function valoresDeLaClienta(req: PayloadRequest, clienta: Clienta): Pick<Record<MarcaDeCorreo, string>, "cliente" | "sitio" | "enlace"> {
  return { cliente: clienta.nombre, sitio: nombreDelSitio(clienta), enlace: enlaceDelPanel(req.payload) };
}

/**
 * El correo de cada suceso, con las cinco marcas siempre completas (así Axs puede usar cualquiera al editar un texto). La clave y las
 * fechas de un período salen del suceso, fijadas al anotarlo: la entrega es al menos una vez y puede llegar después de un pago. `null` si
 * el suceso no lleva correo: `suscripcionActivada` (el pago ya lo avisa `pagoAprobado`); un cobro que ya no está rechazado o un período
 * que ya se pagó; la baja cumplida (su confirmación salió con `bajaPedida`), el descarte de una pendiente (D79) y el rechazo de una transferencia de
 * un cliente todavía en alta (D68: lo avisa el alta con su propio correo).
 */
async function correoDelSuceso(req: PayloadRequest, suceso: SucesoDeCobro): Promise<CorreoDeUnSuceso | null> {
  if (suceso.tipo === "suscripcionActivada") return null;
  const clienta = await req.payload.findByID({ collection: "clientas", id: suceso.clientaId, depth: 0, overrideAccess: true, req });
  // Un cliente todavía en alta no tiene panel al que entrar: este correo iría al correo de quien paga con un enlace a una pantalla que la
  // persona no puede abrir. El rechazo se lo avisa `altas:avanzar` con su propio correo y el enlace de su alta (D68, D51). Los demás
  // correos de cobros salen como siempre.
  if (suceso.tipo === "transferenciaRechazada" && clienta.enAlta === true) return null;
  const comunes = valoresDeLaClienta(req, clienta);

  if (suceso.tipo === "transferenciaRechazada" || suceso.tipo === "transferenciaInformada") {
    const cobro = await leerCobro(req, suceso.cobroId);
    const suscripcion = suceso.suscripcionId === null ? await suscripcionVivaDe(req, suceso.clientaId) : await leerSuscripcion(req, suceso.suscripcionId);
    const informadaEn = instante(cobro.transferencia?.informadaEn) ?? new Date(cobro.createdAt);
    const valores = { ...comunes, monto: textoDePesos(cobro.monto), fecha: textoDeFecha(informadaEn) };
    if (suceso.tipo === "transferenciaInformada") {
      return { aviso: { tipo: "transferenciaInformada", objeto: `cobro:${cobro.id}`, momento: `informada:${informadaEn.toISOString()}`, valores }, suscripcion };
    }
    const motivo = cobro.transferencia?.motivoDelRechazo?.trim();
    return {
      aviso: {
        tipo: "transferenciaRechazada",
        objeto: `cobro:${cobro.id}`,
        momento: "rechazada",
        valores,
        ...(motivo ? { detalle: lineaDelMotivoDelRechazo(motivo) } : {}),
      },
      suscripcion,
    };
  }

  const s = await leerSuscripcion(req, suceso.suscripcionId);
  const objeto = `suscripcion:${s.id}`;
  const montoDeLaSuscripcion = textoDePesos(s.monto);

  if (suceso.tipo === "pagoAprobado" || suceso.tipo === "renovacionPedida") {
    const cobro = await leerCobro(req, suceso.cobroId);
    const valores = { ...comunes, monto: textoDePesos(cobro.monto) };
    if (suceso.tipo === "pagoAprobado") {
      const hasta = instante(cobro.periodoHasta) ?? instante(s.pagadoHasta) ?? new Date(cobro.updatedAt);
      return { aviso: { tipo: "pagoRecibido", objeto: `cobro:${cobro.id}`, momento: "aprobado", valores: { ...valores, fecha: textoDeFecha(hasta) } }, suscripcion: s };
    }
    const vence = instante(cobro.venceEl) ?? instante(s.pagadoHasta) ?? new Date(cobro.createdAt);
    return { aviso: { tipo: "renovacionPorTransferencia", objeto: `cobro:${cobro.id}`, momento: "renovacion", valores: { ...valores, fecha: textoDeFecha(vence) } }, suscripcion: s };
  }

  if (suceso.tipo === "cobroRechazado" || suceso.tipo === "suscripcionEnGracia" || suceso.tipo === "suscripcionPausada") {
    const periodo = new Date(suceso.periodo);
    if (yaSePagoDespuesDe(s, periodo)) return null;
    const momento = `periodo:${periodo.toISOString()}`;
    if (suceso.tipo === "suscripcionPausada") {
      const valores = { ...comunes, monto: montoDeLaSuscripcion, fecha: textoDeFecha(new Date(suceso.conservadoHasta)) };
      return { aviso: { tipo: "sitioPausado", objeto, momento, valores }, suscripcion: s };
    }
    let monto = montoDeLaSuscripcion;
    if (suceso.tipo === "cobroRechazado") {
      const cobro = await leerCobro(req, suceso.cobroId);
      // Un reintento del débito que entró después (D48): ya no hay nada que avisar.
      if (cobro.estado !== "rechazado") return null;
      monto = textoDePesos(cobro.monto);
    }
    // Un cobro del débito que no entró y la entrada en la gracia avisan lo mismo: la misma clave, un solo correo por período.
    const valores = { ...comunes, monto, fecha: textoDeFecha(new Date(suceso.finDeLaGracia)) };
    return { aviso: { tipo: "cobroFallido", objeto, momento, valores }, suscripcion: s };
  }

  if (suceso.tipo === "borradoProximo") {
    const seBorraDesde = new Date(suceso.seBorraDesde);
    return {
      aviso: { tipo: "avisoDeBorrado", objeto, momento: `borrado:${seBorraDesde.toISOString()}`, valores: { ...comunes, monto: montoDeLaSuscripcion, fecha: textoDeFecha(seBorraDesde) } },
      suscripcion: s,
    };
  }

  if (suceso.tipo === "bajaPedida") {
    const termina = new Date(suceso.terminaEn);
    const valores = { ...comunes, monto: montoDeLaSuscripcion, fecha: textoDeFecha(termina) };
    return { aviso: { tipo: "bajaConfirmada", objeto, momento: `baja:${termina.toISOString()}`, valores }, suscripcion: s };
  }

  // `suscripcionDadaDeBaja`: lo decide la causa que puso el servicio, nunca el motivo que escribió la clienta.
  if (suceso.causa !== "arrepentimiento") return null;
  // Una suscripción se arrepiente una sola vez (queda terminada): la clave es la suscripción y nada que cambie después. La de antes caía en
  // `updatedAt` sin `terminadaEn`, y cada escritura de la suscripción la cambiaba: el mismo suceso entregado otra vez mandaba otro correo.
  const termina = instante(s.terminadaEn) ?? new Date(s.updatedAt);
  const valores = { ...comunes, monto: montoDeLaSuscripcion, fecha: textoDeFecha(termina) };
  return { aviso: { tipo: "arrepentimientoRecibido", objeto, momento: "arrepentimiento", valores }, suscripcion: s };
}

/**
 * A quién va un correo a la clienta: el correo de quien paga de la suscripción (si tiene una) y las personas del cliente con `cobros.ver`,
 * cada uno una vez. Lo usan el oyente de los sucesos y los correos que manda `cobros:avanzar`.
 */
export async function destinatariosDeLaSuscripcion(
  req: PayloadRequest,
  clientaId: number,
  suscripcion: Pick<Suscripcion, "correoDelPagador"> | null,
): Promise<string[]> {
  const delPagador = suscripcion?.correoDelPagador?.trim();
  return sinRepetir([...(delPagador ? [delPagador] : []), ...(await destinatariosDeLaClienta(req, clientaId))]);
}

/** A quién va el correo: Axs, o quien paga y las personas del cliente con `cobros.ver`. */
async function destinatariosDe(req: PayloadRequest, suceso: SucesoDeCobro, correo: CorreoDeUnSuceso): Promise<string[]> {
  if (esCorreoParaAxs(correo.aviso.tipo)) {
    const deAxs = await correoDeAvisosDeAxs(req);
    return deAxs === null ? [] : [deAxs];
  }
  return destinatariosDeLaSuscripcion(req, suceso.clientaId, correo.suscripcion);
}

/** Las dependencias del oyente en el servidor: el correo de Payload y el reloj del sistema. No arma el proveedor de pagos: no lo usa. */
export function dependenciasDeLosCorreos(payload: Payload): DependenciasDeLosCorreos {
  return { correo: new CorreoDePayload(payload), reloj: relojDelSistema };
}

/**
 * El oyente de los sucesos que manda el correo de cada uno. Un correo sin destinatarios (un cliente sin nadie que vea sus cobros, o los
 * de Axs sin `correoDeAvisosDeAxs`) no se manda y deja una línea en el log. Los tests le pasan sus dependencias.
 */
export function oyenteDeCorreos(dependencias: (payload: Payload) => DependenciasDeLosCorreos = dependenciasDeLosCorreos): Oyente {
  return async (suceso, req) => {
    const correo = await correoDelSuceso(req, suceso);
    if (correo === null) return;
    const para = await destinatariosDe(req, suceso, correo);
    if (para.length === 0) {
      req.payload.logger.info({ tipo: correo.aviso.tipo }, "Un correo de cobros no tiene a quién mandarse: no sale.");
      return;
    }
    await avisar(req, { ...correo.aviso, para }, dependencias(req.payload));
  };
}

/** El oyente del proceso, en `globalThis` como los oyentes (cada ruta de Next trae su copia de los módulos). */
const CLAVE_DEL_OYENTE = Symbol.for("axs.cobros.oyenteDeCorreos");

/** El oyente de los correos de este proceso, con las dependencias del servidor. */
export function oyenteDeCorreosDelProceso(): Oyente {
  const global = globalThis as { [CLAVE_DEL_OYENTE]?: Oyente };
  return (global[CLAVE_DEL_OYENTE] ??= oyenteDeCorreos());
}

/** Registra el oyente de los correos de cobros, una sola vez por proceso. Lo llama `payload.config.ts`. */
export function registrarLosCorreosDeCobros(): void {
  alSuceder(oyenteDeCorreosDelProceso());
}
