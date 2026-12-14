import pg from "pg";

/**
 * Quién maneja una base, según `payload_migrations`: el único lector de esa tabla para los comandos de
 * servidor (`permisos:adoptar` y `permisos:quitar-modelo-anterior`). `push` deja una fila `dev` con
 * `batch` -1 (@payloadcms/drizzle/dist/utilities/pushDevSchema.js:62-80); cada migración aplicada deja
 * una con `batch` positivo. Si hay migraciones aplicadas, la maneja la migración aunque además tenga la
 * fila de `push`. Se lee con `pg`, sin arrancar Payload: arrancarlo fuera de producción ya hace `push`.
 */
export type ManejoDeLaBase =
  | { quien: "sin registro" }
  | { quien: "migraciones"; aplicadas: number }
  | { quien: "push" }
  | { quien: "sin marca" };

/** Lee quién maneja la base con una conexión ya abierta (por ejemplo, dentro de una transacción). */
export async function leerManejoDeLaBase(cliente: pg.ClientBase): Promise<ManejoDeLaBase> {
  const tabla = await cliente.query(`SELECT to_regclass('public.payload_migrations') AS tabla`);
  if (tabla.rows[0]?.["tabla"] === null) return { quien: "sin registro" };
  const { rows } = await cliente.query(`
    SELECT count(*) FILTER (WHERE batch > 0)::int AS migraciones, count(*) FILTER (WHERE batch = -1)::int AS push
    FROM payload_migrations`);
  const aplicadas = Number(rows[0]?.["migraciones"]);
  if (aplicadas > 0) return { quien: "migraciones", aplicadas };
  return Number(rows[0]?.["push"]) > 0 ? { quien: "push" } : { quien: "sin marca" };
}

/** Lo mismo, abriendo y cerrando su propia conexión a esa URL. */
export async function manejoDeLaBase(url: string): Promise<ManejoDeLaBase> {
  const cliente = new pg.Client({ connectionString: url });
  await cliente.connect();
  try {
    return await leerManejoDeLaBase(cliente);
  } finally {
    await cliente.end();
  }
}

/**
 * Si Payload va a hacer `push` al arrancar con este entorno: la misma condición que
 * `payload.config.ts:45` (`push` fuera de `production` y de `test`).
 */
export function pushActivo(entorno: NodeJS.ProcessEnv = process.env): boolean {
  return entorno["NODE_ENV"] !== "production" && entorno["NODE_ENV"] !== "test";
}
