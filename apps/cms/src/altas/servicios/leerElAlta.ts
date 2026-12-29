import type { Payload, PayloadRequest } from "payload";
import type { Alta } from "../../payload-types";

/**
 * El alta de ese id, leída sin acceso (`overrideAccess: true`), con la petición de quien llama si la hay (así dentro de un `conCandado` lee en su
 * transacción). Lanza `NotFound` si no existe. Es la única lectura así de las altas: la usan la entrega de los accesos, la limpieza,
 * `altas:avanzar` y el panel.
 */
export async function leerElAlta(payload: Payload, altaId: number, req?: PayloadRequest): Promise<Alta> {
  return payload.findByID({ collection: "altas", id: altaId, depth: 0, overrideAccess: true, ...(req === undefined ? {} : { req }) });
}
