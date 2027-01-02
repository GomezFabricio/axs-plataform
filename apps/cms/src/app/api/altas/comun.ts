import { after, NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { Payload } from "payload";
import { CABECERA_DE_LA_CLAVE_DEL_ALTA, leerCuerpoConTope, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA } from "@axs/cms-client";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import { MENSAJE_DEL_ENLACE_QUE_NO_VALE, MENSAJE_DEL_PEDIDO_NO_VALIDO } from "@/altas/textos";
import { limiteDe, limiteDeLaClave } from "@/altas/servicios/limites";
import type { MotivoDeUnRechazoDelPago, RechazoDelPago } from "@/altas/servicios/pagar";
import type { RutaConLimite, RutaConLimitePorClave } from "@/altas/servicios/limites";
import { cabecerasDeCors, conCabeceras } from "@/lib/cors";
import { consultarRateLimit } from "@/lib/rateLimit";

/**
 * Lo que comparten las rutas públicas del alta (`app/api/altas/**`, diseño del alta con vista previa, sección 15). Ninguna mira la
 * sesión de Payload ni `req.user`, aunque llegue una cookie (D16), y todas contestan sin caché salvo `opciones`.
 */

export const SIN_CACHE = { "Cache-Control": "no-store" } as const;

/** El prefijo del límite por dirección de las rutas del panel de Axs (`altas/panel/**`): cuenta aparte de las del formulario y de la clave. */
export const PREFIJO_DE_LAS_ALTAS_DEL_PANEL = "altas:panel:";

/** Un pedido legítimo del formulario pesa menos de 1 KB (un desafío firmado son unos 130 caracteres): lo que pase de esto no lo es. */
export const BYTES_MAXIMOS_DEL_PEDIDO = 4 * 1024;

/**
 * Las cabeceras de CORS del alta: el sitio de Axs, sus métodos y la cabecera de la clave del enlace (D54); `Retry-After` legible por la
 * página. `cabecerasExtra` son las que una ruta suma a las que permite el preflight (el resumen, las dos de la prueba de trabajo, D60).
 */
export function corsDelAlta(req: NextRequest, metodos: readonly string[], preflight = false, cabecerasExtra: readonly string[] = []): Record<string, string> {
  return cabecerasDeCors(req, { metodos, cabeceras: ["Content-Type", CABECERA_DE_LA_CLAVE_DEL_ALTA, ...cabecerasExtra], preflight, expone: ["Retry-After"] });
}

/** La respuesta de un `OPTIONS`: 204 con el permiso de CORS (si el origen es el del sitio de Axs). No cuenta para ningún límite. */
export function respuestaDePreflight(req: NextRequest, metodos: readonly string[], cabecerasExtra: readonly string[] = []): NextResponse {
  return new NextResponse(null, { status: 204, headers: { ...SIN_CACHE, ...corsDelAlta(req, metodos, true, cabecerasExtra) } });
}

/** Un JSON sin caché, con las cabeceras de CORS y las que se sumen. */
export function responderJson(cuerpo: unknown, estado: number, cors: Record<string, string>, cabeceras: Record<string, string> = {}): NextResponse {
  return NextResponse.json(cuerpo, { status: estado, headers: { ...SIN_CACHE, ...cors, ...cabeceras } });
}

/** La dirección de entorno que mira `direccionParaElAlta`. */
export function entornoDeLaDireccion(): { PROXIES_DE_CONFIANZA: string | undefined } {
  return { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] };
}

/**
 * Cuenta este pedido en el límite por minuto de la ruta para esa dirección (o para todos, sin dirección). Devuelve el 429 si ya pasó el
 * límite, o `null` si pasa.
 */
export function respuestaSiPasoElLimite(ruta: RutaConLimite, direccion: string | null, ahora: number, cors: Record<string, string>): NextResponse | null {
  const { clave, tope, ventanaMs } = limiteDe(ruta, direccion);
  const limite = consultarRateLimit(clave, ahora, { tope, ventanaMs });
  return limite.permitido ? null : conCabeceras(respuestaDeDemasiadasSolicitudes(limite.reiniciaEn, ahora), cors);
}

/**
 * Cuenta este pedido en el límite por minuto de una ruta del enlace para esa clave (su huella) o ese alta. Devuelve el 429 si ya pasó el
 * límite, o `null` si pasa. Solo para lo que no pasa por `conElAlta`, que cuenta por sí solo.
 */
export function respuestaSiPasoElLimiteDeLaClave(ruta: RutaConLimitePorClave, identificador: string, ahora: number, cors: Record<string, string>): NextResponse | null {
  const { clave, tope, ventanaMs } = limiteDeLaClave(ruta, identificador);
  const limite = consultarRateLimit(clave, ahora, { tope, ventanaMs });
  return limite.permitido ? null : conCabeceras(respuestaDeDemasiadasSolicitudes(limite.reiniciaEn, ahora), cors);
}

/**
 * La respuesta de una clave, un token o una referencia que no vale, **siempre la misma** (Foco 1): 404 con el mismo cuerpo para una
 * clave que no existe, de un alta vencida, pagada o descartada, de otra, o un token de otro host, de otra clave o vencido. Nada del
 * borrador, ni siquiera cuál fue la razón.
 */
export function respuestaDelEnlaceQueNoVale(cors: Record<string, string>): NextResponse {
  return responderJson({ error: MENSAJE_DEL_ENLACE_QUE_NO_VALE }, 404, cors);
}

/** El estado HTTP de cada rechazo del pago o de la transferencia: lo que la persona puede arreglar es 4xx, lo que no, 503. */
const ESTADO_DE_CADA_RECHAZO: Readonly<Record<MotivoDeUnRechazoDelPago, number>> = {
  pagada: 409,
  condicionesCambiaron: 409,
  cuponNoVale: 400,
  pagoEnCurso: 409,
  intentos: 409,
  noSePudoIniciar: 503,
  proveedorNoRespondio: 503,
  yaInformada: 409,
  sinTransferencia: 409,
  loQueSeInforma: 400,
};

/** La respuesta de un rechazo del pago: su estado y `{ error }` con el mensaje que lee la persona. */
export function respuestaDeUnRechazoDelPago(rechazo: RechazoDelPago, cors: Record<string, string>): NextResponse {
  return responderJson({ error: rechazo.mensaje }, ESTADO_DE_CADA_RECHAZO[rechazo.motivo], cors);
}

export type CuerpoJson = { estado: "leido"; datos: Record<string, unknown> } | { estado: "grande" } | { estado: "invalido" };

/** El cuerpo del pedido como un objeto JSON, con tope de bytes. Lo que no es JSON o no es un objeto es `invalido`. */
export async function leerCuerpoJson(req: NextRequest): Promise<CuerpoJson> {
  const cuerpo = await leerCuerpoConTope(req, BYTES_MAXIMOS_DEL_PEDIDO);
  if (cuerpo.estado === "grande") return { estado: "grande" };
  let datos: unknown;
  try {
    datos = JSON.parse(cuerpo.texto);
  } catch {
    return { estado: "invalido" };
  }
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) return { estado: "invalido" };
  return { estado: "leido", datos: datos as Record<string, unknown> };
}

/**
 * Lo que se le dice a la persona de un pedido que no valida: el mensaje del primer campo que falló, si es uno de los del formulario;
 * cualquier otro detalle (un campo de más, un tipo que no es) se queda adentro y sale el texto de siempre.
 */
export function mensajeDeUnPedidoQueNoValida(error: { issues: readonly { message: string }[] }): string {
  const propios: readonly string[] = Object.values(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA);
  return error.issues.map((problema) => problema.message).find((mensaje) => propios.includes(mensaje)) ?? MENSAJE_DEL_PEDIDO_NO_VALIDO;
}

/**
 * Lo que se hace después de responder (un correo): con `after()` de Next, y si no hay una petición de Next (un comando, un test) corre
 * igual, sin esperarlo. Si falla, una línea con el nombre del error y nada del pedido.
 */
export function despuesDeResponder(payload: Payload, nombre: string, trabajo: () => Promise<unknown>): void {
  const tarea = async (): Promise<void> => {
    try {
      await trabajo();
    } catch (error) {
      payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, `[${nombre}] no se pudo hacer lo que quedaba después de responder.`);
    }
  };
  try {
    after(tarea);
  } catch {
    void tarea();
  }
}
