import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * El diseño empezado (ronda 1 de la tarea 21 del proyecto de suscripciones y cobros, D14, D87): una columna `diseno_empezado_en` en
 * `suscripciones`, que dice desde cuándo Axs trabaja en el diseño de un sitio a medida. Desde entonces el arrepentimiento ya no devuelve el
 * diseño (sección 14). La escribe solo `marcarElDisenoEmpezado`, con `cobros.administrar`. Vacía por defecto: las suscripciones que ya
 * existen no tienen el diseño empezado.
 *
 * La sentencia es la que genera `payload migrate:create` (Payload 3.93.0) para un `date` sin valor por defecto (la misma forma que
 * `suscripciones.terminada_en`), y su `.json` es el de la migración anterior con esa columna agregada a `suscripciones`, con su `id` nuevo
 * (el `prevId` queda en ceros, como en todas). El nombre va después de `20261228_161500_intentos_de_cancelar`. Sin identificadores de 64
 * caracteres o más.
 *
 * `down()` suelta la columna y con ella la fecha: se niega, antes de tocar nada, si alguna suscripción la tiene
 * (`comprobarQueNingunaSuscripcionTengaElDisenoEmpezado`, D52), porque al volver a subir un arrepentimiento devolvería un diseño que Axs ya
 * empezó. Es la última registrada, así que es la primera que baja: corre antes la comprobación de toda la tanda
 * (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal), que trae la suya en primer lugar.
 *
 * La columna vive en la tabla que crea `20261228_041500_suscripciones_y_cobros`: esa migración, al bajar, la suelta, y al volver a subir
 * la crea sin ella. Por eso esta baja antes y sube después en todo test que baje y suba aquella.
 */

/** Lanza, sin cambiar nada, si alguna suscripción tiene el diseño empezado: soltar la columna perdería la fecha. Sin la columna, nada. */
export async function comprobarQueNingunaSuscripcionTengaElDisenoEmpezado(db: MigrateDownArgs['db']): Promise<void> {
  if (!(await existeLaColumna(db, 'suscripciones', 'diseno_empezado_en'))) return
  const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM "suscripciones" WHERE "diseno_empezado_en" IS NOT NULL`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  throw new Error('No se puede revertir el diseño empezado: la tabla «suscripciones» tiene datos. Revertir borraría cobros o registros.')
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "suscripciones" ADD COLUMN "diseno_empezado_en" timestamp(3) with time zone;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunaSuscripcionTengaElDisenoEmpezado(db)
  await db.execute(sql`
   ALTER TABLE "suscripciones" DROP COLUMN "diseno_empezado_en";`)
}
