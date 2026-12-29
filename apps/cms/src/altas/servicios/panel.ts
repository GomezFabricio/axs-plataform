import { createLocalReq, isolateObjectProperty } from "payload";
import type { Payload, PayloadRequest, Where } from "payload";
import { z } from "zod";
import { CorreoDeLaPersonaSchema, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA, PedidoDeAltaSchema } from "@axs/cms-client";
import type { Alta } from "../../payload-types";
import { anotarCambio } from "../../collections/registroDeCambios";
import { puedeRestablecer } from "../../claves/endpoints";
import { dependenciasDeCobros } from "../../cobros/proveedor";
import type { DependenciasDeCobros } from "../../cobros/puertos";
import { origenDelSitioDeAxs, textoDeFecha } from "../../cobros/servicios/avisar";
import { conCandado } from "../../cobros/servicios/candado";
import { MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA } from "../../cobros/servicios/iniciarSuscripcion";
import { parametrosDeAltas } from "../../globals/Parametros";
import { exigir } from "../../permisos/acceso";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion, personaDe } from "../../permisos/persona";
import type { Persona } from "../../permisos/tipos";
import { anotarEnElHistorial, cambiarEstado, quienDelPanel } from "../dominio/transiciones";
import {
  MENSAJE_DEL_CORREO_QUE_NO_SALIO,
  MENSAJE_DEL_PEDIDO_NO_VALIDO,
  MENSAJE_DEL_SITIO_DE_AXS_SIN_CONFIGURAR,
  MENSAJE_DE_LOS_ACCESOS_QUE_NO_SALIERON,
  MENSAJE_DE_UNA_CLAVE_QUE_NO_ES_DEL_ALTA,
  MENSAJE_DE_UNA_CONSULTA_QUE_NO_ESPERA,
  MENSAJE_DE_UNA_CUENTA_QUE_NO_SE_PUEDE_TOCAR,
  MENSAJE_DE_UNA_PERSONA_QUE_YA_ELIGIO_SU_CLAVE,
  MENSAJE_DE_UNA_VISTA_PREVIA_QUE_NO_VENCE,
  MENSAJE_DE_UNA_VISTA_PREVIA_QUE_SE_ESTA_VENCIENDO,
  MENSAJE_DE_UNA_VISTA_PREVIA_VENCIDA,
  MENSAJE_DE_UN_ALTA_CON_UN_PAGO_EN_CURSO,
  MENSAJE_DE_UN_ALTA_QUE_NO_ADMITE_LA_ACCION,
  MENSAJE_DE_UN_ALTA_SIN_CORREO,
  MENSAJE_DE_UN_ALTA_SIN_CUENTA,
  MENSAJE_DE_UN_CLIENTE_CON_DATOS_DE_AXS,
  MENSAJE_DE_UN_CORREO_CON_CUENTA,
  TEXTO_DE_UN_ENLACE_QUE_NO_VENCE,
  VALOR_DE_UNA_MARCA_SIN_DATO,
} from "../textos";
import { crearAlta, huellaDeLaClave, nuevaClave } from "./crearAlta";
import { mandarCorreoDelAlta } from "./correos";
import { entregarAccesos, reintentarAccesos } from "./entregarAccesos";
import { vencerAlta } from "./vencer";

/**
 * Las acciones del panel de Axs sobre las altas (diseño del alta con vista previa, secciones 12 y 16; D44, D53, D64, D72, D73, D80): la
 * alta hecha por Axs y, sobre una ficha, «Enlace nuevo», «Extender», «Descartar», «Cambiar el correo», «Reenviar accesos», «Mandar el enlace
 * por correo» y «Marcar como contactada». Cada una pide `altas.administrar` (`exigir`) antes de leer nada, y las que tocan una cuenta o borran
 * un cliente piden además lo de siempre (D53: `personas.editar` con `puedeRestablecer`, `clientas.borrar`). Las llama la ruta del panel con
 * la persona de la sesión; ninguna mira un monto, un cliente ni un sitio que venga del pedido.
 *
 * **Lo que decide se decide dentro del candado del alta y leyendo de nuevo** (`conElAltaDelPanel`, el mismo `conCandado(payload,
 * alta.referencia, ...)` de las rutas de la clave y de `vencerAlta`): una limpieza que escribió `venciendoDesde` entre la ficha y el clic
 * gana, y ninguna acción se le cruza (D64). Nunca se anidan dos candados (cada uno ocupa una conexión del pool) y nada que abra su
 * transacción, llame a Mercado Pago o mande un correo corre adentro: el correo de «Mandar el enlace» sale entre dos candados, y
 * `vencerAlta` y `reintentarAccesos`, que arman los suyos, se llaman desde afuera.
 *
 * **Quién queda anotado.** El historial del alta dice `persona del panel (<número>)` (`quienDelPanel`: el número, sin nombre ni correo). El
 * cambio del correo de una persona se anota en el registro de cambios de acceso (`correoDePersona`, D73) con **esa persona del panel** como
 * autora, no con el sistema que escribe la transacción.
 */

const MS_DE_UN_DIA = 86_400_000;
const DIAS_DEL_EMBUDO = 30;
const LARGO_MAXIMO_DEL_WHATSAPP = 30;
/** Sin saltos de línea ni caracteres de control: el WhatsApp va a la ficha de un cliente. */
const SIN_CARACTERES_DE_CONTROL = /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}]*$/u;

const PORQUE_ENLACE_NUEVO = "Se armó un enlace nuevo.";
const PORQUE_ENLACE_PARA_EL_CORREO = "Se armó un enlace nuevo para mandarlo por correo.";
const PORQUE_SE_MANDO_EL_ENLACE = "Se mandó el enlace por correo.";
const PORQUE_SE_EXTENDIO = "Se extendió la vista previa.";
const PORQUE_CAMBIO_EL_CORREO = "Se cambió el correo del alta.";
const PORQUE_CAMBIO_EL_CORREO_DE_LA_PERSONA = "Se cambió el correo del alta y el de su cuenta.";
const PORQUE_SE_DESCARTO_LA_CONSULTA = "Se descartó la consulta.";
const PORQUE_SE_CONTACTO = "Se marcó la consulta como contactada.";

type Dependencias = Pick<DependenciasDeCobros, "reloj"> & Partial<Pick<DependenciasDeCobros, "proveedor" | "correo">>;

/** Qué hace una acción del panel y qué devuelve: lo que vuelve va a la respuesta de la ruta, junto a `ok`. */
export interface EnlaceDelAlta {
  /** La dirección que abre la vista previa. Se muestra una vez: la clave no se guarda, solo su huella. */
  enlace: string;
}

/** Lo que pide «Nueva alta»: lo del formulario del alta más el correo y el WhatsApp, que Axs puede tener. */
export interface DatosDeNuevaAlta {
  rubro: string;
  nombre: string;
  marca: string;
  colores: readonly string[];
  prefiereOscuro: boolean;
  correo?: string | undefined;
  whatsapp?: string | undefined;
}

const DatosDeNuevaAltaSchema = z.object({
  rubro: PedidoDeAltaSchema.shape.rubro,
  nombre: PedidoDeAltaSchema.shape.nombre,
  marca: PedidoDeAltaSchema.shape.marca,
  colores: PedidoDeAltaSchema.shape.colores,
  prefiereOscuro: PedidoDeAltaSchema.shape.prefiereOscuro,
  correo: CorreoDeLaPersonaSchema.optional(),
  whatsapp: z.string().trim().max(LARGO_MAXIMO_DEL_WHATSAPP).regex(SIN_CARACTERES_DE_CONTROL).optional(),
});

/** El mensaje del primer campo que no valida si es uno de los del formulario; cualquier otro detalle se queda adentro. */
function mensajeDeLoQueNoValida(error: { issues: readonly { message: string }[] }): string {
  const propios: readonly string[] = Object.values(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA);
  return error.issues.map((problema) => problema.message).find((mensaje) => propios.includes(mensaje)) ?? MENSAJE_DEL_PEDIDO_NO_VALIDO;
}

function enlaceDelAlta(origen: string, clave: string): string {
  return `${origen}/alta/abrir/${clave}`;
}

/** El origen del sitio de Axs, o el rechazo de que sin él no hay enlace que armar (se mira antes de crear nada: la clave no se vuelve a ver). */
function origenParaElEnlace(): string {
  const origen = origenDelSitioDeAxs();
  if (origen === null) throw new ReglaIncumplida(MENSAJE_DEL_SITIO_DE_AXS_SIN_CONFIGURAR);
  return origen;
}

async function leerElAlta(payload: Payload, altaId: number, req?: PayloadRequest): Promise<Alta> {
  return payload.findByID({ collection: "altas", id: altaId, depth: 0, overrideAccess: true, ...(req === undefined ? {} : { req }) });
}

/**
 * Corre `fn` con el alta de ese id **dentro de su candado**, releída: lo que decide `fn` lo decide con lo que hay guardado ahora. Una
 * transacción propia, como el sistema; si `fn` lanza, no queda nada escrito. Un alta que no existe lanza `NotFound` (la ruta responde 404).
 */
async function conElAltaDelPanel<T>(payload: Payload, altaId: number, fn: (req: PayloadRequest, alta: Alta) => Promise<T>): Promise<T> {
  const { referencia } = await leerElAlta(payload, altaId);
  return conCandado(payload, referencia, async (req) => fn(req, await leerElAlta(payload, altaId, req)));
}

/**
 * Si `actor` puede tocar la cuenta de esa persona: lo que decide «Restablecer» del panel (`personas.editar`, no ella misma y poder
 * administrarla, regla 7). Lee la persona guardada con `req`, dentro de su transacción si la tiene.
 */
async function puedeRestablecerLaCuenta(req: PayloadRequest, actor: Persona, personaId: number): Promise<boolean> {
  const fila = await req.payload.db.findOne<Record<string, unknown> & { id: number }>({ collection: "usuarios", where: { id: { equals: personaId } }, req });
  const objetivo = fila === null || fila === undefined ? null : await personaDe(req, fila);
  return objetivo !== null && puedeRestablecer(actor, objetivo);
}

/** El id de la persona con ese correo, o `null`. Lee la base sin hooks y dentro de la transacción de `req`. */
async function personaConElCorreo(req: PayloadRequest, correo: string): Promise<number | null> {
  const fila = await req.payload.db.findOne<{ id: number }>({ collection: "usuarios", where: { email: { equals: correo } }, select: { email: true }, req });
  return fila?.id ?? null;
}

/** La limpieza está venciendo esta alta: mientras tanto, para el panel, ya es una vencida (D64). */
function comprobarQueNoSeEstaVenciendo(alta: Alta): void {
  if (alta.venciendoDesde !== null && alta.venciendoDesde !== undefined) throw new ReglaIncumplida(MENSAJE_DE_UNA_VISTA_PREVIA_QUE_SE_ESTA_VENCIENDO);
}

/** Una vista previa abierta: del plan genérico, sin pagar ni vencer, y que la limpieza no está venciendo. */
function comprobarQueEsUnaVistaPrevia(alta: Alta): void {
  comprobarQueNoSeEstaVenciendo(alta);
  if (alta.plan !== "generico" || (alta.estado !== "vistaPrevia" && alta.estado !== "pagando")) throw new ReglaIncumplida(MENSAJE_DE_UN_ALTA_QUE_NO_ADMITE_LA_ACCION);
}

/** Un enlace nuevo de una vista previa cuyo plazo ya pasó no abriría nada: primero se extiende. */
function comprobarQueNoPasoSuPlazo(alta: Alta, ahora: Date): void {
  if (alta.venceEl !== null && alta.venceEl !== undefined && new Date(alta.venceEl).getTime() <= ahora.getTime()) {
    throw new ReglaIncumplida(MENSAJE_DE_UNA_VISTA_PREVIA_VENCIDA);
  }
}

/** Escribe el alta con una entrada más en el historial: el historial solo crece. */
async function escribirConHistorial(req: PayloadRequest, alta: Alta, datos: Record<string, unknown>, porque: string, actor: Persona, ahora: Date): Promise<void> {
  await req.payload.update({
    collection: "altas",
    id: alta.id,
    data: { ...datos, historial: [...(alta.historial ?? []), anotarEnElHistorial(alta, porque, quienDelPanel(actor), ahora)] } as never,
    depth: 0,
    overrideAccess: true,
    req,
  });
}

/* ---------------------------------------------------------------------------------------- nueva alta */

/**
 * «Nueva alta» (sección 12): el mismo cliente, el mismo sitio y la misma plantilla que el alta sola, sin las barreras anti-bots ni
 * vencimiento (`crearAlta` con el origen `axs`). Devuelve el enlace que abre la vista previa, **una sola vez**: la clave no se guarda. Sin
 * `URL_DEL_SITIO_DE_AXS` no se crea nada, porque el enlace no se podría armar y nadie volvería a ver la clave.
 */
export async function nuevaAltaDeAxs(
  req: PayloadRequest,
  datos: unknown,
  deps: Dependencias = dependenciasDeCobros(req.payload),
): Promise<EnlaceDelAlta & { altaId: number; referencia: string }> {
  await exigir(req, "altas.administrar");
  const origen = origenParaElEnlace();
  const valido = DatosDeNuevaAltaSchema.safeParse(datos);
  if (!valido.success) throw new ReglaIncumplida(mensajeDeLoQueNoValida(valido.error));
  const pedido = valido.data;
  const creada = await crearAlta(
    req,
    {
      rubro: pedido.rubro,
      nombre: pedido.nombre,
      marca: pedido.marca,
      colores: [...new Set(pedido.colores)],
      prefiereOscuro: pedido.prefiereOscuro,
      ...(pedido.correo === undefined ? {} : { correo: pedido.correo }),
      ...(pedido.whatsapp === undefined || pedido.whatsapp === "" ? {} : { whatsapp: pedido.whatsapp }),
    },
    { origen: "axs" },
    { reloj: deps.reloj },
  );
  return { altaId: creada.altaId, referencia: creada.referencia, enlace: enlaceDelAlta(origen, creada.clave) };
}

/* -------------------------------------------------------------------------------- la vista previa */

/** «Enlace nuevo»: otra clave, y la anterior deja de valer. El enlace se muestra una vez. */
export async function enlaceNuevo(req: PayloadRequest, altaId: number, _datos?: undefined, deps: Dependencias = dependenciasDeCobros(req.payload)): Promise<EnlaceDelAlta> {
  const actor = await exigir(req, "altas.administrar");
  const origen = origenParaElEnlace();
  const ahora = deps.reloj.ahora();
  return conElAltaDelPanel(req.payload, altaId, async (r, alta) => {
    comprobarQueEsUnaVistaPrevia(alta);
    comprobarQueNoPasoSuPlazo(alta, ahora);
    const { clave, huella } = nuevaClave(r.payload.secret);
    await escribirConHistorial(r, alta, { huellaDeLaClave: huella }, PORQUE_ENLACE_NUEVO, actor, ahora);
    return { enlace: enlaceDelAlta(origen, clave) };
  });
}

/**
 * «Extender»: suma `diasDeLaVistaPrevia` al plazo. Si ya pasó (la limpieza todavía no la miró), los días se cuentan desde ahora: así la
 * vista previa vuelve a abrirse. Una de Axs no vence sola y no tiene qué extender.
 */
export async function extender(req: PayloadRequest, altaId: number, _datos?: undefined, deps: Dependencias = dependenciasDeCobros(req.payload)): Promise<{ venceEl: string }> {
  const actor = await exigir(req, "altas.administrar");
  const ahora = deps.reloj.ahora();
  return conElAltaDelPanel(req.payload, altaId, async (r, alta) => {
    comprobarQueEsUnaVistaPrevia(alta);
    if (alta.venceEl === null || alta.venceEl === undefined) throw new ReglaIncumplida(MENSAJE_DE_UNA_VISTA_PREVIA_QUE_NO_VENCE);
    const { diasDeLaVistaPrevia } = await parametrosDeAltas(r);
    const desde = Math.max(new Date(alta.venceEl).getTime(), ahora.getTime());
    const venceEl = new Date(desde + diasDeLaVistaPrevia * MS_DE_UN_DIA).toISOString();
    await escribirConHistorial(r, alta, { venceEl }, PORQUE_SE_EXTENDIO, actor, ahora);
    return { venceEl };
  });
}

/**
 * «Mandar el enlace por correo» (correo `enlaceDeAlta`, al correo del alta). Con la `clave` que se acaba de ver en «Nueva alta» manda ese
 * mismo enlace (se comprueba contra la huella: no se manda cualquier cosa); sin ella arma uno nuevo, que reemplaza al anterior. El correo
 * sale entre dos candados (nunca dentro de una transacción) y deja su entrada en el historial solo si salió.
 */
export async function mandarEnlace(
  req: PayloadRequest,
  altaId: number,
  datos?: { clave?: string | undefined },
  deps: DependenciasDeCobros = dependenciasDeCobros(req.payload),
): Promise<void> {
  const actor = await exigir(req, "altas.administrar");
  const origen = origenParaElEnlace();
  const ahora = deps.reloj.ahora();
  const clavePedida = datos?.clave;

  // Paso 1, con el candado: lo que corresponde mandar y, si no se trae una clave, la nueva.
  const paso = await conElAltaDelPanel(req.payload, altaId, async (r, alta) => {
    comprobarQueEsUnaVistaPrevia(alta);
    comprobarQueNoPasoSuPlazo(alta, ahora);
    const correo = alta.correo?.trim().toLowerCase() ?? "";
    if (correo === "") throw new ReglaIncumplida(MENSAJE_DE_UN_ALTA_SIN_CORREO);
    let clave: string;
    let huella: string;
    if (clavePedida !== undefined) {
      huella = huellaDeLaClave(clavePedida, r.payload.secret);
      if (huella !== alta.huellaDeLaClave) throw new ReglaIncumplida(MENSAJE_DE_UNA_CLAVE_QUE_NO_ES_DEL_ALTA);
      clave = clavePedida;
    } else {
      ({ clave, huella } = nuevaClave(r.payload.secret));
      await escribirConHistorial(r, alta, { huellaDeLaClave: huella }, PORQUE_ENLACE_PARA_EL_CORREO, actor, ahora);
    }
    const sinDato = (texto: string | null | undefined): string => (texto?.trim() ? texto.trim() : VALOR_DE_UNA_MARCA_SIN_DATO);
    return {
      correo,
      huella,
      valores: {
        nombre: sinDato(alta.nombre),
        marca: sinDato(alta.marca),
        enlace: enlaceDelAlta(origen, clave),
        vence: alta.venceEl === null || alta.venceEl === undefined ? TEXTO_DE_UN_ENLACE_QUE_NO_VENCE : textoDeFecha(new Date(alta.venceEl)),
      },
    };
  });

  // Paso 2, sin ningún candado ni transacción: el correo. Una vez por enlace: dos clics seguidos con la misma clave mandan uno.
  const sinTransaccion = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, req.payload);
  const resultado = await mandarCorreoDelAlta(
    sinTransaccion,
    "enlaceDeAlta",
    { objeto: `alta:${altaId}`, momento: `enlace:${paso.huella.slice(0, 16)}`, para: [paso.correo], valores: paso.valores },
    { correo: deps.correo, reloj: deps.reloj },
  );
  if (resultado === "falloElEnvio") throw new ReglaIncumplida(MENSAJE_DEL_CORREO_QUE_NO_SALIO);
  if (resultado === "yaEnviado") return;

  // Paso 3, con el candado: anota que salió.
  await conElAltaDelPanel(req.payload, altaId, async (r, alta) => escribirConHistorial(r, alta, {}, PORQUE_SE_MANDO_EL_ENLACE, actor, ahora));
}

/* -------------------------------------------------------------------------------------- descartar */

/** Lo que cada motivo de que la limpieza no la descarte le dice a Axs. */
function mensajeDeNoDescartar(motivo: "pagoEnCurso" | "transferenciaInformada" | "tocadaPorAxs"): string {
  switch (motivo) {
    case "pagoEnCurso":
      return MENSAJE_DE_UN_ALTA_CON_UN_PAGO_EN_CURSO;
    case "transferenciaInformada":
      return MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA;
    case "tocadaPorAxs":
      return MENSAJE_DE_UN_CLIENTE_CON_DATOS_DE_AXS;
  }
}

/** Una consulta (del plan a medida, o la que dejó el genérico con el alta cerrada): no tiene cliente ni sitio que borrar. */
function esUnaConsulta(alta: Pick<Alta, "plan" | "estado">): boolean {
  return alta.plan === "aMedida" || alta.estado === "consulta" || alta.estado === "contactada";
}

/**
 * «Descartar»: lo mismo que vencer (`vencerAlta`, sección 13), sin mirar el plazo ni el origen y sin esperar a la limpieza. **Borra al
 * cliente con lo que tenga adentro**, así que con una suscripción o una persona del cliente pide además `clientas.borrar` (D53): lo juzga
 * `vencerAlta` bajo los candados, leyendo de nuevo, y lanza `PermisoDenegado` antes de escribir nada. Una pagada, con un pago en curso o con
 * una transferencia informada no se descarta (ahí responde por qué); una consulta pasa a `descartada` sin más.
 */
export async function descartar(
  req: PayloadRequest,
  altaId: number,
  _datos?: undefined,
  deps: DependenciasDeCobros = dependenciasDeCobros(req.payload),
): Promise<{ resultado: "vencida" | "descartada" }> {
  const actor = await exigir(req, "altas.administrar");
  const ahora = deps.reloj.ahora();
  const alta = await leerElAlta(req.payload, altaId);
  if (esUnaConsulta(alta)) {
    await conElAltaDelPanel(req.payload, altaId, async (r, guardada) => {
      if (guardada.estado === "descartada") return;
      const cambio = cambiarEstado(guardada, "descartada", PORQUE_SE_DESCARTO_LA_CONSULTA, quienDelPanel(actor), ahora);
      await r.payload.update({
        collection: "altas",
        id: altaId,
        data: { estado: cambio.estado, historial: [...(guardada.historial ?? []), cambio.entradaDelHistorial] },
        depth: 0,
        overrideAccess: true,
        req: r,
      });
    });
    return { resultado: "descartada" };
  }

  const resultado = await vencerAlta(req.payload, altaId, deps, ahora, { descartadaPor: actor });
  if (resultado === "vencida" || resultado === "descartada") return { resultado };
  // `vigente` no puede darse al descartar: no mira el plazo ni el origen.
  if (resultado === "vigente") throw new Error("Descartar un alta no puede dar «vigente».");
  throw new ReglaIncumplida(mensajeDeNoDescartar(resultado.salteada));
}

/* ------------------------------------------------------------------------------------------- cuentas */

const CorreoNuevoSchema = z.object({ correo: CorreoDeLaPersonaSchema });

/**
 * «Cambiar el correo». Antes de entregar los accesos cambia solo el del alta (la entrega crea la persona con él). Después de entregar
 * cambia también el de la persona, y entonces es tomar una cuenta: pide `personas.editar` y `puedeRestablecer`, las mismas guardas que
 * «Restablecer» del panel (D53), y lo anota en el registro de cambios de acceso con quien lo hizo (`correoDePersona`, D73). No se le da a una
 * persona el correo de otra cuenta.
 *
 * Un alta pagada cuyo correo ya tenía una cuenta (`correoEnUso`, sección 10) todavía no tiene persona: con el correo nuevo, que tampoco
 * puede ser de una cuenta, se entregan los accesos en el momento (`entregarAccesos`, ya fuera del candado: crea la persona y manda el correo).
 */
export async function cambiarCorreo(req: PayloadRequest, altaId: number, datos: unknown, deps: DependenciasDeCobros = dependenciasDeCobros(req.payload)): Promise<void> {
  const actor = await exigir(req, "altas.administrar");
  const valido = CorreoNuevoSchema.safeParse(datos);
  if (!valido.success) throw new ReglaIncumplida(mensajeDeLoQueNoValida(valido.error));
  const correo = valido.data.correo.toLowerCase();
  const ahora = deps.reloj.ahora();

  const hayQueEntregar = await conElAltaDelPanel(req.payload, altaId, async (r, alta): Promise<boolean> => {
    comprobarQueNoSeEstaVenciendo(alta);
    if (alta.plan !== "generico" || (alta.estado !== "vistaPrevia" && alta.estado !== "pagando" && alta.estado !== "pagada")) {
      throw new ReglaIncumplida(MENSAJE_DE_UN_ALTA_QUE_NO_ADMITE_LA_ACCION);
    }
    const entregada = alta.accesos?.entregadosEn !== null && alta.accesos?.entregadosEn !== undefined;
    const personaId = entregada ? idDeRelacion(alta.accesos?.persona) : undefined;
    const sinCuentaPorElCorreo = alta.estado === "pagada" && !entregada && alta.accesos?.envio === "correoEnUso";
    if (personaId === undefined) {
      // Los accesos que no se entregaron por un correo en uso se entregan con el nuevo: ese no puede ser de una cuenta.
      if (sinCuentaPorElCorreo && (await personaConElCorreo(r, correo)) !== null) throw new ReglaIncumplida(MENSAJE_DE_UN_CORREO_CON_CUENTA);
      await escribirConHistorial(r, alta, { correo }, PORQUE_CAMBIO_EL_CORREO, actor, ahora);
      return sinCuentaPorElCorreo;
    }

    if (!(await puedeRestablecerLaCuenta(r, actor, personaId))) throw new PermisoDenegado(MENSAJE_DE_UNA_CUENTA_QUE_NO_SE_PUEDE_TOCAR);
    const delCorreo = await personaConElCorreo(r, correo);
    if (delCorreo !== null && delCorreo !== personaId) throw new ReglaIncumplida(MENSAJE_DE_UN_CORREO_CON_CUENTA);
    const antes = await r.payload.db.findOne<{ id: number; email: string }>({ collection: "usuarios", where: { id: { equals: personaId } }, select: { email: true }, req: r });
    await r.payload.update({ collection: "usuarios", id: personaId, data: { email: correo }, depth: 0, overrideAccess: true, req: r });
    // El registro anota a quien lo hizo: la escritura es del sistema (la transacción), la autoría es de la persona del panel.
    const delActor = isolateObjectProperty(r, "user");
    delActor.user = { id: actor.id, collection: "usuarios" } as never;
    await anotarCambio(delActor, { accion: "correoDePersona", persona: personaId, antes: { correo: antes?.email ?? null }, despues: { correo } });
    await escribirConHistorial(r, alta, { correo }, PORQUE_CAMBIO_EL_CORREO_DE_LA_PERSONA, actor, ahora);
    return false;
  });

  if (!hayQueEntregar) return;
  await entregarAccesos(req.payload, altaId, deps).catch((error: unknown) => {
    // El correo ya cambió: si la entrega no pudo, el alta queda a la vista de Axs (`fallido` o sin entregar) y «Reenviar accesos» sigue ahí.
    req.payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, "No se pudieron entregar los accesos después de cambiar el correo de un alta.");
  });
}

/**
 * «Reenviar accesos»: otra provisoria y el correo `accesos` de nuevo (la anterior deja de valer). Solo mientras la persona del alta
 * todavía tiene `debeCambiarClave`, y pide `personas.editar` con `puedeRestablecer` (D53); lo que hace es de `reintentarAccesos`, con quien lo
 * pidió, así no cuenta contra el tope de los reintentos del sistema (D79) y el registro de accesos lo anota con su nombre.
 */
export async function reenviarAccesos(req: PayloadRequest, altaId: number, _datos?: undefined, deps: DependenciasDeCobros = dependenciasDeCobros(req.payload)): Promise<void> {
  const actor = await exigir(req, "altas.administrar");
  const alta = await leerElAlta(req.payload, altaId);
  const personaId = idDeRelacion(alta.accesos?.persona);
  if (alta.plan !== "generico" || alta.estado !== "pagada" || personaId === undefined) throw new ReglaIncumplida(MENSAJE_DE_UN_ALTA_SIN_CUENTA);
  if (!(await puedeRestablecerLaCuenta(req, actor, personaId))) throw new PermisoDenegado(MENSAJE_DE_UNA_CUENTA_QUE_NO_SE_PUEDE_TOCAR);

  const resultado = await reintentarAccesos(req.payload, altaId, deps, actor);
  if (resultado === "yaEligioSuClave") throw new PermisoDenegado(MENSAJE_DE_UNA_PERSONA_QUE_YA_ELIGIO_SU_CLAVE);
  if (resultado === "fallido") throw new ReglaIncumplida(MENSAJE_DE_LOS_ACCESOS_QUE_NO_SALIERON);
}

/* ----------------------------------------------------------------------------------------- consultas */

/** «Marcar como contactada»: la consulta que Axs ya contestó. */
export async function marcarConsulta(req: PayloadRequest, altaId: number, _datos?: undefined, deps: Dependencias = dependenciasDeCobros(req.payload)): Promise<void> {
  const actor = await exigir(req, "altas.administrar");
  const ahora = deps.reloj.ahora();
  await conElAltaDelPanel(req.payload, altaId, async (r, alta) => {
    if (alta.estado !== "consulta") throw new ReglaIncumplida(MENSAJE_DE_UNA_CONSULTA_QUE_NO_ESPERA);
    const cambio = cambiarEstado(alta, "contactada", PORQUE_SE_CONTACTO, quienDelPanel(actor), ahora);
    await r.payload.update({
      collection: "altas",
      id: altaId,
      data: { estado: cambio.estado, historial: [...(alta.historial ?? []), cambio.entradaDelHistorial] },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  });
}

/* ------------------------------------------------------------------------------------------ el embudo */

export interface Embudo {
  /** Las vistas previas que se armaron en los últimos 30 días (las de la persona y las de Axs; no las consultas). */
  creadas: number;
  /** De esas, las que hoy están pagadas. */
  pagadas: number;
  /** De esas, las que hoy están vencidas. */
  vencidas: number;
}

/**
 * El embudo de los últimos 30 días (sección 12): se mide en la base, sin rastreadores. Cuenta las vistas previas **que se armaron** en el
 * período y en qué terminaron hoy; una consulta no es una vista previa (no tiene rubro). Se lee con el acceso de quien mira (`altas.ver`).
 */
export async function embudo(req: PayloadRequest, ahora: Date): Promise<Embudo> {
  const desde = new Date(ahora.getTime() - DIAS_DEL_EMBUDO * MS_DE_UN_DIA).toISOString();
  const delPeriodo: Where[] = [
    { createdAt: { greater_than_equal: desde } },
    { createdAt: { less_than_equal: ahora.toISOString() } },
    { plan: { equals: "generico" } },
    { rubro: { exists: true } },
  ];
  const contar = async (adicional: Where[]): Promise<number> =>
    (await req.payload.count({ collection: "altas", where: { and: [...delPeriodo, ...adicional] }, overrideAccess: false, req })).totalDocs;
  const [creadas, pagadas, vencidas] = await Promise.all([contar([]), contar([{ estado: { equals: "pagada" } }]), contar([{ estado: { equals: "vencida" } }])]);
  return { creadas, pagadas, vencidas };
}
