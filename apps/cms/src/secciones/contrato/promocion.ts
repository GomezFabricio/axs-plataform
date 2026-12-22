/**
 * La promoción de un precio y el día en que vence (diseño del molde de perfumerías, sección 4). Vive aparte de
 * `comunes.ts` y de `bandera.ts` porque las dos lo usan y `bandera.ts` importa `comunes.ts`.
 *
 * El día vale hasta que termina en hora de Argentina (DP16): `America/Argentina/Buenos_Aires` es UTC-3 todo el año,
 * sin horario de verano, así que ese día termina a las 03:00 UTC del siguiente. La bandera y la promoción usan el mismo
 * cálculo, `finDelDia`.
 *
 * Cómo guarda Payload una fecha de solo día: el selector del panel la fija a las 12:00 UTC de ese día y una fecha
 * mandada por la API como `2026-12-14` queda a las 00:00 UTC. En los dos casos el día elegido es la fecha UTC del valor
 * guardado, que es lo único que se lee de él (D41).
 */
const HORAS_DE_ARGENTINA_RESPECTO_DE_UTC = 3;

/** El instante en que termina el día de `valor` (la medianoche de Argentina que lo cierra), o `null` si no se lee. */
export function finDelDia(valor: string): number | null {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return null;
  return Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate() + 1, HORAS_DE_ARGENTINA_RESPECTO_DE_UTC);
}

/** El día elegido, como `AAAA-MM-DD` (la fecha UTC del valor guardado), o `null` si no se lee. Es lo que lleva el contrato. */
export function diaDeCalendario(valor: string): string | null {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return null;
  const parte = (numero: number, largo: number) => String(numero).padStart(largo, "0");
  return `${parte(fecha.getUTCFullYear(), 4)}-${parte(fecha.getUTCMonth() + 1, 2)}-${parte(fecha.getUTCDate(), 2)}`;
}

/**
 * ¿La promoción vale ahora? Sin monto de promoción no hay promoción. Sin fecha vale hasta que el cliente la quite. Una
 * fecha que no se puede leer no la deja puesta (falla cerrado: la regla de forma ya impide guardarla, así que solo
 * llegaría de un dato dañado).
 */
export function promocionVigente(
  precio: { promocional?: number | null; promocionHasta?: string | null },
  ahora: Date,
): boolean {
  if (precio.promocional === null || precio.promocional === undefined) return false;
  if (!precio.promocionHasta) return true;
  const fin = finDelDia(precio.promocionHasta);
  return fin !== null && ahora.getTime() < fin;
}
