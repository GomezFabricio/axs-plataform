import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * Cómo se resolvió una transferencia (tarea 16 del proyecto de suscripciones y cobros, D81): dos columnas de texto opcionales en el grupo
 * `transferencia` de `cobros`. `transferencia_correo_de_quien_resolvio` es la copia en texto de quién la confirmó o la rechazó:
 * `transferencia_confirmada_por_id` es una clave foránea `ON DELETE set null`, y borrar a la persona la vaciaría (como en
 * `cambios-de-acceso`). `transferencia_motivo_del_rechazo` es lo que Axs le dice al cliente cuando la rechaza. Sin valor por defecto:
 * los cobros que ya existen quedan con las dos nulas y no cambian.
 *
 * Las sentencias las generó `payload migrate:create resolucion_de_las_transferencias` (Payload 3.93.0) contra una base `axs_verif_*` con
 * todas las anteriores aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan
 * con `import type`, se quitaron los parámetros sin uso, `down()` empieza con las comprobaciones, y el nombre va después de
 * `20261228_101500_link_de_los_cobros` (el CLI le puso la fecha de la corrida). Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta las dos columnas y con ellas lo que tengan: se niega, antes de tocar nada, si algún cobro tiene alguno de los dos datos
 * (`comprobarQueNingunaTransferenciaTengaResolucion`, D52), con el mensaje de la tabla del plan. Vacío y nulo no cuentan. Es la última
 * registrada, así que es la primera que baja: corre antes la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del
 * molde de marca personal), que trae la suya en primer lugar.
 *
 * Las columnas viven en la tabla que crea `20261228_041500_suscripciones_y_cobros`: esa migración, al bajar, la suelta, y al volver a
 * subir la crea sin ellas. Por eso esta baja antes y sube después en todo test que baje y suba aquella.
 */

/**
 * Lanza, sin cambiar nada, si algún cobro tiene el correo de quien resolvió su transferencia o el motivo de un rechazo: soltar las
 * columnas los perdería, y sin el correo no se sabe quién movió ese dinero. Si las columnas ya no están no hay nada que mirar.
 */
export async function comprobarQueNingunaTransferenciaTengaResolucion(db: MigrateDownArgs['db']): Promise<void> {
  if (!(await existeLaColumna(db, 'cobros', 'transferencia_correo_de_quien_resolvio'))) return
  const { rows } = await db.execute(sql`
    SELECT count(*)::int AS total FROM "cobros"
    WHERE btrim(COALESCE("transferencia_correo_de_quien_resolvio", '')) <> ''
       OR btrim(COALESCE("transferencia_motivo_del_rechazo", '')) <> ''`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  throw new Error(
    'No se puede revertir la resolución de las transferencias: la tabla «cobros» tiene datos. Revertir borraría cobros o registros.',
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cobros" ADD COLUMN "transferencia_correo_de_quien_resolvio" varchar;
  ALTER TABLE "cobros" ADD COLUMN "transferencia_motivo_del_rechazo" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunaTransferenciaTengaResolucion(db)
  await db.execute(sql`
   ALTER TABLE "cobros" DROP COLUMN "transferencia_correo_de_quien_resolvio";
  ALTER TABLE "cobros" DROP COLUMN "transferencia_motivo_del_rechazo";`)
}
