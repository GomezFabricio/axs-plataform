import { CLAVE_DE_PREFERENCIA_DEL_ESPACIO, type Espacio } from "./eleccionDelEspacio";

/**
 * Guardar desde el navegador las preferencias del panel: el espacio elegido y el menú achicado (DP22).
 * Payload trae `setPreference`, pero no mira el estado de la respuesta: un rechazo (un 403, por ejemplo)
 * pasaba como guardado y el panel navegaba sin cambiar de espacio. Acá cuenta solo una respuesta `ok`.
 * Las preferencias son presentación: el servidor valida el espacio en cada pedido. No importa `payload`:
 * corre en el navegador.
 */

/** La clave de la preferencia de Payload donde el panel guarda si el menú lateral está achicado. */
export const CLAVE_DE_PREFERENCIA_DEL_MENU = "menuAchicado";

/** El menú está achicado solo si se guardó `true`: cualquier otro valor (o ninguno) lo deja abierto. */
export function leerMenuAchicado(valor: unknown): boolean {
  return valor === true;
}

export interface DondeGuardar {
  /** La ruta de la API de Payload (`/api`). */
  rutaDeLaApi: string;
  pedir?: typeof fetch;
}

/**
 * Guarda una preferencia de la persona con el mismo pedido que usa Payload
 * (`POST <api>/payload-preferences/<clave>` con `{ value }`). Devuelve si el servidor la aceptó. Nunca
 * lanza: sin red, o con una respuesta que no es `ok`, devuelve false.
 */
export async function guardarPreferencia({ rutaDeLaApi, pedir = fetch }: DondeGuardar, clave: string, valor: unknown): Promise<boolean> {
  try {
    const respuesta = await pedir(`${rutaDeLaApi}/payload-preferences/${encodeURIComponent(clave)}`, {
      method: "POST",
      // Solo del mismo origen: la sesión no viaja a otro lado aunque alguna vez la ruta lo fuera.
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: valor }),
    });
    return respuesta.ok;
  } catch {
    return false;
  }
}

/**
 * Cambia de espacio: guarda la preferencia y, solo si el servidor la aceptó, va al inicio del panel, que
 * ya se arma en el espacio nuevo. Devuelve false, sin ir a ningún lado, si no se pudo guardar: quien la
 * llama muestra el error. La comparten el selector, el buscador, el aviso del espacio y la fila de una
 * clienta.
 */
export async function cambiarDeEspacio(
  { rutaDelAdmin, ir, ...donde }: DondeGuardar & { rutaDelAdmin: string; ir: (ruta: string) => void },
  espacio: Espacio,
): Promise<boolean> {
  if (!(await guardarPreferencia(donde, CLAVE_DE_PREFERENCIA_DEL_ESPACIO, espacio))) return false;
  ir(rutaDelAdmin);
  return true;
}
