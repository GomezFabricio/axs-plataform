import { z } from "zod";
import { ErrorCms, baseUrlDe, segundosQuePideEsperar, type OpcionesCliente } from "../cliente";
import { CLAVES_DE_MOLDE_GENERICO } from "../catalogo/claves";
import { CLAVES_DE_PLAN } from "../cobros/claves";
import { OPCIONES_DE_COLOR, type ClaveDeColor } from "./claves";

/**
 * El contrato del alta con vista previa. Las claves y las funciones puras viven en `claves.ts`, sin Zod, y salen también por la
 * entrada liviana (`@axs/cms-client/claves`); los esquemas y las funciones que llaman al CMS están acá (D70). Las funciones de la
 * pantalla de pago y de la vuelta (resumen, paleta, pagar, transferencia, estado y vista previa) se suman en las tareas 8 y 10.
 *
 * Todo lo que llama el navegador va con `credentials: "omit"` y `cache: "no-store"` (salvo las opciones, que el CMS deja guardar un
 * minuto): el alta no usa cookies del CMS y el CORS del CMS nunca permite credenciales (D59). Ningún pedido lleva un monto, un cliente,
 * un sitio, un molde ni una persona: el CMS rechaza lo que no es suyo (`.strict()`).
 */
export * from "./claves";

/** Cuántos colores se pueden elegir (diseño, sección 5). */
export const MAXIMO_DE_COLORES_DEL_ALTA = 3;

/**
 * Lo que dice el CMS cuando un campo del formulario no vale. Son textos para la persona: el CMS los devuelve tal cual en un 400, y el
 * formulario los muestra. El CMS solo deja pasar estos cuatro: cualquier otro detalle de un pedido que no valida se queda adentro.
 */
export const MENSAJES_DE_LOS_CAMPOS_DEL_ALTA = {
  nombre: "Escribí tu nombre, de 2 a 30 letras.",
  marca: "El nombre de la marca va de 2 a 30 letras.",
  colores: "Elegí hasta tres colores.",
  correo: "Ese correo no parece válido. Revisalo.",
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

export const OpcionesDelAltaSchema = z.object({
  /** Falso con el alta sola cerrada o al tope de vistas previas: el formulario pasa a la consulta (D27). */
  altaSolaAbierta: z.boolean(),
  /** Solo los rubros abiertos, con su etiqueta. */
  rubros: z.array(z.object({ clave: z.enum(CLAVES_DE_MOLDE_GENERICO), etiqueta: z.string() })),
  colores: z.array(z.object({ clave: z.enum(CLAVES_DE_COLOR), etiqueta: z.string(), muestra: z.string() })),
  transferenciaDisponible: z.boolean(),
  condiciones: z.object({ version: z.string() }),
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
  clave: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  referencia: z.string().regex(/^[a-z2-7]{24}$/),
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
