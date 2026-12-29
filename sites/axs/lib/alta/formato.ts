/** Cómo se escriben los montos y las fechas del alta (es-AR, hora de Argentina). */

const EN_PESOS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0, maximumFractionDigits: 0 });

/** Un monto en pesos, sin centavos: `$ 18.000`. */
export function enPesos(monto: number): string {
  return EN_PESOS.format(monto);
}

const PARTES_DE_LA_FECHA = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Argentina/Buenos_Aires",
});

/**
 * Una fecha y hora de las que manda el CMS (ISO), en la hora de Argentina: `17 de enero de 2027, 09:00`. Se arma con las partes y no con
 * `dateStyle`/`timeStyle`: cada motor de `Intl` (el de Node y el de cada navegador) une la fecha con la hora a su manera, y esta página se
 * dibuja en el servidor y en el navegador, que tienen que escribir lo mismo. Un valor que no es una fecha vuelve tal cual.
 */
export function fechaYHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  const partes = Object.fromEntries(PARTES_DE_LA_FECHA.formatToParts(fecha).map(({ type, value }) => [type, value]));
  return `${partes["day"]} de ${partes["month"]} de ${partes["year"]}, ${partes["hour"]}:${partes["minute"]}`;
}

/** Cuánto se ahorra pagando un año por adelantado respecto de doce meses al precio mensual de lista. Nunca negativo. */
export function ahorroDelAnual(mensual: number, anual: number): number {
  return Math.max(0, mensual * 12 - anual);
}
