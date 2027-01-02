import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * Los avisos que no salieron (tarea 18 del proyecto de suscripciones y cobros, ruling de la revisión de la tarea 17): una columna
 * `no_salio` en `avisos_enviados`, verdadera cuando el correo no salió porque el CMS no tenía un adaptador de correo (el puerto devolvió
 * «no salió»). Distingue esa fila de un envío que el adaptador rechazó: la sección 18 no reintenta un envío rechazado, pero uno que nunca
 * se intentó se manda una vez cuando hay adaptador (el aviso de un aumento, D51). Falso por defecto: las filas que ya existen quedan
 * como envíos intentados y no cambian.
 *
 * La sentencia es la que genera `payload migrate:create` (Payload 3.93.0) para un `checkbox` con `defaultValue: false` (la misma forma que
 * `suscripciones_debitos.vigente`), y su `.json` es el de la migración anterior con esa columna agregada a `avisos_enviados`, con su `id`
 * nuevo (el `prevId` queda en ceros, como en todas). El nombre va después de `20261228_121500_resolucion_de_las_transferencias`. Sin identificadores de
 * 64 caracteres o más.
 *
 * `down()` suelta la columna y con ella la marca: se niega, antes de tocar nada, si algún aviso quedó sin salir
 * (`comprobarQueNingunAvisoQuedeSinSalir`, D52), porque sin la marca ese aviso pasaría por rechazado y no se mandaría nunca. Es la
 * última registrada, así que es la primera que baja: corre antes la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91
 * del molde de marca personal), que trae la suya en primer lugar.
 *
 * La columna vive en la tabla que crea `20261228_041500_suscripciones_y_cobros`: esa migración, al bajar, la suelta, y al volver a subir
 * la crea sin ella. Por eso esta baja antes y sube después en todo test que baje y suba aquella.
 */

/**
 * Lanza, sin cambiar nada, si algún aviso enviado quedó marcado como que no salió: soltar la columna lo dejaría como un envío rechazado,
 * que no se reintenta, y su aumento no se aplicaría nunca. Si la columna ya no está no hay nada que mirar.
 */
export async function comprobarQueNingunAvisoQuedeSinSalir(db: MigrateDownArgs['db']): Promise<void> {
  if (!(await existeLaColumna(db, 'avisos_enviados', 'no_salio'))) return
  const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM "avisos_enviados" WHERE "no_salio" IS TRUE`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  throw new Error(
    'No se puede revertir los avisos que no salieron: la tabla «avisos_enviados» tiene datos. Revertir borraría cobros o registros.',
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "avisos_enviados" ADD COLUMN "no_salio" boolean DEFAULT false;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunAvisoQuedeSinSalir(db)
  await db.execute(sql`
   ALTER TABLE "avisos_enviados" DROP COLUMN "no_salio";`)
}
