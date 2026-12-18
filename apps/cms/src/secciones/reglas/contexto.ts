import type { Payload, PayloadRequest } from "payload";
import { lugaresDelSitio } from "../lugares";

/**
 * Lo que las reglas de publicación necesitan saber y no está en el documento (DP4): los lugares del plan del sitio,
 * que salen del parámetro de su molde y del cliente. Lo arma `armarContextoDePublicacion`, que lee la base, para que
 * `incumplimientosDePublicacion` y `avisosDeVistaPrevia` sigan siendo funciones puras.
 *
 * `plantilla` y `generacion` son de la tarea 6 (el texto de ejemplo): hasta entonces son `null` y no se leen.
 */
export interface ContextoDePublicacion {
  /** Cuántas secciones puede mostrar el sitio; `null` si su molde no tiene límite (un sitio a medida). */
  lugares: number | null;
  plantilla: null;
  generacion: null;
}

/**
 * El contexto de un documento de `sitios` (lo guardado con el cambio encima): sus lugares. Lee como sistema y con la
 * petición de quien llama, así comparte su transacción.
 */
export async function armarContextoDePublicacion(
  payload: Payload,
  datos: Record<string, unknown>,
  req?: PayloadRequest,
): Promise<ContextoDePublicacion> {
  return { lugares: await lugaresDelSitio(payload, { molde: datos["molde"], clienta: datos["clienta"] }, req), plantilla: null, generacion: null };
}
