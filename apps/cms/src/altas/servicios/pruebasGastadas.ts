import { MAXIMO_DEL_DESAFIO_MS } from "../dominio/desafio";

/**
 * Las pruebas de trabajo que ya se gastaron en este proceso (diseño del alta con vista previa, sección 7; D60). Una prueba vale **una
 * vez**, sea para crear un alta, dejar una consulta o reabrir una vista previa. Crear y consultar la dejan además en la base
 * (`huellaDelDesafio` única de `altas`); reabrir no escribe esa huella, y sin esta memoria una prueba que reabrió una vista previa
 * serviría después para crear otra, y una resuelta una vez reabriría todas las vistas previas de un bot.
 *
 * Se guardan por su huella (`huellaDelDesafio`, el SHA-256 del desafío) hasta que el desafío deja de valer (2 horas), y solo en memoria,
 * como el limitador: reiniciar el proceso las olvida, y el desafío vence igual (D78). El estado vive en `globalThis` porque Next arma cada
 * ruta con su propia copia de los módulos (D86).
 */
const CLAVE_DE_LAS_PRUEBAS_GASTADAS = Symbol.for("axs.altas.pruebasDeReapertura");

function gastadas(ahora: Date): Map<string, number> {
  const global = globalThis as { [CLAVE_DE_LAS_PRUEBAS_GASTADAS]?: Map<string, number> };
  const mapa = (global[CLAVE_DE_LAS_PRUEBAS_GASTADAS] ??= new Map());
  // Las que ya no valdrían de todos modos se olvidan.
  for (const [huella, hasta] of mapa) if (hasta <= ahora.getTime()) mapa.delete(huella);
  return mapa;
}

/** ¿Ya se gastó esta prueba en este proceso? No la gasta. */
export function pruebaYaGastada(huella: string, ahora: Date): boolean {
  return gastadas(ahora).has(huella);
}

/** Gasta la prueba y devuelve si era nueva: `false` si ya estaba gastada (quien llama la rechaza). */
export function gastarLaPruebaEnMemoria(huella: string, ahora: Date): boolean {
  const mapa = gastadas(ahora);
  if (mapa.has(huella)) return false;
  mapa.set(huella, ahora.getTime() + MAXIMO_DEL_DESAFIO_MS);
  return true;
}
