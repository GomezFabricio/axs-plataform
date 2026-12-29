import { randomBytes } from "node:crypto";
import { createLocalReq, isolateObjectProperty } from "payload";
import type { Payload, PayloadRequest } from "payload";
import type { Alta } from "../../payload-types";
import { ETIQUETAS_DE_ORIGEN, ETIQUETAS_DE_RUBRO } from "../../collections/Altas";
import { perfilDuenoGuardado } from "../../collections/reglasDeDuenos";
import { aplicarClaveProvisoria } from "../../claves/claveProvisoria";
import { alSuceder } from "../../cobros/eventos";
import type { Oyente } from "../../cobros/eventos";
import { dependenciasDeLosCorreos, enlaceDelPanel, nombreDelSitio, origenDelSitioDeAxs, textoDeFecha } from "../../cobros/servicios/avisar";
import type { DependenciasDeLosCorreos } from "../../cobros/servicios/avisar";
import { conCandado } from "../../cobros/servicios/candado";
import { correoDeAvisosDeAxs, parametrosDeAltas } from "../../globals/Parametros";
import { RUTA_DE_PRIMEROS_PASOS } from "../../panel/rutas";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { CLAVE_DUENA_CLIENTA } from "../../permisos/perfilesDuenos";
import { idDeRelacion } from "../../permisos/persona";
import type { Persona } from "../../permisos/tipos";
import { anotarEnElHistorial, cambiarEstado } from "../dominio/transiciones";
import type { EntradaDelHistorialDelAlta } from "../dominio/transiciones";
import { INTENTOS_DE_ACCESOS_MAXIMOS, MINUTOS_DE_UN_ENVIO_COLGADO } from "../dominio/tokenDeVista";
import {
  TEXTO_DEL_CORREO_CON_LOS_ACCESOS_ENVIADOS,
  TEXTO_DEL_CORREO_QUE_NO_SALIO,
  TEXTO_DEL_CORREO_QUE_YA_TENIA_CUENTA,
  VALOR_DE_UNA_MARCA_SIN_DATO,
} from "../textos";
import { enlaceDeLaFichaDelAlta, mandarCorreoDelAlta } from "./correos";

/**
 * Entregar los accesos de un alta pagada y reintentarlos (diseño del alta con vista previa, sección 10; D44, D64, D66, D67, D72, D79).
 * Crea cuentas y manda credenciales, así que cada paso se hizo para que **nunca haya dos** (una Titular por alta pagada, aunque el
 * oyente corra dos veces o a la vez que el comando), **ni una cuenta ajena tomada** (un correo que ya existe no se toca), ni una clave
 * en un lugar donde no tiene que estar (la provisoria sale solo en el correo: no se guarda, no se registra, no se devuelve).
 *
 * `entregarAccesos` va en tres pasos, y **ningún correo sale dentro de una transacción** (`mandarUnaVez` se niega) ni se anidan
 * candados (cada `conCandado` toma una conexión del pool, D64):
 *
 * 1. **Con el candado del alta** (`conCandado(payload, alta.referencia, ...)`): relee el alta; con `entregadosEn` escrito no hace nada;
 *    la pasa a `pagada`, busca una persona con ese correo y, si no existe, la crea como sistema con una contraseña al azar que nadie
 *    ve y le pone una provisoria; guarda `persona`, `entregadosEn`, `envio: pendiente` y el primer intento, y deja de marcar al cliente
 *    `enAlta`. Confirma. Con el correo de una cuenta que ya existe no la toca: `envio: correoEnUso`.
 * 2. **Sin candado:** manda el correo `accesos` con `mandarUnaVez` (el `momento` es el intento: un reintento es otra fila).
 * 3. **Con el candado:** guarda cómo salió (`enviado` o `fallido`), si el alta sigue en el mismo intento. Después avisa a Axs (`altaPagada`).
 *
 * Si el proceso muere entre 1 y 2, el alta queda con `envio: pendiente` y la provisoria que nadie leyó: `reintentarAccesos` la cambia
 * por otra y manda el correo de nuevo (la entrega no se puede repetir con la misma clave, porque no se guarda).
 */

export type ResultadoDeEntregarAccesos = "entregados" | "yaEntregados" | "correoEnUso" | "fallido";

/**
 * `fallido` es que no se reenvió nada: el correo no salió, o el alta no admite un reintento (sin persona, o el sistema ya llegó al tope
 * de `INTENTOS_DE_ACCESOS_MAXIMOS`). Quien decide si vale la pena intentar es `necesitaReintento`.
 */
export type ResultadoDeReintentarAccesos = "reenviados" | "yaEligioSuClave" | "fallido";

type EnvioDeLosAccesos = NonNullable<NonNullable<Alta["accesos"]>["envio"]>;

/** Quién queda en el historial del alta y en el registro de accesos cuando lo hace el sistema. */
const QUIEN_EL_SISTEMA = "sistema";
/** Y cuando lo hace una persona del panel: el registro de accesos guarda quién, el historial no lleva datos personales. */
const QUIEN_UNA_PERSONA_DEL_PANEL = "persona del panel";
const MS_DE_UN_MINUTO = 60_000;

/** Lo que el paso 1 deja para mandar el correo: todo lo que el correo lleva, ya resuelto. La clave vive solo acá, en memoria. */
interface CorreoPorMandar {
  altaId: number;
  referencia: string;
  intento: number;
  correo: string;
  valores: Record<string, string>;
}

/** Los textos que el correo `altaPagada` le dice a Axs, y lo que hace falta para armarlo. */
interface DatosDelAviso {
  marca: string;
  rubro: string;
  origen: string;
}

type PasoUno =
  | { tipo: "yaEntregados" }
  | { tipo: "correoEnUso"; aviso: DatosDelAviso }
  | { tipo: "creada"; correo: CorreoPorMandar; aviso: DatosDelAviso };

function textoOSinDato(valor: string | null | undefined): string {
  const limpio = valor?.trim() ?? "";
  return limpio === "" ? VALOR_DE_UNA_MARCA_SIN_DATO : limpio;
}

function datosDelAviso(alta: Alta): DatosDelAviso {
  return {
    marca: textoOSinDato(alta.marca),
    rubro: alta.rubro === undefined || alta.rubro === null ? textoOSinDato(alta.rubroLibre) : ETIQUETAS_DE_RUBRO[alta.rubro],
    origen: ETIQUETAS_DE_ORIGEN[alta.origen],
  };
}

/** Una petición del sistema, sin transacción: la de los correos, que no pueden salir dentro de una. */
function peticionSinTransaccion(payload: Payload): Promise<PayloadRequest> {
  return createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
}

/** Lo que dice un log de un error: su nombre y nada más (el mensaje de un adaptador de correo puede traer el destinatario). */
function nombreDelError(error: unknown): string {
  return error instanceof Error ? error.name : "error desconocido";
}

async function leerElAlta(payload: Payload, altaId: number, req?: PayloadRequest): Promise<Alta> {
  return payload.findByID({ collection: "altas", id: altaId, depth: 0, overrideAccess: true, ...(req === undefined ? {} : { req }) });
}

/** El correo del alta como se compara con el de una persona: recortado y en minúsculas (así lo guardan los dos). */
function correoDelAlta(alta: Alta): string {
  const correo = alta.correo?.trim().toLowerCase() ?? "";
  if (correo === "") throw new Error("El alta no tiene un correo al que mandar los accesos.");
  return correo;
}

/** El id de la persona con ese correo, o `null`. Lee la base sin hooks y dentro de la transacción de `req`. */
async function personaConElCorreo(req: PayloadRequest, correo: string): Promise<number | null> {
  const fila = await req.payload.db.findOne<{ id: number }>({ collection: "usuarios", where: { email: { equals: correo } }, select: { email: true }, req });
  return fila?.id ?? null;
}

/** Los valores de las marcas del correo `accesos` (la provisoria es `clave`). */
async function valoresDeLosAccesos(req: PayloadRequest, alta: Alta, clientaId: number, clave: string, vence: Date): Promise<Record<string, string>> {
  const clienta = await req.payload.findByID({ collection: "clientas", id: clientaId, depth: 0, overrideAccess: true, req });
  const panel = enlaceDelPanel(req.payload);
  return {
    nombre: textoOSinDato(alta.nombre ?? clienta.nombre),
    marca: textoOSinDato(alta.marca ?? clienta.nombre),
    correo: correoDelAlta(alta),
    clave,
    vence: textoDeFecha(vence),
    panel,
    primerosPasos: `${panel}${RUTA_DE_PRIMEROS_PASOS}`,
    sitio: nombreDelSitio(clienta),
  };
}

/**
 * El paso 1 de la entrega. Va dentro del candado del alta y solo lee y escribe el alta, su cliente y su persona: ningún correo, ningún
 * servicio del 5. Devuelve lo que el paso 2 necesita.
 */
async function fijarLaEntrega(req: PayloadRequest, altaId: number, deps: DependenciasDeLosCorreos): Promise<PasoUno> {
  const alta = await leerElAlta(req.payload, altaId, req);
  if (alta.accesos?.entregadosEn !== undefined && alta.accesos.entregadosEn !== null) return { tipo: "yaEntregados" };
  if (alta.plan !== "generico" || (alta.estado !== "vistaPrevia" && alta.estado !== "pagando" && alta.estado !== "pagada")) {
    throw new Error(`Un alta en «${alta.estado}» no entrega accesos.`);
  }
  const clientaId = idDeRelacion(alta.clienta);
  if (clientaId === undefined) throw new Error("El alta no tiene un cliente al que darle los accesos.");
  const correo = correoDelAlta(alta);
  const ahora = deps.reloj.ahora();
  const aviso = datosDelAviso(alta);

  const historial: EntradaDelHistorialDelAlta[] = [...(alta.historial ?? [])] as EntradaDelHistorialDelAlta[];
  let estado: Alta["estado"] = alta.estado;
  if (alta.estado !== "pagada") {
    const cambio = cambiarEstado(alta, "pagada", "El pago se confirmó.", QUIEN_EL_SISTEMA, ahora);
    estado = cambio.estado;
    historial.push(cambio.entradaDelHistorial);
  }

  // Una cuenta que ya existe no se toca: darle a una cuenta de otro el acceso a un cliente nuevo por un formulario público es una puerta
  // que no se abre sola (D21). Axs lo resuelve a mano.
  if ((await personaConElCorreo(req, correo)) !== null) {
    if (alta.estado === "pagada" && alta.accesos?.envio === "correoEnUso") return { tipo: "correoEnUso", aviso };
    await req.payload.update({
      collection: "altas",
      id: altaId,
      data: { estado, accesos: { ...(alta.accesos ?? {}), envio: "correoEnUso" }, historial },
      depth: 0,
      overrideAccess: true,
      req,
    });
    await req.payload.update({ collection: "clientas", id: clientaId, data: { enAlta: false }, depth: 0, overrideAccess: true, req });
    return { tipo: "correoEnUso", aviso };
  }

  const titular = await perfilDuenoGuardado(req, CLAVE_DUENA_CLIENTA);
  if (titular === undefined) throw new Error("No existe el perfil Titular: no se puede dar de alta a la persona del cliente.");
  const parametros = await parametrosDeAltas(req);
  const persona = await req.payload.create({
    collection: "usuarios",
    data: {
      email: correo,
      // Una contraseña que nadie ve: la persona entra con la provisoria y elige la suya.
      password: randomBytes(32).toString("base64url"),
      nombre: textoOSinDato(alta.nombre),
      tipo: "clienta",
      alcance: "asignadas",
      clientas: [clientaId],
      perfiles: [titular.id],
    },
    depth: 0,
    overrideAccess: true,
    req,
  });
  const provisoria = await aplicarClaveProvisoria(req, persona.id, { horas: parametros.horasDeLaClaveDeLosAccesos, ahora });
  await req.payload.update({
    collection: "altas",
    id: altaId,
    data: { estado, accesos: { persona: persona.id, entregadosEn: ahora.toISOString(), envio: "pendiente", intentos: 1 }, historial },
    depth: 0,
    overrideAccess: true,
    req,
  });
  await req.payload.update({ collection: "clientas", id: clientaId, data: { enAlta: false }, depth: 0, overrideAccess: true, req });
  const valores = await valoresDeLosAccesos(req, alta, clientaId, provisoria.clave, provisoria.vence);
  return { tipo: "creada", correo: { altaId, referencia: alta.referencia, intento: 1, correo, valores }, aviso };
}

/**
 * El paso 2: el correo `accesos`, fuera de toda transacción y del candado. `enviado` solo si el `Correo` dijo que salió; `noSalio` (sin
 * adaptador, en cualquier entorno, D67), un error del adaptador, un correo ya reservado o la falta de `URL_DEL_SITIO_DE_AXS` (el pie del
 * arrepentimiento no se puede armar, D66) son `fallido`. El log no lleva el destinatario ni la clave.
 */
async function mandarLosAccesos(payload: Payload, deps: DependenciasDeLosCorreos, correo: CorreoPorMandar): Promise<"enviado" | "fallido"> {
  if (origenDelSitioDeAxs() === null) {
    payload.logger.error("Falta URL_DEL_SITIO_DE_AXS (https://...): los accesos no salen sin el enlace al botón de arrepentimiento.");
    return "fallido";
  }
  try {
    const req = await peticionSinTransaccion(payload);
    const resultado = await mandarCorreoDelAlta(
      req,
      "accesos",
      { objeto: `alta:${correo.altaId}`, momento: `intento:${correo.intento}`, para: [correo.correo], valores: correo.valores },
      deps,
    );
    return resultado === "enviado" ? "enviado" : "fallido";
  } catch (error) {
    payload.logger.error({ error: nombreDelError(error) }, "No se pudo mandar el correo de accesos de un alta.");
    return "fallido";
  }
}

/**
 * El paso 3: cómo salió. Con el candado, relee el alta y solo escribe si sigue en el intento que mandó el correo: un envío que volvió
 * tarde (un reintento ya cambió la provisoria) no pisa lo del intento nuevo.
 */
async function guardarComoSalio(payload: Payload, referencia: string, altaId: number, intento: number, envio: EnvioDeLosAccesos): Promise<void> {
  await conCandado(payload, referencia, async (req) => {
    const alta = await leerElAlta(payload, altaId, req);
    if ((alta.accesos?.intentos ?? 0) !== intento || alta.accesos?.envio === envio) return;
    await req.payload.update({ collection: "altas", id: altaId, data: { accesos: { ...(alta.accesos ?? {}), envio } }, depth: 0, overrideAccess: true, req });
  });
}

/**
 * El correo `altaPagada` a `correoDeAvisosDeAxs` (paso 6): una vez por alta, con cómo terminó la entrega. Sin un correo de avisos queda una
 * línea en el log; un error no deshace nada de lo entregado.
 */
async function avisarAAxs(payload: Payload, deps: DependenciasDeLosCorreos, altaId: number, aviso: DatosDelAviso, cuenta: string): Promise<void> {
  try {
    const req = await peticionSinTransaccion(payload);
    const para = await correoDeAvisosDeAxs(req);
    if (para === null) {
      payload.logger.info("Se pagó un alta y no hay un correo de avisos de Axs: el aviso no sale.");
      return;
    }
    await mandarCorreoDelAlta(
      req,
      "altaPagada",
      {
        objeto: `alta:${altaId}`,
        momento: "pagada",
        para: [para],
        valores: { marca: aviso.marca, rubro: aviso.rubro, origen: aviso.origen, ficha: enlaceDeLaFichaDelAlta(payload, altaId), aviso: cuenta },
      },
      deps,
    );
  } catch (error) {
    payload.logger.error({ error: nombreDelError(error) }, "No se pudo avisar a Axs que se pagó un alta.");
  }
}

/**
 * Entrega los accesos de un alta pagada, **una sola vez**: lo cuida `entregadosEn`, que el paso 1 escribe dentro del candado del alta.
 * Dos llamadas a la vez (el oyente de los sucesos y `altas:avanzar`) dan una persona, una provisoria y un correo.
 *
 * - `entregados`: nació la persona y el correo salió. `fallido`: nació y el correo no salió (queda para `reintentarAccesos`).
 * - `correoEnUso`: ya había una cuenta con ese correo y no se la tocó; Axs lo resuelve desde «Pagadas».
 * - `yaEntregados`: otra llamada ya los entregó.
 *
 * Lanza si el alta no existe, no es genérica, no está pagable o no tiene correo ni cliente: el suceso queda sin entregar y a la vista de
 * Axs (la entrega al menos una vez del 5).
 */
export async function entregarAccesos(payload: Payload, altaId: number, deps: DependenciasDeLosCorreos): Promise<ResultadoDeEntregarAccesos> {
  const { referencia } = await leerElAlta(payload, altaId);
  const paso = await conCandado(payload, referencia, (req) => fijarLaEntrega(req, altaId, deps));
  if (paso.tipo === "yaEntregados") return "yaEntregados";
  if (paso.tipo === "correoEnUso") {
    await avisarAAxs(payload, deps, altaId, paso.aviso, TEXTO_DEL_CORREO_QUE_YA_TENIA_CUENTA);
    return "correoEnUso";
  }
  const salio = await mandarLosAccesos(payload, deps, paso.correo);
  await guardarComoSalio(payload, referencia, altaId, paso.correo.intento, salio === "enviado" ? "enviado" : "fallido");
  await avisarAAxs(payload, deps, altaId, paso.aviso, salio === "enviado" ? TEXTO_DEL_CORREO_CON_LOS_ACCESOS_ENVIADOS : TEXTO_DEL_CORREO_QUE_NO_SALIO);
  return salio === "enviado" ? "entregados" : "fallido";
}

/**
 * Si el sistema tiene que reintentar los accesos de esa alta en `ahora` (`altas:avanzar` filtra con esto, y `reintentarAccesos` lo vuelve a
 * comprobar bajo el candado): una alta pagada con una persona creada, cuyo envío `fallo`, o quedó `pendiente` hace más de
 * `MINUTOS_DE_UN_ENVIO_COLGADO` (el proceso murió antes del correo), y que no llegó a `INTENTOS_DE_ACCESOS_MAXIMOS` intentos. `entregadosEn`
 * es la hora del último intento: cada reintento la renueva. Si la persona ya eligió su contraseña lo dice `reintentarAccesos`, que mira la
 * cuenta.
 */
export function necesitaReintento(alta: Pick<Alta, "estado" | "accesos">, ahora: Date): boolean {
  const accesos = alta.accesos;
  if (alta.estado !== "pagada" || accesos === undefined || accesos === null) return false;
  if (idDeRelacion(accesos.persona) === undefined) return false;
  if ((accesos.intentos ?? 0) >= INTENTOS_DE_ACCESOS_MAXIMOS) return false;
  if (accesos.envio === "fallido") return true;
  if (accesos.envio !== "pendiente" || accesos.entregadosEn === undefined || accesos.entregadosEn === null) return false;
  return ahora.getTime() - new Date(accesos.entregadosEn).getTime() > MINUTOS_DE_UN_ENVIO_COLGADO * MS_DE_UN_MINUTO;
}

type PasoUnoDelReintento = { tipo: "nada" } | { tipo: "yaEligio" } | { tipo: "reenviar"; correo: CorreoPorMandar };

/** El paso 1 del reintento, con el candado del alta: comprueba que corresponde, cambia la provisoria y deja anotado el intento. */
async function fijarElReintento(req: PayloadRequest, altaId: number, deps: DependenciasDeLosCorreos, quien: Persona | undefined): Promise<PasoUnoDelReintento> {
  const alta = await leerElAlta(req.payload, altaId, req);
  const ahora = deps.reloj.ahora();
  const personaId = idDeRelacion(alta.accesos?.persona);
  const clientaId = idDeRelacion(alta.clienta);
  if (alta.estado !== "pagada" || personaId === undefined || clientaId === undefined) return { tipo: "nada" };
  // Una persona del panel puede reenviar siempre (también un envío que salió); el sistema, solo lo que `necesitaReintento` dice.
  if (quien === undefined && !necesitaReintento(alta, ahora)) return { tipo: "nada" };

  const persona = await req.payload.db.findOne<{ id: number; debeCambiarClave?: boolean | null }>({
    collection: "usuarios",
    where: { id: { equals: personaId } },
    select: { debeCambiarClave: true },
    req,
  });
  if (persona === null || persona === undefined) return { tipo: "nada" };
  // Quien ya eligió su contraseña no se toca: sigue el «¿Olvidaste tu contraseña?» de siempre.
  if (persona.debeCambiarClave !== true) return { tipo: "yaEligio" };

  // El registro de accesos anota quién la cambió: la petición lleva a esa persona (la escritura la hace el sistema, en la misma transacción).
  const delReintento = isolateObjectProperty(req, "user");
  if (quien !== undefined) delReintento.user = { id: quien.id, collection: "usuarios" } as never;
  const { horasDeLaClaveDeLosAccesos } = await parametrosDeAltas(req);
  const provisoria = await aplicarClaveProvisoria(delReintento, personaId, { horas: horasDeLaClaveDeLosAccesos, ahora });

  const intento = (alta.accesos?.intentos ?? 0) + 1;
  const historial = [
    ...(alta.historial ?? []),
    anotarEnElHistorial(alta, "Se reenviaron los accesos.", quien === undefined ? QUIEN_EL_SISTEMA : QUIEN_UNA_PERSONA_DEL_PANEL, ahora),
  ];
  await req.payload.update({
    collection: "altas",
    id: altaId,
    data: { accesos: { ...(alta.accesos ?? {}), envio: "pendiente", entregadosEn: ahora.toISOString(), intentos: intento }, historial },
    depth: 0,
    overrideAccess: true,
    req,
  });
  const valores = await valoresDeLosAccesos(req, alta, clientaId, provisoria.clave, provisoria.vence);
  return { tipo: "reenviar", correo: { altaId, referencia: alta.referencia, intento, correo: correoDelAlta(alta), valores } };
}

/**
 * Reenvía los accesos con otra provisoria (D44): la anterior deja de valer y el correo sale de nuevo, con su propio intento. Lo llama
 * `altas:avanzar` (como sistema, solo lo que `necesitaReintento` dice) y «Reenviar accesos» del panel (con la persona que lo pidió, que
 * queda en el registro de accesos y no tiene tope de intentos). Si la persona ya eligió su contraseña no cambia nada: `yaEligioSuClave`.
 * `fallido` es que el correo no salió, o que no había nada que reenviar. Quién puede pedirlo lo decide quien llama.
 */
export async function reintentarAccesos(
  payload: Payload,
  altaId: number,
  deps: DependenciasDeLosCorreos,
  quien?: Persona,
): Promise<ResultadoDeReintentarAccesos> {
  const { referencia } = await leerElAlta(payload, altaId);
  const paso = await conCandado(payload, referencia, (req) => fijarElReintento(req, altaId, deps, quien));
  if (paso.tipo === "yaEligio") return "yaEligioSuClave";
  if (paso.tipo === "nada") return "fallido";
  const salio = await mandarLosAccesos(payload, deps, paso.correo);
  await guardarComoSalio(payload, referencia, altaId, paso.correo.intento, salio === "enviado" ? "enviado" : "fallido");
  return salio === "enviado" ? "reenviados" : "fallido";
}

/**
 * El oyente de los sucesos del 5 (sección 19, D53, D64). Busca el alta **por el cliente del suceso**, no por `alta.suscripcion` (que
 * `pagar` guarda al final y puede no haber llegado): un cliente sin alta (uno que Axs dio de alta de otra forma) no hace nada, ni una
 * segunda activación. Es idempotente: el 5 entrega al menos una vez, y `entregarAccesos` no entrega dos. Recibe la petición de sistema
 * de `entregarSucesos`, sin transacción: la entrega abre la suya.
 */
export function crearOyenteDelAlta(dependencias: (payload: Payload) => DependenciasDeLosCorreos = dependenciasDeLosCorreos): Oyente {
  return async (suceso, req) => {
    if (suceso.tipo !== "suscripcionActivada" || !suceso.primeraVez) return;
    const { docs } = await req.payload.find({
      collection: "altas",
      where: { and: [{ clienta: { equals: suceso.clientaId } }, { plan: { equals: "generico" } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    });
    const alta = docs[0];
    if (alta === undefined) return;
    await entregarAccesos(req.payload, alta.id, dependencias(req.payload));
  };
}

/** El oyente del proceso, en `globalThis` como los oyentes del 5 (cada ruta de Next trae su copia de los módulos). */
const CLAVE_DEL_OYENTE = Symbol.for("axs.altas.oyenteDeAccesos");

/** El oyente de este proceso, con las dependencias del servidor: uno solo para todas las copias de este módulo. Es el que se registra. */
export function oyenteDelProceso(): Oyente {
  const global = globalThis as { [CLAVE_DEL_OYENTE]?: Oyente };
  return (global[CLAVE_DEL_OYENTE] ??= crearOyenteDelAlta());
}

/** El oyente del alta tal como lo llama quien lo necesita a mano: el del proceso. */
export const oyenteDelAlta: Oyente = (suceso, req) => oyenteDelProceso()(suceso, req);

/** Registra el oyente del alta, una sola vez por proceso. Lo llama `payload.config.ts`, al lado de `registrarLosCorreosDeCobros`. */
export function registrarElOyenteDelAlta(): void {
  alSuceder(oyenteDelProceso());
}
