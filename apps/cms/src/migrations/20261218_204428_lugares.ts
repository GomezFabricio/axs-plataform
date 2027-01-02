import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Los lugares de un sitio (tarea 4 del proyecto 4): `clientas.lugares_adicionales` (nullable, en 0 por defecto) y el
 * parámetro `parametros.lugares_por_molde_marca_personal` (obligatorio, en 5 por defecto: una fila que ya existe lo
 * toma sin que nadie lo cargue). Sin valores nuevos de tipos enumerados.
 *
 * Generada con `payload migrate:create lugares` (Payload 3.93.0), contra una base `axs_verif_*` propia. Las sentencias
 * quedaron como las generó el CLI. Cambios a mano: los tipos se importan con `import type`, como en las demás
 * migraciones, y se quitaron los parámetros sin uso. El `down()` borra las dos columnas con lo que guardan, así que antes
 * llama a `comprobarQueLaTandaPuedeBajar` (D91 del molde de marca personal): se niega, sin tocar nada, si algún cliente tiene
 * lugares adicionales (lo que Axs fijó para él no volvería al subir de nuevo) o si cualquier otra de la tanda se va a negar. El
 * valor del parámetro sí se pierde: al subir de nuevo vuelve el de la plantilla (5).
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "clientas" ADD COLUMN "lugares_adicionales" numeric DEFAULT 0;
  ALTER TABLE "parametros" ADD COLUMN "lugares_por_molde_marca_personal" numeric DEFAULT 5 NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "clientas" DROP COLUMN "lugares_adicionales";
  ALTER TABLE "parametros" DROP COLUMN "lugares_por_molde_marca_personal";`)
}
