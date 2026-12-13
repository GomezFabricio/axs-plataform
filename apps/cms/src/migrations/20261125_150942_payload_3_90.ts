import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Payload 3.90.0 agrega `resetPasswordRequestedAt` a las colecciones de autenticación
 * (acá, `usuarios`). La columna admite nulos: las filas existentes quedan sin valor.
 *
 * Generada con `payload migrate:create` (Payload 3.93.0, Node 26). Dos cambios a mano: los
 * tipos se importan con `import type`, como en las migraciones anteriores (el import de valor
 * que genera el CLI falla al cargar el archivo: "does not provide an export named
 * 'MigrateDownArgs'"), y se quitaron los parámetros sin uso de `up()` y `down()`.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "usuarios" ADD COLUMN "reset_password_requested_at" timestamp(3) with time zone;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "usuarios" DROP COLUMN "reset_password_requested_at";`)
}
