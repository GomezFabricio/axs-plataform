import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * El global `parametros` (tabla `parametros`, con `horas_de_clave_provisoria` en 24 por defecto) y
 * sus dos permisos de nivel plataforma, `parametros.ver` y `parametros.editar`, que se suman al tipo
 * enumerado de los permisos de un perfil. Los valores nuevos del tipo se agregan con
 * `ALTER TYPE ... ADD VALUE` y no se usan en esta migración.
 *
 * Generada con `payload migrate:create parametros` (Payload 3.93.0), contra una base `axs_verif_*`
 * propia. Las sentencias quedaron como las generó el CLI. Cambios a mano: los tipos se importan con
 * `import type`, como en las demás migraciones, y se quitaron los parámetros sin uso. El `down()`
 * borra antes las filas de `perfiles_permisos` que guardan una de las dos claves: sin eso, volver a
 * convertir la columna al tipo rearmado sin esos valores falla, y la reversión no se puede hacer.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'parametros.ver';
  ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'parametros.editar';
  CREATE TABLE "parametros" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"horas_de_clave_provisoria" numeric DEFAULT 24 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "perfiles_permisos" WHERE "value" IN ('parametros.ver', 'parametros.editar');
  DROP TABLE "parametros" CASCADE;
  ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_perfiles_permisos";
  CREATE TYPE "public"."enum_perfiles_permisos" AS ENUM('clientas.ver', 'clientas.crear', 'clientas.editar', 'clientas.borrar', 'personas.ver', 'personas.crear', 'personas.editar', 'personas.borrar', 'personas.asignarPerfiles', 'perfiles.ver', 'perfiles.crear', 'perfiles.editar', 'perfiles.borrar', 'fotos.ver', 'fotos.subir', 'fotos.editar', 'fotos.borrar', 'videos.ver', 'videos.subir', 'videos.editar', 'videos.borrar', 'sitio.ver', 'sitio.editar', 'registro.ver');
  ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE "public"."enum_perfiles_permisos" USING "value"::"public"."enum_perfiles_permisos";`)
}
