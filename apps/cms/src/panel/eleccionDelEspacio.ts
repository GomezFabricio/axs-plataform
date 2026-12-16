import { estaActiva, filtroDeClientas } from "../permisos/motor";
import type { Persona } from "../permisos/tipos";

/**
 * El espacio en que está una persona del panel (DP13), decidido sin ir a la base. No importa
 * `payload`, `permisos/persona.ts` ni `permisos/actorDeSistema.ts`: lo usan también los componentes
 * de cliente del panel (el selector de espacio, la fila de una clienta). Lo que lee la base está en
 * `espacio.ts`, que reexporta esto.
 */

export type Espacio = { tipo: "axs" } | { tipo: "clienta"; clienta: number };

/** La clave de la preferencia de Payload donde el panel guarda el espacio elegido. */
export const CLAVE_DE_PREFERENCIA_DEL_ESPACIO = "espacio";

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

/**
 * El espacio guardado en la preferencia, o null si no tiene una de las dos formas: `{ tipo: "axs" }`
 * o `{ tipo: "clienta", clienta: <entero positivo> }`. La preferencia la escribe la persona por REST
 * sin validar, así que se lee como cualquier dato de afuera. Devuelve un objeto nuevo, sin lo que
 * sobre.
 */
export function leerEspacio(valor: unknown): Espacio | null {
  if (!esRegistro(valor)) return null;
  if (valor["tipo"] === "axs") return { tipo: "axs" };
  const { clienta } = valor;
  if (valor["tipo"] === "clienta" && Number.isSafeInteger(clienta) && (clienta as number) > 0) {
    return { tipo: "clienta", clienta: clienta as number };
  }
  return null;
}

/**
 * Los espacios de una persona, en orden: el espacio Axs primero para una de tipo `axs`, y después
 * las clientas de su alcance que existen, de menor a mayor id (todas las que existen, si es de Axs
 * con alcance `todas`). El alcance sale de `filtroDeClientas`, como el aislamiento. Una persona
 * inactiva no tiene ninguno.
 */
export function espaciosPosibles(persona: Persona, clientasExistentes: readonly number[]): Espacio[] {
  if (!estaActiva(persona)) return [];
  const filtro = filtroDeClientas(persona);
  const existentes = new Set(clientasExistentes);
  const clientas = filtro.todas ? [...existentes] : filtro.ids.filter((id) => existentes.has(id));
  const deClientas = [...new Set(clientas)]
    .sort((a, b) => a - b)
    .map((clienta): Espacio => ({ tipo: "clienta", clienta }));
  return persona.tipo === "axs" ? [{ tipo: "axs" }, ...deClientas] : deClientas;
}

/** Dos espacios son el mismo: los dos de Axs, o los dos de la misma clienta. */
export function mismoEspacio(a: Espacio, b: Espacio): boolean {
  if (a.tipo === "axs" || b.tipo === "axs") return a.tipo === b.tipo;
  return a.clienta === b.clienta;
}

/**
 * El espacio en que queda la persona: el elegido si es uno de los suyos; si no (sin preferencia, una
 * clienta borrada o fuera de su alcance, el espacio Axs para una persona de clienta), el primero de
 * `espaciosPosibles`. Null si no tiene ninguno. Es presentación: no da ni quita acceso.
 */
export function elegirEspacio(
  persona: Persona,
  elegido: Espacio | null,
  clientasExistentes: readonly number[],
): Espacio | null {
  const posibles = espaciosPosibles(persona, clientasExistentes);
  const valido = elegido ? posibles.find((espacio) => mismoEspacio(espacio, elegido)) : undefined;
  return valido ?? posibles[0] ?? null;
}
