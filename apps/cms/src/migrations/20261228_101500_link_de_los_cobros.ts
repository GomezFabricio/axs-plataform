import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * El link de un cobro único (tarea 15 del proyecto de suscripciones y cobros, D58, D80): dos columnas de texto opcionales en `cobros`,
 * `id_del_link` (el id de la preferencia de Checkout Pro) y `url_de_pago` (el link que abre quien paga). El cobro del diseño o de un
 * extra se confirma `pendiente` sin ellas, se llama a Mercado Pago fuera de la transacción y al volver se completan: un cobro por
 * Mercado Pago sin `id_del_link` es un link pedido que no volvió (un corte), y se completa con la misma clave de idempotencia. Sin valor
 * por defecto: los cobros que ya existen quedan con las dos nulas y no cambian.
 *
 * Las sentencias las generó `payload migrate:create link_de_los_cobros` (Payload 3.93.0) contra una base `axs_verif_*` con todas las
 * anteriores aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con
 * `import type`, se quitaron los parámetros sin uso, `down()` empieza con las comprobaciones, y el nombre va después de
 * `20261228_081500_datos_del_pagador` (el CLI le puso la fecha de la corrida). Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta las dos columnas y con ellas lo que tengan: se niega, antes de tocar nada, si algún cobro tiene alguno de los dos datos
 * (`comprobarQueNingunCobroTengaLink`, D52), con el mensaje de la tabla del plan. Vacío y nulo no cuentan. Es la última registrada, así
 * que es la primera que baja: corre antes la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca
 * personal), que trae la suya en primer lugar.
 *
 * Las columnas viven en la tabla que crea `20261228_041500_suscripciones_y_cobros`: esa migración, al bajar, la suelta, y al volver a
 * subir la crea sin ellas. Por eso esta baja antes y sube después en todo test que baje y suba aquella.
 */

/**
 * Lanza, sin cambiar nada, si algún cobro tiene el id de su link o su dirección de pago: soltar las columnas los perdería, y sin ellos
 * un link pedido no se distingue de uno que ya volvió. Si las columnas ya no están no hay nada que mirar.
 */
export async function comprobarQueNingunCobroTengaLink(db: MigrateDownArgs['db']): Promise<void> {
  if (!(await existeLaColumna(db, 'cobros', 'id_del_link'))) return
  const { rows } = await db.execute(sql`
    SELECT count(*)::int AS total FROM "cobros"
    WHERE btrim(COALESCE("id_del_link", '')) <> '' OR btrim(COALESCE("url_de_pago", '')) <> ''`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  throw new Error('No se puede revertir el link de los cobros: la tabla «cobros» tiene datos. Revertir borraría cobros o registros.')
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cobros" ADD COLUMN "id_del_link" varchar;
  ALTER TABLE "cobros" ADD COLUMN "url_de_pago" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunCobroTengaLink(db)
  await db.execute(sql`
   ALTER TABLE "cobros" DROP COLUMN "id_del_link";
  ALTER TABLE "cobros" DROP COLUMN "url_de_pago";`)
}
