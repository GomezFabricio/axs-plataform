import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * El texto del enlace de cada reel (tarea 13, D84): una columna de texto en la sección de reels y en la de sus
 * versiones. Hasta ahora «Ver en Instagram» estaba escrito en el componente del sitio.
 *
 * Generada con `payload migrate:create textos_de_reels` (Payload 3.93.0), contra una base `axs_verif_*` propia
 * con todas las migraciones anteriores aplicadas. Las sentencias de `ALTER TABLE` quedaron como las generó el
 * CLI. Cambios a mano: los tipos se importan con `import type`, se quitaron los parámetros sin uso, y `up()`
 * rellena las filas que ya existían con el texto que el sitio escribía hasta hoy: sin eso, un sitio de Sabrina ya
 * copiado perdería el enlace de sus reels (sin texto, el sitio no lo dibuja). Rellena también las versiones
 * guardadas, así restaurar una vieja no lo vacía. Las filas nuevas las llena la copia (`sitios:copiar`) o la persona.
 * `down()` solo suelta las columnas: el texto se pierde, pero la versión anterior del código no lo lee.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_sabrina_reels" ADD COLUMN "texto_del_enlace" varchar;
  ALTER TABLE "_sitios_v_blocks_sabrina_reels" ADD COLUMN "texto_del_enlace" varchar;
  UPDATE "sitios_blocks_sabrina_reels" SET "texto_del_enlace" = 'Ver en Instagram';
  UPDATE "_sitios_v_blocks_sabrina_reels" SET "texto_del_enlace" = 'Ver en Instagram';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_sabrina_reels" DROP COLUMN "texto_del_enlace";
  ALTER TABLE "_sitios_v_blocks_sabrina_reels" DROP COLUMN "texto_del_enlace";`)
}
