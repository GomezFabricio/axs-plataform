import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook } from "payload";
import { obtenerPayloadDeTest } from "./fabricas";

/**
 * Corre `accion` sin ese hook en `beforeChange` de `sitios` y lo repone aunque falle. El hook se busca
 * por referencia (el exportado por su nombre), nunca por su posición. Sirve para aislar una barrera
 * (la validación de Payload sin el hook) o para armar un estado que el hook impide (datos de antes de la
 * regla). Solo para tests, y de a uno por archivo: la configuración es compartida.
 */
export async function sinElHook<T>(hook: CollectionBeforeChangeHook, accion: () => Promise<T>): Promise<T> {
  const payload = await obtenerPayloadDeTest();
  const hooks = payload.collections["sitios"].config.hooks.beforeChange;
  const copia = [...hooks];
  const indice = hooks.indexOf(hook);
  if (indice < 0) throw new Error("El hook no está en beforeChange de sitios");
  hooks.splice(indice, 1);
  try {
    return await accion();
  } finally {
    hooks.splice(0, hooks.length, ...copia);
  }
}

/** Lo mismo que `sinElHook`, para un hook de `beforeOperation` de `sitios`. */
export async function sinElHookDeOperacion<T>(hook: CollectionBeforeOperationHook, accion: () => Promise<T>): Promise<T> {
  const payload = await obtenerPayloadDeTest();
  const hooks = payload.collections["sitios"].config.hooks.beforeOperation;
  const copia = [...hooks];
  const indice = hooks.indexOf(hook);
  if (indice < 0) throw new Error("El hook no está en beforeOperation de sitios");
  hooks.splice(indice, 1);
  try {
    return await accion();
  } finally {
    hooks.splice(0, hooks.length, ...copia);
  }
}
