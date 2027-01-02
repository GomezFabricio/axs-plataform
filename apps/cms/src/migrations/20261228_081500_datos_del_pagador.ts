import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * Los datos del pagador de una suscripción (tarea 14 del proyecto de suscripciones y cobros, D79): dos columnas de texto opcionales en
 * `suscripciones`, `correo_del_pagador` y `url_de_retorno`. Las escribe `iniciarSuscripcion` con lo que llega en el pedido y las lee
 * `pedirDebito`: así un débito se puede pedir de nuevo con el mismo cuerpo (un corte, la conciliación, la publicación de un sitio a
 * medida, el cambio del medio de pago) sin que haya una persona delante. Sin valor por defecto: las suscripciones que ya existen (las
 * cortesías) quedan con las dos nulas y no cambian.
 *
 * Las sentencias las generó `payload migrate:create datos_del_pagador` (Payload 3.93.0) contra una base `axs_verif_*` con todas las
 * anteriores aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con
 * `import type`, se quitaron los parámetros sin uso, `down()` empieza con las comprobaciones, y el nombre va después de
 * `20261228_061500_cortesia_de_las_clientas` (el CLI le puso la fecha de la corrida). Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta las dos columnas y con ellas lo que tengan: se niega, antes de tocar nada, si alguna suscripción tiene alguno de los
 * dos datos (`comprobarQueNingunaSuscripcionTengaDatosDelPagador`, D52), con el mensaje de la tabla del plan. Vacío y nulo no cuentan. Es la última
 * registrada, así que es la primera que baja: corre antes la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del
 * molde de marca personal), que trae la suya en primer lugar.
 *
 * Las columnas viven en la tabla que crea `20261228_041500_suscripciones_y_cobros`: esa migración, al bajar, la suelta, y al volver a
 * subir la crea sin ellas. Por eso esta baja antes y sube después en todo test que baje y suba aquella.
 */

/**
 * Lanza, sin cambiar nada, si alguna suscripción tiene el correo del pagador o la dirección de vuelta: soltar las columnas los perdería,
 * y sin ellos un débito cortado no se puede volver a pedir. Si las columnas ya no están no hay nada que mirar. El mensaje nunca
 * dice el correo.
 */
export async function comprobarQueNingunaSuscripcionTengaDatosDelPagador(db: MigrateDownArgs['db']): Promise<void> {
  if (!(await existeLaColumna(db, 'suscripciones', 'correo_del_pagador'))) return
  const { rows } = await db.execute(sql`
    SELECT count(*)::int AS total FROM "suscripciones"
    WHERE btrim(COALESCE("correo_del_pagador", '')) <> '' OR btrim(COALESCE("url_de_retorno", '')) <> ''`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  throw new Error(
    'No se puede revertir los datos del pagador: la tabla «suscripciones» tiene datos. Revertir borraría cobros o registros.',
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "suscripciones" ADD COLUMN "correo_del_pagador" varchar;
  ALTER TABLE "suscripciones" ADD COLUMN "url_de_retorno" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunaSuscripcionTengaDatosDelPagador(db)
  await db.execute(sql`
   ALTER TABLE "suscripciones" DROP COLUMN "correo_del_pagador";
  ALTER TABLE "suscripciones" DROP COLUMN "url_de_retorno";`)
}
