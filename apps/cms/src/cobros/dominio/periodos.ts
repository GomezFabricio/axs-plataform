import type { Periodicidad } from "@axs/cms-client/claves";

/**
 * Los días y los meses se cuentan en el calendario de Argentina (D50), que es UTC-3 todo el año (no tiene horario de verano).
 * Un instante se lleva a la hora de Argentina restándole tres horas, se calcula con los campos UTC de ese corrimiento y se
 * devuelve al instante real. Nada acá lee la zona del servidor.
 *
 * Es para los instantes (`pagadoHasta`, el arrepentimiento). Un campo de solo fecha (el vencimiento de un cupón, una lista
 * de precios) se lee con `finDelDia` de `secciones/contrato/promocion.ts`, que mira el día UTC del valor guardado.
 */
const MS_DE_UNA_HORA = 3_600_000;
const MS_DE_UN_DIA = 24 * MS_DE_UNA_HORA;
const CORRIMIENTO_DE_ARGENTINA_MS = 3 * MS_DE_UNA_HORA;

const MESES_DE_CADA_PERIODICIDAD = { mensual: 1, anual: 12 } as const satisfies Record<Periodicidad, number>;

/** El día de Argentina de un instante, `AAAA-MM-DD`: es `diaDeHoyEnArgentina`, el mismo cálculo que usa el contrato de los sitios (L11). */
export { diaDeHoyEnArgentina as diaArgentino } from "@axs/cms-client";

function comprobarInstante(instante: Date): void {
  if (Number.isNaN(instante.getTime())) throw new RangeError("El instante no es una fecha.");
}

/** El último instante (las 23:59:59,999 de Argentina) del día de Argentina del instante. */
export function finDelDiaArgentino(instante: Date): Date {
  comprobarInstante(instante);
  const local = new Date(instante.getTime() - CORRIMIENTO_DE_ARGENTINA_MS);
  const medianocheSiguiente = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1);
  return new Date(medianocheSiguiente + CORRIMIENTO_DE_ARGENTINA_MS - 1);
}

/** El instante `dias` días de 24 horas después. Argentina no cambia de hora, así que la hora de Argentina se conserva. */
export function sumarDias(desde: Date, dias: number): Date {
  comprobarInstante(desde);
  if (!Number.isInteger(dias)) throw new RangeError(`Los días son un entero, no ${dias}.`);
  return new Date(desde.getTime() + dias * MS_DE_UN_DIA);
}

function diasDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
}

/**
 * Un período después, en el calendario de Argentina y con su hora: el mismo día del mes que viene (o el último, si el mes
 * que viene es más corto) a la misma hora de Argentina. El 31 de enero más un mes es el 28 de febrero (29 en 2028); el 30 de
 * abril a las 22:00 de Argentina, el 30 de mayo a las 22:00 (en UTC son el 1 y el 31 de mayo a la 01:00).
 */
export function sumarPeriodo(desde: Date, periodicidad: Periodicidad): Date {
  comprobarInstante(desde);
  const local = new Date(desde.getTime() - CORRIMIENTO_DE_ARGENTINA_MS);
  const mesesDesdeElAnioCero = local.getUTCFullYear() * 12 + local.getUTCMonth() + MESES_DE_CADA_PERIODICIDAD[periodicidad];
  const anio = Math.floor(mesesDesdeElAnioCero / 12);
  const mes = mesesDesdeElAnioCero % 12;
  const dia = Math.min(local.getUTCDate(), diasDelMes(anio, mes));
  const nuevoLocal = Date.UTC(
    anio,
    mes,
    dia,
    local.getUTCHours(),
    local.getUTCMinutes(),
    local.getUTCSeconds(),
    local.getUTCMilliseconds(),
  );
  return new Date(nuevoLocal + CORRIMIENTO_DE_ARGENTINA_MS);
}
