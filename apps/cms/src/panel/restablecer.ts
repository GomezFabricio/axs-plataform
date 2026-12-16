import { mensajeDelServidor } from "./respuestaDelServidor";
import { TEXTOS_DEL_PANEL } from "./textos";

/**
 * Lo que decide el botón Restablecer sin tocar el navegador: el pedido al endpoint, los estados del
 * diálogo y los textos que dependen de un número o de una fecha. No importa `payload`: lo usa el diálogo,
 * que corre en el navegador.
 *
 * La contraseña provisoria existe solo en la respuesta del endpoint y en el estado `clave` del diálogo:
 * nunca va en una URL, en el almacenamiento del navegador ni en un registro. Cerrar el diálogo devuelve el
 * estado al inicial.
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.acceso;

/** Lo que responde `POST /api/usuarios/:id/clave-provisoria` (DP5): la clave, cuándo vence (ISO) y cuántas horas vale. */
export interface ClaveProvisoria {
  clave: string;
  vence: string;
  horas: number;
}

export type ResultadoDelPedido = { ok: true; provisoria: ClaveProvisoria } | { ok: false; mensaje: string };

/** La respuesta ok tiene que traer una clave de texto, cuándo vence y las horas: si no, no se muestra nada. */
function esClaveProvisoria(cuerpo: unknown): cuerpo is ClaveProvisoria {
  if (typeof cuerpo !== "object" || cuerpo === null) return false;
  const { clave, vence, horas } = cuerpo as Record<string, unknown>;
  return typeof clave === "string" && clave !== "" && typeof vence === "string" && typeof horas === "number";
}

/**
 * Pide la provisoria. Nunca lanza: un rechazo del servidor (el mismo 403 para todo lo que no se puede
 * restablecer, o el que corresponda) devuelve su mensaje; la red caída o una respuesta que no se puede leer,
 * el error de siempre. La respuesta se pide sin caché: lleva una contraseña que no se vuelve a mostrar.
 */
export async function pedirClaveProvisoria(url: string, pedir: typeof fetch = fetch): Promise<ResultadoDelPedido> {
  try {
    const respuesta = await pedir(url, { method: "POST", credentials: "include", cache: "no-store" });
    if (!respuesta.ok) return { ok: false, mensaje: (await mensajeDelServidor(respuesta)) ?? TEXTOS.errorDeRed };
    const cuerpo: unknown = await respuesta.json();
    return esClaveProvisoria(cuerpo)
      ? { ok: true, provisoria: { clave: cuerpo.clave, vence: cuerpo.vence, horas: cuerpo.horas } }
      : { ok: false, mensaje: TEXTOS.errorDeRed };
  } catch {
    return { ok: false, mensaje: TEXTOS.errorDeRed };
  }
}

/** Si se copió la contraseña al portapapeles: lo dice la región que avisa a los lectores de pantalla. */
export type EstadoDeLaCopia = "sin-copiar" | "copiada" | "fallo";

/** Las tres fases del diálogo: confirmar, esperar al servidor y mostrar la provisoria una sola vez. */
export type EstadoDelDialogo =
  | { fase: "confirmar"; error: string | null }
  | { fase: "pidiendo" }
  | { fase: "clave"; provisoria: ClaveProvisoria; copia: EstadoDeLaCopia };

export const ESTADO_INICIAL_DEL_DIALOGO: EstadoDelDialogo = { fase: "confirmar", error: null };

export type AccionDelDialogo =
  | { tipo: "pedir" }
  | { tipo: "recibida"; provisoria: ClaveProvisoria }
  | { tipo: "rechazada"; mensaje: string }
  | { tipo: "copiada" }
  | { tipo: "no-se-copio" }
  | { tipo: "cerrar" };

/**
 * Cada acción solo vale en la fase que la espera: una provisoria que llega cuando el diálogo ya no estaba
 * pidiendo (se cerró) se descarta, y cerrar devuelve el estado inicial, sin la clave.
 */
export function reducirDialogo(estado: EstadoDelDialogo, accion: AccionDelDialogo): EstadoDelDialogo {
  switch (accion.tipo) {
    case "cerrar":
      return ESTADO_INICIAL_DEL_DIALOGO;
    case "pedir":
      return estado.fase === "confirmar" ? { fase: "pidiendo" } : estado;
    case "recibida":
      return estado.fase === "pidiendo" ? { fase: "clave", provisoria: accion.provisoria, copia: "sin-copiar" } : estado;
    case "rechazada":
      return estado.fase === "pidiendo" ? { fase: "confirmar", error: accion.mensaje } : estado;
    case "copiada":
      return estado.fase === "clave" ? { ...estado, copia: "copiada" } : estado;
    case "no-se-copio":
      return estado.fase === "clave" ? { ...estado, copia: "fallo" } : estado;
  }
}

/**
 * Qué hacer cuando el diálogo se cerró. Con un pedido en camino se vuelve a abrir: el navegador no siempre
 * deja frenar Escape (el `cancel` de un `<dialog>` solo se puede cancelar mientras la página conserva una
 * activación de historial, y cancelarlo la gasta), y cerrar acá descartaría la provisoria que el servidor
 * ya puso, con las sesiones de la persona cerradas, sin que nadie la vea.
 */
export function accionAlCerrarElDialogo(pidiendo: boolean): "reabrir" | "cerrar" {
  return pidiendo ? "reabrir" : "cerrar";
}

/** «1 hora» o «24 horas». */
export function textoDeHoras(horas: number): string {
  return horas === 1 ? TEXTOS.unaHora : TEXTOS.variasHoras.replace("{{horas}}", String(horas));
}

/** El día y la hora en la zona de Formosa (DP24): «16 de diciembre a las 14:30». */
const FORMATO_DE_FECHA = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Cordoba",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * Lo que dice la ficha de una persona con una provisoria que todavía no estrenó: hasta cuándo vale o, si ya
 * pasó, que venció. Es solo lo que se lee: quien decide si sirve o no es el servidor. Sin fecha, o con una
 * que no es una fecha, no dice nada.
 */
export function textoDeLaProvisoriaPendiente(vence: string | null | undefined, ahora: Date): string | null {
  if (vence === null || vence === undefined) return null;
  const fecha = new Date(vence);
  if (Number.isNaN(fecha.getTime())) return null;
  const texto = fecha < ahora ? TEXTOS.vencida : TEXTOS.pendiente;
  return texto.replace("{{fecha}}", FORMATO_DE_FECHA.format(fecha));
}
