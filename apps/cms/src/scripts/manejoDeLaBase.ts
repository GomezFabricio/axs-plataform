import pg from "pg";

/**
 * Quién maneja una base, según `payload_migrations`: el único lector de esa tabla para los comandos de
 * servidor (`permisos:adoptar`, `permisos:clave-provisoria` y `permisos:quitar-modelo-anterior`).
 * `push` deja una fila `dev` con `batch` -1 (@payloadcms/drizzle/dist/utilities/pushDevSchema.js:62-80);
 * cada migración aplicada deja una con `batch` positivo. Si hay migraciones aplicadas, la maneja la
 * migración aunque además tenga la fila de `push`. Se lee con `pg`, sin arrancar Payload: arrancarlo
 * fuera de producción ya hace `push`.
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

/**
 * Por qué no arrancar Payload con esta base, o `null` si se puede. Se decide antes de arrancarlo, con
 * `pg`: fuera de producción Payload hace `push` al conectarse, y en una base que manejan las migraciones
 * eso le aplica el esquema de desarrollo y le deja la fila `dev` de `push`, con la que `payload migrate`
 * se detiene a preguntar ("It looks like you've run Payload in dev mode ... data loss will occur"). Así:
 * - sin `payload_migrations`: no se arranca nunca. No es una base de este CMS ya armada (las dos formas
 *   la crean), y ninguna persona puede estar ahí;
 * - con migraciones aplicadas, o con la tabla vacía (no se sabe quién la maneja), solo con `push`
 *   apagado (`NODE_ENV=production`);
 * - una base de `push` sigue como siempre.
 *
 * `conProduccion` es la línea del comando que se está corriendo, con `NODE_ENV=production`: el mensaje
 * la muestra tal cual para volver a correrlo.
 */
export function motivoParaNoArrancar(manejo: ManejoDeLaBase, conProduccion: string): string | null {
  switch (manejo.quien) {
    case "push":
      return null;
    case "sin registro":
      return "Esta base no tiene la tabla payload_migrations: no es una base de este CMS ya armada (ni por push ni por las migraciones). No se cambió nada.";
    case "migraciones":
      if (!pushActivo()) return null;
      return [
        `Esta base la manejan las migraciones (tiene ${manejo.aplicadas} aplicada${manejo.aplicadas === 1 ? "" : "s"}). Sin NODE_ENV=production, Payload le haría push del esquema de desarrollo al arrancar y payload migrate dejaría de andar. No se cambió nada.`,
        "Volver a correrlo así, con la misma DATABASE_URI y el mismo PAYLOAD_SECRET:",
        conProduccion,
      ].join("\n");
    case "sin marca":
      if (!pushActivo()) return null;
      return [
        "La tabla payload_migrations de esta base está vacía: no se sabe quién la maneja, y sin NODE_ENV=production Payload le haría push al arrancar. No se cambió nada.",
        "Si la manejan las migraciones, correrlo así, con la misma DATABASE_URI y el mismo PAYLOAD_SECRET:",
        conProduccion,
      ].join("\n");
  }
}
