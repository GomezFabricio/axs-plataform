import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueNingunaFilaUsaLosValoresNuevos } from './20261219_195242_perfumes_valores'

/**
 * El parámetro de lugares del molde de perfumes (tarea 1 del proyecto 4b): `parametros.lugares_por_molde_perfumes`
 * (obligatorio, en 6 por defecto: una fila que ya existe lo toma sin que nadie lo cargue). Sin valores nuevos de tipos
 * enumerados: van en `20261219_195242_perfumes_valores`, que corre antes.
 *
 * La sentencia la generó `payload migrate:create perfumes_valores` (Payload 3.93.0) junto con los valores nuevos, contra
 * una base `axs_verif_*` con todas las anteriores aplicadas, y se pasó acá tal cual. Su `.json` es el que generó el CLI.
 * Sin identificadores de 64 caracteres o más.
 *
 * `down()` borra la columna con lo que guarda (el valor del parámetro no vuelve al subir de nuevo), pero antes comprueba
 * que ninguna fila use un valor que agregó la de valores (agregado a mano, D55 del proyecto 4): esta baja primero, en su
 * propia transacción, y si soltara la columna y después la de valores no pudiera bajar, la tanda quedaría a medio revertir.
 * Con un valor nuevo en uso lanza antes de tocar nada.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "parametros" ADD COLUMN "lugares_por_molde_perfumes" numeric DEFAULT 6 NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await db.execute(sql`
   ALTER TABLE "parametros" DROP COLUMN "lugares_por_molde_perfumes";`)
}
