import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * Los intentos de cancelar (tarea 19 del proyecto de suscripciones y cobros, D47): una columna `intentos_de_cancelar` en
 * `suscripciones_debitos`, que cuenta cuántas veces la conciliación le pidió a Mercado Pago cancelar un débito `cancelando` sin que
 * entrara. Con cinco, la conciliación abre `cancelacionQueNoEntra` (sección 10). Vacía por defecto: los débitos que ya existen no llevan
 * ningún intento y la cuenta empieza en la próxima corrida.
 *
 * La sentencia es la que genera `payload migrate:create` (Payload 3.93.0) para un `number` sin valor por defecto dentro de un `array` (la
 * misma forma que `suscripciones_debitos.intento`, sin el `NOT NULL`), y su `.json` es el de la migración anterior con esa columna
 * agregada a `suscripciones_debitos`, con su `id` nuevo (el `prevId` queda en ceros, como en todas). El nombre va después de
 * `20261228_141500_avisos_que_no_salieron`. Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta la columna y con ella la cuenta: se niega, antes de tocar nada, si algún débito lleva alguna cancelación que no entró
 * (`comprobarQueNingunDebitoTengaCancelacionesQueNoEntraron`, D52), porque al volver a subir la cuenta empezaría de cero y la revisión de
 * los cinco intentos llegaría tarde. Es la última registrada, así que es la primera que baja: corre antes la comprobación de toda la
 * tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal), que trae la suya en primer lugar.
 *
 * La columna vive en la tabla que crea `20261228_041500_suscripciones_y_cobros`: esa migración, al bajar, la suelta, y al volver a subir
 * la crea sin ella. Por eso esta baja antes y sube después en todo test que baje y suba aquella.
 */

/**
 * Lanza, sin cambiar nada, si algún débito lleva cancelaciones que no entraron (un número distinto de cero): soltar la columna perdería la
 * cuenta. Si la columna ya no está no hay nada que mirar.
 */
export async function comprobarQueNingunDebitoTengaCancelacionesQueNoEntraron(db: MigrateDownArgs['db']): Promise<void> {
  if (!(await existeLaColumna(db, 'suscripciones_debitos', 'intentos_de_cancelar'))) return
  const { rows } = await db.execute(
    sql`SELECT count(*)::int AS total FROM "suscripciones_debitos" WHERE COALESCE("intentos_de_cancelar", 0) <> 0`,
  )
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  throw new Error(
    'No se puede revertir los intentos de cancelar: la tabla «suscripciones_debitos» tiene datos. Revertir borraría cobros o registros.',
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "suscripciones_debitos" ADD COLUMN "intentos_de_cancelar" numeric;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunDebitoTengaCancelacionesQueNoEntraron(db)
  await db.execute(sql`
   ALTER TABLE "suscripciones_debitos" DROP COLUMN "intentos_de_cancelar";`)
}
