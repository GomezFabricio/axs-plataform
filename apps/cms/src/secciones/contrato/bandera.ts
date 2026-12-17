import type { Ajustes } from "@axs/cms-client";
import type { Sitio } from "../../payload-types";
import { aAccion } from "./comunes";

/**
 * La bandera vence al terminar el día `venceEl`, en hora de Argentina (DP16): `America/Argentina/Buenos_Aires`
 * es UTC-3 todo el año, sin horario de verano, así que ese día termina a las 03:00 UTC del siguiente.
 *
 * Cómo guarda Payload una fecha de solo día: el selector del panel la fija a las 12:00 UTC de ese día y
 * una fecha mandada por la API como `2026-12-14` queda a las 00:00 UTC. En los dos casos el día elegido es
 * la fecha UTC del valor guardado, que es lo único que se lee de él.
 */
const HORAS_DE_ARGENTINA_RESPECTO_DE_UTC = 3;

/** El instante en que termina el día de `venceEl` (la medianoche de Argentina que lo cierra), o `null` si no se lee. */
function finDelDia(venceEl: string): number | null {
  const fecha = new Date(venceEl);
  if (Number.isNaN(fecha.getTime())) return null;
  return Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate() + 1, HORAS_DE_ARGENTINA_RESPECTO_DE_UTC);
}

/**
 * La bandera que se muestra ahora, o `null` si no hay: sin texto, o vencida. Sin vencimiento se ve
 * siempre. Una fecha que no se puede leer no muestra la bandera (falla cerrado: la regla de forma de
 * cada guardado ya impide guardarla, así que solo llegaría de un dato dañado).
 */
export function banderaVigente(bandera: Sitio["bandera"], ahora: Date): Ajustes["bandera"] {
  const texto = bandera?.texto;
  if (!bandera || !texto?.trim()) return null;
  if (bandera.venceEl) {
    const fin = finDelDia(bandera.venceEl);
    if (fin === null || ahora.getTime() >= fin) return null;
  }
  return { texto, accion: aAccion(bandera.accion) };
}
