/**
 * El `--ahora <ISO>` de los comandos de cobros (DP8): fija el reloj de una corrida para probar fechas a mano. Solo fuera de producción:
 * en producción un reloj inventado movería de verdad el estado de las suscripciones, mandaría correos y aplicaría aumentos. Es aparte del
 * comando, que corre al importarse, para que los tests lo lean sin arrancar Payload.
 */

export const MENSAJE_DE_AHORA_EN_PRODUCCION = "--ahora no se acepta con NODE_ENV=production: en producción la corrida usa el reloj del sistema.";
const MENSAJE_DE_AHORA_SIN_FECHA = "--ahora necesita una fecha ISO, por ejemplo 2027-03-18T00:00:00-03:00.";

/** Lo que viene después de `--ahora` (o de `--ahora=`); `undefined` si no está, y `null` si está sin valor. */
function valorDeAhora(argumentos: readonly string[]): string | null | undefined {
  for (const [indice, argumento] of argumentos.entries()) {
    if (argumento.startsWith("--ahora=")) return argumento.slice("--ahora=".length).trim() || null;
    if (argumento === "--ahora") {
      const valor = argumentos[indice + 1]?.trim();
      return valor && !valor.startsWith("--") ? valor : null;
    }
  }
  return undefined;
}

/**
 * El instante que pide `--ahora`, o `null` si no se pidió (la corrida usa el reloj del sistema). Lanza con `NODE_ENV=production`, y con un
 * `--ahora` sin fecha o con una que no se entiende.
 */
export function ahoraDeLaCorrida(argumentos: readonly string[], entorno: { NODE_ENV?: string | undefined }): Date | null {
  const valor = valorDeAhora(argumentos);
  if (valor === undefined) return null;
  if (entorno.NODE_ENV === "production") throw new Error(MENSAJE_DE_AHORA_EN_PRODUCCION);
  const instante = valor === null ? null : new Date(valor);
  if (instante === null || Number.isNaN(instante.getTime())) throw new Error(MENSAJE_DE_AHORA_SIN_FECHA);
  return instante;
}
