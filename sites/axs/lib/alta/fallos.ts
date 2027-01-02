import { ErrorCms } from "@axs/cms-client";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * Qué hace la pantalla de `/alta/<clave>` con un fallo del CMS (la paleta, el pago, la transferencia), en un solo lugar:
 * - `vencida`: el CMS contestó 404, el enlace ya no vale (vencido, pagado, descartado o inventado: contesta lo mismo para todos). La
 *   pantalla entera pasa a «Este enlace venció o no existe.».
 * - `mensaje`: lo que se le dice a la persona. Si el CMS escribió un mensaje para ella (un 400, un 409, un 503 o el 429 sin espera),
 *   es el del CMS: la pantalla no inventa rechazos. Un 429 con espera dice cuánto esperar con el texto de la aplicación. Cualquier otra
 *   cosa (un 500, la red, un cuerpo que no se entiende) es `general`, el texto de la aplicación: nunca lo que escribió el servidor.
 *   `estado` es el de la respuesta, si la hubo.
 */
export type Fallo = { tipo: "vencida" } | { tipo: "mensaje"; mensaje: string; estado: number | null; delCms: boolean };

/** Los únicos estados en que una ruta del enlace escribe un mensaje para la persona: lo demás es un fallo del servidor. */
const ESTADOS_CON_MENSAJE_PROPIO = [400, 409, 429, 503];

export function interpretarFallo(error: unknown, general: string): Fallo {
  if (!(error instanceof ErrorCms)) return { tipo: "mensaje", mensaje: general, estado: null, delCms: false };
  if (error.estado === 404) return { tipo: "vencida" };
  if (error.estado === 429 && error.reintentarEnSegundos !== undefined) {
    return {
      tipo: "mensaje",
      mensaje: TEXTOS_DEL_SITIO.alta.errores.demasiadas.replace("{segundos}", String(error.reintentarEnSegundos)),
      estado: 429,
      delCms: false,
    };
  }
  if (!ESTADOS_CON_MENSAJE_PROPIO.includes(error.estado)) return { tipo: "mensaje", mensaje: general, estado: error.estado, delCms: false };
  return { tipo: "mensaje", mensaje: error.message, estado: error.estado, delCms: true };
}
