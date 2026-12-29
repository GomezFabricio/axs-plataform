import { ErrorCms, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA } from "@axs/cms-client";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/** Los pasos que tienen un campo que el CMS puede rechazar (el rubro no: es una clave que la pantalla ofrece). */
export type PasoConCampo = "nombre" | "marca" | "colores";

/**
 * Qué hace la pantalla con un rechazo del CMS (los mapea acá, en un solo lugar, y un test los fija):
 * - `campo`: un campo que el servidor no aceptó; la persona vuelve a ese paso con el mensaje.
 * - `consulta`: el alta cerrada (403) o el tope total (429 sin `Retry-After`): el formulario pasa a la consulta.
 * - `mostrar`: un mensaje que el CMS escribió para la persona (un rechazo anti-bots, un 503 de `ocupado`) o el del límite por minuto.
 * - `general`: cualquier otra cosa, una caída o la red incluidas: el texto de la aplicación, nunca el del servidor.
 */
export type Rechazo =
  | { tipo: "campo"; paso: PasoConCampo; mensaje: string }
  | { tipo: "consulta"; mensaje: string }
  | { tipo: "mostrar"; mensaje: string }
  | { tipo: "general"; mensaje: string };

const PASO_DE_CADA_MENSAJE: ReadonlyArray<readonly [string, PasoConCampo]> = [
  [MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre, "nombre"],
  [MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.marca, "marca"],
  [MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.colores, "colores"],
];

/** Los únicos estados en que una ruta pública del alta escribe un mensaje para la persona: lo demás es un fallo del servidor. */
const ESTADOS_CON_MENSAJE_PROPIO = [400, 403, 429, 503];

export function interpretarRechazo(error: unknown, desde: "alta" | "consulta"): Rechazo {
  const general: Rechazo = {
    tipo: "general",
    mensaje: desde === "alta" ? TEXTOS_DEL_SITIO.alta.errores.general : TEXTOS_DEL_SITIO.alta.errores.consultaGeneral,
  };
  if (!(error instanceof ErrorCms) || !ESTADOS_CON_MENSAJE_PROPIO.includes(error.estado)) return general;

  if (error.estado === 429 && error.reintentarEnSegundos !== undefined) {
    return { tipo: "mostrar", mensaje: TEXTOS_DEL_SITIO.alta.errores.demasiadas.replace("{segundos}", String(error.reintentarEnSegundos)) };
  }
  if (desde === "alta") {
    if (error.estado === 403 || error.estado === 429) return { tipo: "consulta", mensaje: error.message };
    const paso = PASO_DE_CADA_MENSAJE.find(([mensaje]) => mensaje === error.message)?.[1];
    if (error.estado === 400 && paso !== undefined) return { tipo: "campo", paso, mensaje: error.message };
  }
  return { tipo: "mostrar", mensaje: error.message };
}
