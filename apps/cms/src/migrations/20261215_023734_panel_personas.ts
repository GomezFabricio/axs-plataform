import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Las personas del panel por espacios: `usuarios` suma `nombre` (opcional) y los tres campos de la
 * contraseña provisoria (`debe_cambiar_clave`, que arranca en `false` también para las personas que
 * ya existían, `vencimiento_de_clave_provisoria` y `huella_de_clave_provisoria`), y el tipo de la
 * acción del registro de cambios suma `claveProvisoria`. El valor nuevo del tipo se agrega con
 * `ALTER TYPE ... ADD VALUE` y no se usa en esta migración.
 *
 * Generada con `payload migrate:create panel_personas` (Payload 3.93.0), contra una base
 * `axs_verif_*` propia. Las sentencias quedaron como las generó el CLI. Cambios a mano: los tipos se
 * importan con `import type`, como en las demás migraciones, y se quitaron los parámetros sin uso. El
 * `down()` borra antes las entradas del registro con la acción `claveProvisoria`: sin eso, volver a
 * convertir la columna al tipo rearmado sin ese valor falla, y la reversión no se puede hacer.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_cambios_de_acceso_accion" ADD VALUE 'claveProvisoria';
  ALTER TABLE "usuarios" ADD COLUMN "nombre" varchar;
  ALTER TABLE "usuarios" ADD COLUMN "debe_cambiar_clave" boolean DEFAULT false;
  ALTER TABLE "usuarios" ADD COLUMN "vencimiento_de_clave_provisoria" timestamp(3) with time zone;
  ALTER TABLE "usuarios" ADD COLUMN "huella_de_clave_provisoria" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "cambios_de_acceso" WHERE "accion" = 'claveProvisoria';
  ALTER TABLE "cambios_de_acceso" ALTER COLUMN "accion" SET DATA TYPE text;
  DROP TYPE "public"."enum_cambios_de_acceso_accion";
  CREATE TYPE "public"."enum_cambios_de_acceso_accion" AS ENUM('perfilCreado', 'perfilEditado', 'perfilBorrado', 'perfilesDePersona', 'alcanceDePersona');
  ALTER TABLE "cambios_de_acceso" ALTER COLUMN "accion" SET DATA TYPE "public"."enum_cambios_de_acceso_accion" USING "accion"::"public"."enum_cambios_de_acceso_accion";
  ALTER TABLE "usuarios" DROP COLUMN "nombre";
  ALTER TABLE "usuarios" DROP COLUMN "debe_cambiar_clave";
  ALTER TABLE "usuarios" DROP COLUMN "vencimiento_de_clave_provisoria";
  ALTER TABLE "usuarios" DROP COLUMN "huella_de_clave_provisoria";`)
}
