/**
 * La marca de un texto de la plantilla que el cliente tiene que cambiar antes de publicar (DP7). Vive aparte de
 * `plantillas.ts` para que la plantilla de cada molde la importe sin cerrar un ciclo: `plantillas.ts` importa las
 * plantillas para armar `PLANTILLAS`.
 */

/** Un texto marcado: habla del cliente (un título, un testimonio, su WhatsApp) y no puede publicarse tal cual. */
export interface TextoAReemplazar {
  readonly aReemplazar: string;
}

/** Marca un texto de la plantilla como a reemplazar. Puede llevar los marcadores `{nombre}` y `{marca}`. */
export function reemplazar(texto: string): TextoAReemplazar {
  return Object.freeze({ aReemplazar: texto });
}

/** ¿Es un texto marcado con `reemplazar`? */
export function esTextoAReemplazar(valor: unknown): valor is TextoAReemplazar {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor) &&
    typeof (valor as Record<string, unknown>)["aReemplazar"] === "string" &&
    Object.keys(valor).length === 1
  );
}
