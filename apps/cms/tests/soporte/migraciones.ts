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
