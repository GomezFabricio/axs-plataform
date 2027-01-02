import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";
import { createLocalReq } from "payload";
import type { Payload } from "payload";
import { migrations } from "@/migrations";

/** Una migración tal como la registra `src/migrations/index.ts`. */
export type MigracionRegistrada = (typeof migrations)[number];

function indiceDe(sufijo: string): number {
  const indice = migrations.findIndex((migracion) => migracion.name.endsWith(sufijo));
  if (indice === -1) throw new Error(`No hay ninguna migración que termine en ${sufijo}`);
  return indice;
}

/**
 * Las migraciones registradas desde la que termina en `desde` hasta la que termina en `hasta`, las
 * dos incluidas y en el orden en que se aplican. Un cambio prueba solo su tramo: si fuera hasta el
 * final, revertiría y aplicaría también las migraciones de los cambios que vinieron después.
 */
export function migracionesEntre(desde: string, hasta: string): MigracionRegistrada[] {
  const inicio = indiceDe(desde);
  const fin = indiceDe(hasta);
  if (fin < inicio) throw new Error(`La migración que termina en ${hasta} va antes que la que termina en ${desde}`);
  return migrations.slice(inicio, fin + 1);
}

/** La migración de un tramo que termina en `sufijo`. */
export function migracionDelTramo(tramo: readonly MigracionRegistrada[], sufijo: string): MigracionRegistrada {
  const migracion = tramo.find((candidata) => candidata.name.endsWith(sufijo));
  if (!migracion) throw new Error(`No hay ninguna migración del tramo que termine en ${sufijo}`);
  return migracion;
}

/** Lo que Payload le pasa a `up` y `down` al correr una migración, armado sobre la instancia de test. */
export async function argumentosDeMigracion(payload: Payload): Promise<MigrateUpArgs & MigrateDownArgs> {
  const req = await createLocalReq({}, payload);
  return { db: payload.db.drizzle, payload, req } as unknown as MigrateUpArgs & MigrateDownArgs;
}

/** El código de Postgres de un error, venga suelto o envuelto por drizzle o por Payload. */
function codigoDePostgres(error: unknown): string | undefined {
  for (let actual = error; typeof actual === "object" && actual !== null; actual = (actual as { cause?: unknown }).cause) {
    const codigo = (actual as { code?: unknown }).code;
    if (typeof codigo === "string") return codigo;
  }
  return undefined;
}

/**
 * Corre la limpieza del `finally` de un test de vuelta atrás. Si la vuelta atrás no se negó (la regla que el test fija está
 * rota), la tabla que la limpieza toca ya no existe y Postgres responde 42P01: ese error taparía el fallo de verdad del test,
 * así que se descarta y queda el del test. Cualquier otro error de la limpieza sale.
 */
export async function limpiarSinTaparElFallo(limpieza: () => Promise<unknown>): Promise<void> {
  try {
    await limpieza();
  } catch (error) {
    if (codigoDePostgres(error) !== "42P01") throw error;
  }
}

/**
 * Las últimas registradas: las dos del molde de comercios (`_comercios_valores` y `_comercios_columnas`) y la de los textos de la maqueta
 * del sitio de Axs (`_axs_garantia_y_cierres`, D3 del cierre). Suman valores a los tipos del molde, de los rubros y de los grupos de
 * filtros, y columnas a los productos, a los parámetros, a los rubros, a los planes y a «A medida» de Axs, que muchas de antes rearman o
 * sueltan sin ellos al bajar: un test que baja y vuelve a subir una de antes las baja primero (la más nueva primero) y las sube al final,
 * como lo haría Payload con todo el lote.
 */
export const LAS_ULTIMAS = migracionesEntre("_comercios_valores", "_axs_garantia_y_cierres");

export async function bajarLasUltimas(argumentos: MigrateUpArgs & MigrateDownArgs): Promise<void> {
  for (const migracion of [...LAS_ULTIMAS].reverse()) await migracion.down(argumentos);
}

export async function subirLasUltimas(argumentos: MigrateUpArgs & MigrateDownArgs): Promise<void> {
  for (const migracion of LAS_ULTIMAS) await migracion.up(argumentos);
}
