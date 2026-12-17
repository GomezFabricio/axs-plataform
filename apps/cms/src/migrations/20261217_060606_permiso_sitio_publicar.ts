import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * El permiso `sitio.publicar` (diseño de la biblioteca de secciones, sección 9): suma el valor al tipo
 * enumerado de los permisos de un perfil. Postgres no deja usar un valor enumerado nuevo en la misma
 * transacción que lo agrega, y Payload corre cada migración en la suya: quién lo recibe lo hace la migración
 * siguiente, `datos_sitio_publicar`.
 *
 * Generada con `payload migrate:create permiso_sitio_publicar` (Payload 3.93.0), contra una base `axs_verif_*`
 * propia. Las sentencias quedaron como las generó el CLI. Cambios a mano: los tipos se importan con
 * `import type`, como en las demás migraciones, se quitaron los parámetros sin uso, y el `down()` borra antes
 * las filas de `perfiles_permisos` que guardan la clave: sin eso, volver a convertir la columna al tipo
 * rearmado sin ese valor falla y la reversión no se puede hacer.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'sitio.publicar' BEFORE 'registro.ver';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "perfiles_permisos" WHERE "value" = 'sitio.publicar';
  ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_perfiles_permisos";
  CREATE TYPE "public"."enum_perfiles_permisos" AS ENUM('clientas.ver', 'clientas.crear', 'clientas.editar', 'clientas.borrar', 'personas.ver', 'personas.crear', 'personas.editar', 'personas.borrar', 'personas.asignarPerfiles', 'perfiles.ver', 'perfiles.crear', 'perfiles.editar', 'perfiles.borrar', 'fotos.ver', 'fotos.subir', 'fotos.editar', 'fotos.borrar', 'videos.ver', 'videos.subir', 'videos.editar', 'videos.borrar', 'sitio.ver', 'sitio.editar', 'registro.ver', 'parametros.ver', 'parametros.editar');
  ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE "public"."enum_perfiles_permisos" USING "value"::"public"."enum_perfiles_permisos";`)
}
