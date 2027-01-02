import { z } from "zod";
import { ErrorCms, baseUrlDe, segundosQuePideEsperar, type OpcionesCliente } from "../cliente";
import { CLAVES_DE_MOLDE_GENERICO } from "../catalogo/claves";
import { CLAVES_DE_PLAN, PERIODICIDADES } from "../cobros/claves";
import { ContenidoDeSitioSchema } from "../contrato";
import { diaDeHoyEnArgentina, sinPromocionesVencidas } from "../promocionesVencidas";
import type { ContenidoDeSitio } from "../tipos";
import {
  CABECERA_DE_LA_CLAVE_DEL_ALTA,
  CABECERA_DE_LA_SOLUCION_DEL_ALTA,
  CABECERA_DEL_DESAFIO_DEL_ALTA,
  CABECERA_DEL_TOKEN_DEL_ALTA,
  CLAVES_DE_PALETA_DEL_ALTA,
  ESTADOS_DE_LA_VUELTA_DEL_ALTA,
  FORMA_DE_LA_CLAVE_DEL_ALTA,
  FORMA_DE_LA_REFERENCIA_DEL_ALTA,
  LARGO_MAXIMO_DE_LO_QUE_SE_INFORMA,
  MEDIOS_DE_PAGO_DEL_ALTA,
  OPCIONES_DE_COLOR,
  type ClaveDeColor,
} from "./claves";

/**
 * El contrato del alta con vista previa. Las claves y las funciones puras viven en `claves.ts`, sin Zod, y salen también por la
 * entrada liviana (`@axs/cms-client/claves`); los esquemas y las funciones que llaman al CMS están acá (D70). El resumen, la paleta y la vista
 * previa son de la tarea 8; el pago, la transferencia y el estado de la vuelta, de la 10.
 *
 * Todo lo que llama el navegador va con `credentials: "omit"` y `cache: "no-store"` (salvo las opciones, que el CMS deja guardar un
 * minuto): el alta no usa cookies del CMS y el CORS del CMS nunca permite credenciales (D59). Ningún pedido lleva un monto, un cliente,
 * un sitio, un molde ni una persona: el CMS rechaza lo que no es suyo (`.strict()`).
 */
export * from "./claves";

/** Cuántos colores se pueden elegir (diseño, sección 5). */
export const MAXIMO_DE_COLORES_DEL_ALTA = 3;

/**
 * Lo que dice el CMS cuando un campo del formulario o del pago no vale. Son textos para la persona: el CMS los devuelve tal cual en un
 * 400, y la pantalla los muestra. El CMS solo deja pasar estos: cualquier otro detalle de un pedido que no valida se queda adentro.
 */
export const MENSAJES_DE_LOS_CAMPOS_DEL_ALTA = {
  nombre: "Escribí tu nombre, de 2 a 30 letras.",
  marca: "El nombre de la marca va de 2 a 30 letras.",
  colores: "Elegí hasta tres colores.",
  correo: "Ese correo no parece válido. Revisalo.",
  /** Del pago: sin aceptar las condiciones no se paga. */
  condiciones: "Para pagar tenés que aceptar las condiciones.",
  /** De la transferencia: lo que se informa no puede ir vacío ni pasar de 300 caracteres. */
  transferencia: "Escribí de dónde y cuándo transferiste, en hasta 300 caracteres.",
} as const;

const CLAVES_DE_COLOR = OPCIONES_DE_COLOR.map((opcion) => opcion.clave) as [ClaveDeColor, ...ClaveDeColor[]];

const LARGO_MINIMO_DEL_NOMBRE = 2;
const LARGO_MAXIMO_DEL_NOMBRE = 30;
/** El largo máximo de un correo (RFC 5321). */
const LARGO_MAXIMO_DEL_CORREO = 254;
const FORMA_DE_UN_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Sin saltos de línea ni caracteres de control: el nombre va a un correo, a un sitio y a una cuenta. */
const SIN_CARACTERES_DE_CONTROL = /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}]*$/u;

/** Un texto de la persona, recortado, de 2 a 30 caracteres y sin caracteres de control. Todo lo demás da `mensaje`. */
function textoCorto(mensaje: string) {
  return z
    .string({ error: mensaje })
    .trim()
    .min(LARGO_MINIMO_DEL_NOMBRE, mensaje)
    .max(LARGO_MAXIMO_DEL_NOMBRE, mensaje)
    .regex(SIN_CARACTERES_DE_CONTROL, mensaje);
}

function correoDeLaPersona() {
  return z
    .string({ error: MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo })
    .trim()
    .max(LARGO_MAXIMO_DEL_CORREO, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo)
    .regex(FORMA_DE_UN_CORREO, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo);
}

/** Un correo como lo juzga todo el alta (el formulario, la consulta, el pago y el panel de Axs): recortado, de hasta 254 caracteres y con su forma. */
export const CorreoDeLaPersonaSchema = correoDeLaPersona();

export const OpcionesDelAltaSchema = z.object({
  /** Falso con el alta sola cerrada o al tope de vistas previas: el formulario pasa a la consulta (D27). */
  altaSolaAbierta: z.boolean(),
  /** Solo los rubros abiertos, con su etiqueta. */
  rubros: z.array(z.object({ clave: z.enum(CLAVES_DE_MOLDE_GENERICO), etiqueta: z.string() })),
  colores: z.array(z.object({ clave: z.enum(CLAVES_DE_COLOR), etiqueta: z.string(), muestra: z.string() })),
  transferenciaDisponible: z.boolean(),
  /** La versión y el texto de las condiciones: `/alta/condiciones` muestra el texto, y «Pagar» manda la versión que se leyó. */
  condiciones: z.object({ version: z.string(), texto: z.string() }),
});
export type OpcionesDelAlta = z.infer<typeof OpcionesDelAltaSchema>;

/** Un desafío anti-bots firmado y los bits en cero que tiene que tener el resumen de la solución (`resolverDesafio`). */
export const DesafioDelAltaSchema = z.object({ desafio: z.string().min(1), dificultad: z.number().int().positive() });
export type DesafioDelAlta = z.infer<typeof DesafioDelAltaSchema>;

/**
 * Lo que manda el formulario: las cuatro respuestas, la solución del desafío y la trampa (`sitioWeb`, un campo que la persona no ve:
 * con algo escrito, el CMS rechaza). Estricto: un campo que no es de esta lista rechaza el pedido entero.
 */
export const PedidoDeAltaSchema = z.strictObject({
  rubro: z.enum(CLAVES_DE_MOLDE_GENERICO),
  nombre: textoCorto(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre),
  marca: textoCorto(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.marca),
  colores: z.array(z.enum(CLAVES_DE_COLOR)).max(MAXIMO_DE_COLORES_DEL_ALTA, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.colores),
  prefiereOscuro: z.boolean(),
  desafio: z.string(),
  solucion: z.string(),
  sitioWeb: z.string().optional(),
});
export type PedidoDeAlta = z.infer<typeof PedidoDeAltaSchema>;

/** Lo que devuelve el CMS al crear: la clave del enlace (se muestra una vez y no se guarda) y la referencia pública. */
export const AltaCreadaSchema = z.object({
  clave: z.string().regex(FORMA_DE_LA_CLAVE_DEL_ALTA),
  referencia: z.string().regex(FORMA_DE_LA_REFERENCIA_DEL_ALTA),
});
export type AltaCreada = z.infer<typeof AltaCreadaSchema>;

const LARGO_MAXIMO_DEL_RUBRO_LIBRE = 60;
const LARGO_MAXIMO_DEL_WHATSAPP = 30;
const LARGO_MAXIMO_DEL_MENSAJE = 1000;

/** La consulta del plan a medida, o del genérico con el alta cerrada (`plan` lo anota). Misma trampa y mismo desafío que el alta. */
export const PedidoDeConsultaSchema = z.strictObject({
  plan: z.enum(CLAVES_DE_PLAN),
  nombre: textoCorto(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre),
  marca: textoCorto(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.marca).optional(),
  rubroLibre: z.string().trim().max(LARGO_MAXIMO_DEL_RUBRO_LIBRE).regex(SIN_CARACTERES_DE_CONTROL).optional(),
  correo: correoDeLaPersona(),
  whatsapp: z.string().trim().max(LARGO_MAXIMO_DEL_WHATSAPP).regex(SIN_CARACTERES_DE_CONTROL).optional(),
  mensaje: z.string().trim().max(LARGO_MAXIMO_DEL_MENSAJE).optional(),
  desafio: z.string(),
  solucion: z.string(),
  sitioWeb: z.string().optional(),
});
export type PedidoDeConsulta = z.infer<typeof PedidoDeConsultaSchema>;

export const ConsultaGuardadaSchema = z.object({ ok: z.literal(true) });
export type ConsultaGuardada = z.infer<typeof ConsultaGuardadaSchema>;

const LARGO_MAXIMO_DEL_MENSAJE_DEL_CMS = 300;

/**
 * El error de una respuesta que no es 2xx: con su estado, lo que pide esperar un 429 y, si el CMS escribió un mensaje para la persona
 * (`{ error }`), ese mensaje; si no, `mensajePorOmision`. Nunca el cuerpo entero: lo que no es un texto corto no se muestra.
 */
async function errorDelCms(res: Response, mensajePorOmision: string): Promise<ErrorCms> {
  let mensaje = mensajePorOmision;
  try {
    const cuerpo: unknown = await res.json();
    const dicho = typeof cuerpo === "object" && cuerpo !== null ? (cuerpo as { error?: unknown }).error : undefined;
    if (typeof dicho === "string" && dicho.trim() !== "" && dicho.length <= LARGO_MAXIMO_DEL_MENSAJE_DEL_CMS) mensaje = dicho;
  } catch {
    // Un cuerpo que no es JSON (un proxy que se cayó) no cambia el mensaje.
  }
  return new ErrorCms(res.status, mensaje, segundosQuePideEsperar(res));
}

async function enviar(ruta: string, cuerpo: unknown, opciones: OpcionesCliente): Promise<Response> {
  return fetch(`${baseUrlDe(opciones)}${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
    credentials: "omit",
    cache: "no-store",
  });
}

/**
 * Qué se ofrece en el formulario: los rubros abiertos, los colores, si hay transferencia y la versión de las condiciones. El CMS las deja
 * guardar un minuto (`max-age=60`). Sin cookies. Lanza `ErrorCms` ante cualquier otro estado.
 */
export async function obtenerOpcionesDelAlta(opciones: OpcionesCliente = {}): Promise<OpcionesDelAlta> {
  const res = await fetch(`${baseUrlDe(opciones)}/api/altas/opciones`, { credentials: "omit" });
  if (!res.ok) throw await errorDelCms(res, "No se pudieron obtener las opciones del alta");
  return OpcionesDelAltaSchema.parse(await res.json());
}

/** Un desafío anti-bots nuevo. El navegador lo resuelve con `resolverDesafio` mientras la persona contesta. Sin cookies ni caché. */
export async function pedirDesafio(opciones: OpcionesCliente = {}): Promise<DesafioDelAlta> {
  const res = await fetch(`${baseUrlDe(opciones)}/api/altas/desafio`, { credentials: "omit", cache: "no-store" });
  if (!res.ok) throw await errorDelCms(res, "No se pudo pedir el desafío");
  return DesafioDelAltaSchema.parse(await res.json());
}

/**
 * Crea una vista previa: el CMS arma el cliente y el sitio y devuelve la clave del enlace y la referencia. Lanza `ErrorCms` ante
 * cualquier rechazo, con el mensaje que el CMS escribió para la persona (un campo que no vale, el aviso de que no hay lugar) y, en un
 * 429, lo que pide esperar.
 */
export async function crearAlta(pedido: PedidoDeAlta, opciones: OpcionesCliente = {}): Promise<AltaCreada> {
  const res = await enviar("/api/altas/nueva", pedido, opciones);
  if (!res.ok) throw await errorDelCms(res, "No se pudo crear la vista previa");
  return AltaCreadaSchema.parse(await res.json());
}

/** Deja una consulta (plan a medida, o genérico con el alta cerrada). Lanza `ErrorCms` ante cualquier rechazo, con su mensaje. */
export async function mandarConsulta(pedido: PedidoDeConsulta, opciones: OpcionesCliente = {}): Promise<ConsultaGuardada> {
  const res = await enviar("/api/altas/consultas", pedido, opciones);
  if (!res.ok) throw await errorDelCms(res, "No se pudo mandar la consulta");
  return ConsultaGuardadaSchema.parse(await res.json());
}

const LARGO_MAXIMO_DE_UNA_PALETA = 30;

/**
 * Lo que la pantalla del enlace (`/alta/<clave>`) necesita saber de su alta (diseño, secciones 8 y 9): quién es, en qué paleta está su
 * sitio, hasta cuándo vale y dónde se ve. Nada más: ni la clave, ni las huellas, ni el cliente, el sitio o la suscripción.
 *
 * - `direccionDeLaVista` es la de la vista en la aplicación genérica, con un token de 30 minutos (la pantalla pide un resumen nuevo
 *   antes de recargar el marco); `null` si el CMS no sabe dónde se dibuja.
 * - `direccionDelSitio` es la dirección que va a tener el sitio; `null` sin dominio de sitios.
 * - `venceEl` es `null` en el alta de Axs, que no vence sola.
 * - `correo` es el que cargó Axs en su alta; en la que armó la persona es siempre `null`: ya lo escribió ella.
 * - `reabrible` dice si la pantalla puede reabrirla con una prueba de trabajo (la reabre una vez, a los 10 minutos de creada).
 * - `motivoDelRechazo` es el que escribió Axs al rechazar la transferencia del pago en camino, o `null` (D51).
 */
export const ResumenDelAltaSchema = z.object({
  referencia: z.string().regex(FORMA_DE_LA_REFERENCIA_DEL_ALTA),
  /** Una vista previa sin pagar: `pagando` es la que ya pidió el pago. */
  estado: z.enum(["vistaPrevia", "pagando"]),
  origen: z.enum(["sola", "axs"]),
  rubro: z.enum(CLAVES_DE_MOLDE_GENERICO),
  nombre: z.string(),
  marca: z.string(),
  paleta: z.enum(CLAVES_DE_PALETA_DEL_ALTA),
  direccionDelSitio: z.string().nullable(),
  direccionDeLaVista: z.string().nullable(),
  venceEl: z.string().nullable(),
  correo: z.string().nullable(),
  /** Con la transferencia rechazada, lo que escribió Axs; `null` si no hay un rechazo en camino. Solo viaja con la clave, nunca por la referencia. */
  motivoDelRechazo: z.string().nullable(),
  /** Verdadero si pedir el resumen con una prueba de trabajo reabriría la vista previa (pasaron 10 minutos, vence y no se reabrió): D46, D60. */
  reabrible: z.boolean(),
});
export type ResumenDelAlta = z.infer<typeof ResumenDelAltaSchema>;

/**
 * El pedido de cambiar la paleta del borrador. `paleta` es un texto cualquiera: que sea de las del molde lo juzga el CMS, que contesta
 * con su mensaje (`Esa paleta no es de este molde.`) también ante un valor que no es de ninguno.
 */
export const PedidoDePaletaSchema = z.strictObject({ paleta: z.string().min(1).max(LARGO_MAXIMO_DE_UNA_PALETA) });
export type PedidoDePaleta = z.infer<typeof PedidoDePaletaSchema>;

/** La paleta que quedó. */
export const PaletaCambiadaSchema = z.object({ paleta: z.enum(CLAVES_DE_PALETA_DEL_ALTA) });
export type PaletaCambiada = z.infer<typeof PaletaCambiadaSchema>;

/** Una prueba de trabajo resuelta (`resolverDesafio`) con su desafío: lo que la persona manda para volver a abrir una vista previa (D60). */
export interface PruebaDeTrabajo {
  desafio: string;
  solucion: string;
}

export interface OpcionesDelResumen extends OpcionesCliente {
  /** Una prueba de trabajo nueva: pasados 10 minutos desde que se creó, el CMS la acepta como «volví a abrir mi vista previa» (D46, D60). */
  prueba?: PruebaDeTrabajo;
}

function cabecerasDeLaClave(clave: string): Record<string, string> {
  return { [CABECERA_DE_LA_CLAVE_DEL_ALTA]: clave };
}

/**
 * El resumen de un alta, con la clave de su enlace en la cabecera `X-Clave-Del-Alta` (nunca en la dirección). Sin cookies ni caché. Con
 * una `prueba` de trabajo resuelta, el CMS la verifica y, pasados 10 minutos desde la creación, la cuenta como una reapertura. Lanza
 * `ErrorCms` con el 404 de siempre (`Este enlace venció o no existe.`) si la clave no vale por cualquier razón, y con el 429 y lo que
 * pide esperar si se pasó el límite de la clave.
 */
export async function obtenerResumenDelAlta(clave: string, opciones: OpcionesDelResumen = {}): Promise<ResumenDelAlta> {
  const prueba = opciones.prueba;
  const res = await fetch(`${baseUrlDe(opciones)}/api/altas/actual`, {
    headers: {
      ...cabecerasDeLaClave(clave),
      ...(prueba === undefined ? {} : { [CABECERA_DEL_DESAFIO_DEL_ALTA]: prueba.desafio, [CABECERA_DE_LA_SOLUCION_DEL_ALTA]: prueba.solucion }),
    },
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw await errorDelCms(res, "No se pudo obtener la vista previa");
  return ResumenDelAltaSchema.parse(await res.json());
}

/**
 * Cambia la paleta del borrador por una de las de su molde. Lanza `ErrorCms` con el mensaje del CMS si la paleta no es del molde (400)
 * o la clave no vale (404). Después de cambiarla, quien llama pide un resumen nuevo, con su token nuevo, antes de recargar la vista.
 */
export async function cambiarPaletaDelAlta(clave: string, paleta: string, opciones: OpcionesCliente = {}): Promise<PaletaCambiada> {
  const res = await fetch(`${baseUrlDe(opciones)}/api/altas/actual/paleta`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabecerasDeLaClave(clave) },
    body: JSON.stringify({ paleta }),
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw await errorDelCms(res, "No se pudo cambiar la paleta");
  return PaletaCambiadaSchema.parse(await res.json());
}

/**
 * El borrador de un alta para dibujarlo en la aplicación genérica: lo que `obtenerSitio` da con un token de vista previa, pero con el token
 * del alta (`X-Token-Del-Alta`) y la dirección del alta. `slug` es el del host que lo pide: el CMS lo compara con el cliente del alta. Sin
 * avisos ni advertencias. Sin caché: cada vista es de una persona y un momento. Lanza `ErrorCms` con el 404 de siempre si algo no vale.
 */
export async function obtenerVistaPreviaDelAlta(slug: string, token: string, opciones: OpcionesCliente = {}): Promise<ContenidoDeSitio> {
  const res = await fetch(`${baseUrlDe(opciones)}/api/altas/vista-previa?slug=${encodeURIComponent(slug)}`, {
    headers: { [CABECERA_DEL_TOKEN_DEL_ALTA]: token },
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw await errorDelCms(res, "No se pudo obtener la vista previa");
  // Las promociones se juzgan con el día de hoy, en cada lectura, como en el resto de los sitios.
  return sinPromocionesVencidas(ContenidoDeSitioSchema.parse(await res.json()), diaDeHoyEnArgentina());
}

const LARGO_MAXIMO_DE_UN_CUPON = 20;
const LARGO_MAXIMO_DE_UNA_VERSION = 64;

/**
 * Lo que manda la pantalla al tocar «Pagar» (diseño, sección 9): cómo y por qué medio paga, el cupón si lo tiene, el correo donde llegan
 * los accesos, que aceptó las condiciones y cuál versión de ellas leyó. **Nunca un monto, un cliente, un sitio ni un molde**: el esquema
 * es estricto y el CMS saca todo eso de lo que tiene guardado. Sin aceptar las condiciones no se paga.
 */
export const PedidoDePagoSchema = z.strictObject({
  periodicidad: z.enum(PERIODICIDADES),
  medio: z.enum(MEDIOS_DE_PAGO_DEL_ALTA),
  codigoDeCupon: z.string().trim().min(1).max(LARGO_MAXIMO_DE_UN_CUPON).optional(),
  correo: correoDeLaPersona(),
  aceptaLasCondiciones: z.literal(true, { error: MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.condiciones }),
  versionDeLasCondiciones: z.string().min(1).max(LARGO_MAXIMO_DE_UNA_VERSION),
});
export type PedidoDePago = z.infer<typeof PedidoDePagoSchema>;

/**
 * Adónde lleva el pago que se inició: el link de Mercado Pago (débito automático), o los datos para transferir, el monto del primer
 * período y hasta cuándo vale. El monto es el que cobra el CMS, no el que se mostró.
 */
export const PagoIniciadoSchema = z.discriminatedUnion("medio", [
  z.object({ medio: z.literal("automatico"), urlDePago: z.string().min(1) }),
  z.object({
    medio: z.literal("transferencia"),
    datosDeTransferencia: z.string().min(1),
    monto: z.number().int().positive(),
    venceEl: z.string().min(1),
  }),
]);
export type PagoIniciado = z.infer<typeof PagoIniciadoSchema>;

/** «Ya transferí»: de 1 a 300 caracteres de lo que la persona escribe (desde qué banco y a qué hora). Nada más viaja: el cobro lo ubica el CMS. */
export const PedidoDeTransferenciaSchema = z.strictObject({
  datos: z
    .string({ error: MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.transferencia })
    .trim()
    .min(1, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.transferencia)
    .max(LARGO_MAXIMO_DE_LO_QUE_SE_INFORMA, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.transferencia),
});
export type PedidoDeTransferencia = z.infer<typeof PedidoDeTransferenciaSchema>;

export const TransferenciaInformadaSchema = z.object({ ok: z.literal(true) });
export type TransferenciaInformada = z.infer<typeof TransferenciaInformadaSchema>;

/** Pagar: el CMS inicia la suscripción y devuelve adónde ir. Lanza `ErrorCms` con el mensaje del CMS ante cualquier rechazo (y, en un 429, lo que pide esperar). */
export async function pagarAlta(clave: string, pedido: PedidoDePago, opciones: OpcionesCliente = {}): Promise<PagoIniciado> {
  const res = await fetch(`${baseUrlDe(opciones)}/api/altas/actual/pagar`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabecerasDeLaClave(clave) },
    body: JSON.stringify(pedido),
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw await errorDelCms(res, "No pudimos iniciar el pago. Escribinos.");
  return PagoIniciadoSchema.parse(await res.json());
}

/**
 * «Ya transferí»: avisa a Axs de la transferencia del alta. Informar lo mismo otra vez da lo mismo y no cambia nada; otro texto sobre una
 * ya informada lanza `ErrorCms` con `Ya nos avisaste de esta transferencia.`.
 */
export async function informarTransferenciaDelAlta(clave: string, datos: string, opciones: OpcionesCliente = {}): Promise<TransferenciaInformada> {
  const res = await fetch(`${baseUrlDe(opciones)}/api/altas/actual/transferencia`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabecerasDeLaClave(clave) },
    body: JSON.stringify({ datos }),
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw await errorDelCms(res, "No se pudo avisar de la transferencia");
  return TransferenciaInformadaSchema.parse(await res.json());
}

/**
 * Lo que dice la vuelta del pago, y nada más: el estado y el correo con la parte del medio tapada (`a***@gmail.com`), para que la persona
 * vea adónde van los accesos sin que la referencia revele el correo. `correoOculto` es `null` mientras no se pagó.
 */
export const EstadoDelAltaSchema = z.strictObject({
  estado: z.enum(ESTADOS_DE_LA_VUELTA_DEL_ALTA),
  correoOculto: z.string().nullable(),
});
export type EstadoDelAlta = z.infer<typeof EstadoDelAltaSchema>;

/**
 * El estado de un alta por su referencia (la de `/alta/listo/<referencia>`), que es pública: no lleva la clave. Una referencia que no
 * existe responde como una vencida. Sin cookies ni caché. Lanza `ErrorCms` ante cualquier otro estado (también el 429, con lo que pide esperar).
 */
export async function consultarEstadoDelAlta(referencia: string, opciones: OpcionesCliente = {}): Promise<EstadoDelAlta> {
  const res = await fetch(`${baseUrlDe(opciones)}/api/altas/estado/${encodeURIComponent(referencia)}`, { credentials: "omit", cache: "no-store" });
  if (!res.ok) throw await errorDelCms(res, "No se pudo consultar el estado");
  return EstadoDelAltaSchema.parse(await res.json());
}
