import { sql } from "@payloadcms/db-postgres";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { commitTransaction, createLocalReq, initTransaction, killTransaction } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";

/** Cómo se toma el candado. Sin opciones, espera lo que haga falta (lo de siempre). */
export interface OpcionesDelCandado {
  /**
   * Hasta cuántos milisegundos espera el candado (`lock_timeout` de la transacción, solo mientras lo espera). Pasado ese tiempo
   * Postgres corta con el error `55P03` y `conCandado` deshace la transacción. Lo usa el alta, que no puede dejar una conexión del
   * pool esperando sin límite a otro proceso (D64).
   */
  esperaMaximaMs?: number;
}

/** El código de Postgres de «no pude tomar el candado a tiempo» (`lock_not_available`), el de un `lock_timeout` vencido. */
export const CODIGO_DE_CANDADO_NO_DISPONIBLE = "55P03";

/**
 * El candado de cobros (DP6 con el G7 del preflight; D29, D49): lo que se hace sobre una suscripción o un cobro único se hace de a uno.
 * Un pago y el cambio de su débito llegan casi juntos, y la conciliación puede procesar lo mismo a la vez: sin candado, los dos leerían
 * `aprobadoEn` vacío y extenderían dos veces.
 *
 * `conCandado` abre una transacción en una petición propia (que opera como el actor de sistema), toma `pg_advisory_xact_lock` sobre
 * la referencia **con la conexión de esa transacción** y corre `fn(req)`: todo lo que `fn` escribe con esa `req` va en la misma
 * transacción, y el candado se suelta solo cuando se confirma o se deshace. Tomarlo con `payload.db.drizzle`, que es el pool, lo
 * confirmaría en el momento y no trabaría nada (G7).
 *
 * **Nunca se llama al proveedor dentro de `fn`** (D49): se consulta antes, afuera, y adentro se relee lo guardado.
 *
 * La referencia es la de la suscripción, o la del cobro único si no tiene una. Otras claves (por ejemplo `aviso:<id>`) sirven para lo
 * que no tiene una referencia, mientras no se crucen con una de 24 caracteres al azar.
 */
export async function conCandado<T>(
  payload: Payload,
  referencia: string,
  fn: (req: PayloadRequest) => Promise<T>,
  opciones?: OpcionesDelCandado,
): Promise<T> {
  const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  if (!(await initTransaction(req))) throw new Error("El candado de cobros necesita una transacción propia.");
  try {
    await tomarOtroCandado(req, referencia, opciones?.esperaMaximaMs);

    const resultado = await fn(req);
    // Un error de una operación anidada que alguien atrapó ya cerró la transacción (y las escrituras que siguieron corrieron fuera de
    // ella): no se confirma nada como si estuviera todo.
    if (req.transactionID === undefined) throw new Error("La transacción del candado de cobros se cerró antes de terminar.");
    await commitTransaction(req);
    return resultado;
  } catch (error) {
    await killTransaction(req);
    throw error;
  }
}

/**
 * Toma un candado más dentro de la transacción de `req` (la de un `conCandado`), hasta que esa transacción termine. Quien toma dos los
 * toma siempre en el mismo orden (primero el de la suscripción o el cobro, después el del aviso), y quien toma solo el segundo nunca
 * espera al primero: no hay espera circular.
 */
export async function tomarOtroCandado(req: PayloadRequest, clave: string, esperaMaximaMs?: number): Promise<void> {
  // Sin la sesión de la transacción, el adaptador caería en silencio al pool: el candado no trabaría nada.
  const sesion = req.transactionID === undefined ? undefined : (req.payload.db as unknown as PostgresAdapter).sessions[String(await req.transactionID)];
  if (sesion === undefined) throw new Error("La transacción del candado de cobros no tiene sesión.");
  if (esperaMaximaMs === undefined) {
    await sesion.db.execute(sql`select pg_advisory_xact_lock(hashtext(${clave}))`);
    return;
  }
  // Con espera máxima: el `lock_timeout` vale solo mientras se espera este candado y se devuelve a lo que tenía, así lo que siga en la
  // transacción no corta por un tiempo que no eligió. Si vence, la transacción queda abortada y quien llama la deshace.
  const previo = (await sesion.db.execute(sql`select current_setting('lock_timeout') as valor`)).rows[0]?.["valor"];
  await sesion.db.execute(sql`select set_config('lock_timeout', ${`${Math.max(1, Math.floor(esperaMaximaMs))}ms`}, true)`);
  await sesion.db.execute(sql`select pg_advisory_xact_lock(hashtext(${clave}))`);
  await sesion.db.execute(sql`select set_config('lock_timeout', ${typeof previo === "string" ? previo : "0"}, true)`);
}

/**
 * El candado de toda una corrida de un comando (`cobros:conciliar`, `altas:avanzar`; D72): `pg_try_advisory_lock` de sesión, en una conexión
 * propia del pool que se queda con él de punta a punta, **fuera de toda transacción** (ninguna transacción espera al proveedor, D49). Si otra
 * corrida con la misma `clave` lo tiene, no corre `fn` y devuelve `{ tomado: false }`. Lo suelta al terminar, también si `fn` falla; si el
 * proceso muere, Postgres lo suelta con la conexión.
 *
 * Se toma con la forma de dos claves (`pg_try_advisory_lock(hashtext('cobros'), hashtext(clave))`), que en Postgres es otro espacio que el de
 * una sola clave de `conCandado`: ninguna referencia puede chocar con él. Los candados de lo que cada corrida toca siguen siendo aparte: este
 * solo evita dos corridas a la vez.
 */
export async function conCandadoDeLaCorrida<T>(payload: Payload, clave: string, fn: () => Promise<T>): Promise<{ tomado: true; resultado: T } | { tomado: false }> {
  const cliente = await (payload.db as unknown as PostgresAdapter).pool.connect();
  let romperLaConexion = false;
  try {
    const { rows } = await cliente.query<{ tomado: boolean }>("select pg_try_advisory_lock(hashtext('cobros'), hashtext($1)) as tomado", [clave]);
    if (rows[0]?.tomado !== true) return { tomado: false };
    try {
      return { tomado: true, resultado: await fn() };
    } finally {
      try {
        await cliente.query("select pg_advisory_unlock(hashtext('cobros'), hashtext($1))", [clave]);
      } catch {
        // Sin poder soltarlo, la conexión se cierra en vez de volver al pool: Postgres lo suelta con ella.
        romperLaConexion = true;
      }
    }
  } finally {
    cliente.release(romperLaConexion);
  }
}

/**
 * La clave del candado de una lista de precios: la toman `cobros:avanzar` al escribir el primer aviso de un aumento (`primerAvisoEn`) y
 * los hooks que juzgan si una lista se puede editar o borrar (arrastre de la tarea 4). Así una edición de precios que corre a la vez que
 * el aviso no se confirma después de mandado el correo con los precios de antes: o la edición termina primero y el aviso lee los precios
 * nuevos, o el aviso marca la lista primero y la edición la encuentra avisada.
 */
export function claveDelCandadoDeUnaLista(id: number | string): string {
  return `lista:${id}`;
}
