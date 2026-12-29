import { MAXIMO_DEL_DESAFIO_MS } from "../dominio/desafio";

/**
 * Las pruebas de trabajo que se están usando o ya se usaron en este proceso (diseño del alta con vista previa, sección 7; D60). Una
 * prueba vale **una vez**, sea para crear un alta, dejar una consulta o reabrir una vista previa. Crear y consultar la dejan además en la
 * base (`huellaDelDesafio` única de `altas`); reabrir no escribe esa huella, y sin esta memoria una prueba que reabrió una vista previa
 * serviría después para crear otra, y una resuelta una vez reabriría todas las vistas previas de un bot.
 *
 * **Reservar es un solo paso síncrono** (mirar y marcar, sin ningún `await` en el medio): dentro de un proceso, de dos pedidos a la vez
 * con la misma prueba uno la reserva y el otro no. Quien reserva hace lo suyo y después la **confirma** (queda gastada) si lo confirmó, o
 * la **suelta** si lo rechazaron, falló o se deshizo: así una prueba rechazada por un tope sigue valiendo una vez. La base no alcanza para
 * esto: lo que otro pedido está escribiendo todavía no se ve.
 *
 * Se guardan por su huella (`huellaDelDesafio`, el SHA-256 del desafío) hasta que el desafío deja de valer (2 horas), y solo en memoria,
 * como el limitador: reiniciar el proceso las olvida y dos procesos no se ven entre sí (D78). El estado vive en `globalThis` porque Next
 * arma cada ruta con su propia copia de los módulos (D86).
 */
const CLAVE_DE_LAS_PRUEBAS_GASTADAS = Symbol.for("axs.altas.pruebasDeReapertura");

interface Marca {
  estado: "reservada" | "gastada";
  /** Hasta cuándo se acuerda de ella, en milisegundos: pasado el vencimiento del desafío ya no valdría de todos modos. */
  hasta: number;
}

function marcas(ahora: Date): Map<string, Marca> {
  const global = globalThis as { [CLAVE_DE_LAS_PRUEBAS_GASTADAS]?: Map<string, Marca> };
  const mapa = (global[CLAVE_DE_LAS_PRUEBAS_GASTADAS] ??= new Map());
  for (const [huella, marca] of mapa) if (marca.hasta <= ahora.getTime()) mapa.delete(huella);
  return mapa;
}

/** Reserva la prueba y devuelve si pudo: `false` si ya está reservada por otro pedido o gastada (quien llama la rechaza). */
export function reservarLaPrueba(huella: string, ahora: Date): boolean {
  const mapa = marcas(ahora);
  if (mapa.has(huella)) return false;
  mapa.set(huella, { estado: "reservada", hasta: ahora.getTime() + MAXIMO_DEL_DESAFIO_MS });
  return true;
}

/** La prueba que se reservó quedó usada: no vuelve a valer para nadie. */
export function confirmarLaPrueba(huella: string, ahora: Date): void {
  marcas(ahora).set(huella, { estado: "gastada", hasta: ahora.getTime() + MAXIMO_DEL_DESAFIO_MS });
}

/** Suelta la reserva de un pedido que no se aceptó: la prueba vuelve a valer. No toca una prueba ya gastada. */
export function soltarLaPrueba(huella: string, ahora: Date): void {
  const mapa = marcas(ahora);
  if (mapa.get(huella)?.estado === "reservada") mapa.delete(huella);
}
