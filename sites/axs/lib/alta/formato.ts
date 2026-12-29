/** Cómo se escriben los montos y las fechas del alta (es-AR, hora de Argentina). */

const EN_PESOS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0, maximumFractionDigits: 0 });

/** Un monto en pesos, sin centavos: `$ 18.000`. */
export function enPesos(monto: number): string {
  return EN_PESOS.format(monto);
}

const FECHA_Y_HORA = new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeStyle: "short", hourCycle: "h23", timeZone: "America/Argentina/Buenos_Aires" });

/** Una fecha y hora de las que manda el CMS (ISO), en la hora de Argentina: `12 de enero de 2027, 12:00`. Un valor que no es una fecha vuelve tal cual. */
export function fechaYHora(iso: string): string {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? iso : FECHA_Y_HORA.format(fecha);
}

/** Cuánto se ahorra pagando un año por adelantado respecto de doce meses al precio mensual de lista. Nunca negativo. */
export function ahorroDelAnual(mensual: number, anual: number): number {
  return Math.max(0, mensual * 12 - anual);
}
