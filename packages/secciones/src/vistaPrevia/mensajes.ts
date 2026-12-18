/**
 * El apretón de manos de la vista en vivo de Payload 3.93, sin su paquete (`@payloadcms/live-preview`, que no está en el
 * lockfile): el panel dibuja el formulario y el sitio al costado en un marco, y
 * - el marco le avisa al panel que está listo con `{ type: "payload-live-preview", ready: true }`
 *   (`providers/LivePreview/index.js:154-170` de `@payloadcms/ui`);
 * - en cada cambio del formulario el panel le manda al marco `{ type: "payload-live-preview", data, ... }` con los datos
 *   sin guardar (`elements/LivePreview/Window/index.js:46-72`).
 *
 * Los dos mensajes valen solo entre el marco y el **origen exacto del panel**: el marco solo le habla a ese origen
 * (`targetOrigin`) y solo escucha mensajes que vengan de él (`event.origin`). Sin un origen que valga no habla ni escucha:
 * nunca `*`.
 */

export const TIPO_DE_MENSAJE_DE_PAYLOAD = "payload-live-preview";

/** Cuánto espera la vista sin cambios nuevos antes de pedir el contenido: mientras se escribe no se pide una vez por tecla. */
export const DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS = 300;

/** ¿Es una dirección que es solo un origen (`https://panel.test`, `http://localhost:3101`)? Sin ruta, ni `*`, ni «null». */
function esUnOrigen(origen: string): boolean {
  try {
    const direccion = new URL(origen);
    return (direccion.protocol === "https:" || direccion.protocol === "http:") && direccion.origin === origen;
  } catch {
    return false;
  }
}

/**
 * A quién avisarle que la página está lista: el panel que la enmarca (`window.parent`) o, si la abrió en su propia
 * ventana desde el botón de Payload, el que la abrió (`window.opener`). En la propia ventana, a nadie.
 */
function ventanaDelPanel(): Pick<Window, "postMessage"> | undefined {
  if (typeof window === "undefined") return undefined;
  if (window.parent !== window) return window.parent;
  return window.opener ?? undefined;
}

/**
 * Le dice al panel que el marco ya escucha. Solo a `origenDelPanel` y solo si es un origen: sin uno que valga no manda
 * nada. `destino` es de dónde sale el mensaje (`window.parent` por omisión).
 */
export function avisarQueEstaLista(origenDelPanel: string, destino: Pick<Window, "postMessage"> | undefined = ventanaDelPanel()): void {
  if (!esUnOrigen(origenDelPanel) || destino === undefined) return;
  destino.postMessage({ type: TIPO_DE_MENSAJE_DE_PAYLOAD, ready: true }, origenDelPanel);
}

/**
 * Los datos sin guardar que trae un mensaje del panel, o `undefined` si el mensaje no es de él (otro origen, otro tipo de
 * mensaje) o no trae datos (el aviso de que se guardó, o la propia señal de listo). `origenDelPanel` tiene que ser un
 * origen que valga: con otra cosa no se escucha a nadie.
 */
export function datosDelMensaje(evento: Pick<MessageEvent, "origin" | "data">, origenDelPanel: string): unknown | undefined {
  if (!esUnOrigen(origenDelPanel) || evento.origin !== origenDelPanel) return undefined;
  const mensaje: unknown = evento.data;
  if (typeof mensaje !== "object" || mensaje === null || Array.isArray(mensaje)) return undefined;
  const { type, data } = mensaje as { type?: unknown; data?: unknown };
  return type === TIPO_DE_MENSAJE_DE_PAYLOAD ? data : undefined;
}

/**
 * Lo que `pedirContenido` lanza cuando el CMS dice que hubo demasiados pedidos (429): cuántos segundos pide esperar
 * (`Retry-After`). `VistaEnVivo` reintenta una vez, con lo último que escribió la persona, cuando pasa ese tiempo.
 */
export class DemasiadosPedidos extends Error {
  constructor(public readonly reintentarEnSegundos: number) {
    super("Demasiados pedidos");
    this.name = "DemasiadosPedidos";
  }
}

/** Lo más que se espera para reintentar, aunque el CMS pida más: la vista no se queda un rato largo desactualizada. */
export const ESPERA_MAXIMA_PARA_REINTENTAR_EN_SEGUNDOS = 60;
