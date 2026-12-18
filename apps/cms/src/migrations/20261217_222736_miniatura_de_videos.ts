import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * La miniatura de cada video (tarea 18b, DP27): una columna de texto en `videos` con el cuadro que toma el navegador
 * (`data:image/jpeg;base64,...`). Nullable: los videos que ya existen quedan sin miniatura y siguen con la ficha
 * neutra hasta que alguien abra su página y la guarde.
 *
 * Generada con `payload migrate:create miniatura_de_videos` (Payload 3.93.0), contra una base `axs_verif_*` propia con
 * todas las migraciones anteriores aplicadas. La sentencia quedó como la generó el CLI. Cambios a mano: los tipos se
 * importan con `import type` y se quitaron los parámetros sin uso. Sin identificadores de 64 caracteres o más.
 * `down()` suelta la columna: las miniaturas se pierden, pero la versión anterior del código no las lee.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "videos" ADD COLUMN "miniatura" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "videos" DROP COLUMN "miniatura";`)
}
