import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Suma el modelo de perfiles y permisos junto al de roles, que sigue mandando: las tablas
 * `perfiles` (y `perfiles_permisos`, la lista de permisos de cada uno) y `cambios_de_acceso`;
 * `usuarios_rels` (los perfiles y las clientas de cada persona); las columnas `tipo` y `alcance`
 * de `usuarios` y `maximo_de_personas` de `clientas`; y las columnas que Payload necesita en
 * `payload_locked_documents_rels` para las dos colecciones nuevas. Solo agrega: ninguna columna
 * ni fila existente cambia. Los datos de las personas que ya existen los pasa la migración
 * siguiente, `datos_de_perfiles`.
 *
 * Generada con `payload migrate:create perfiles_y_alcance` (Payload 3.93.0, Node 26), contra una
 * base `axs_verif_*` propia. El `up()` quedó como lo generó el CLI. Tres cambios a mano:
 * - los tipos se importan con `import type`, como en 20261213_170936_videos (el import de valor
 *   que genera el CLI falla al cargar el archivo);
 * - se quitaron los parámetros sin uso (`payload`, `req`) de `up()` y `down()`;
 * - `down()` suelta primero las restricciones, los índices y las columnas que apuntan a las tablas
 *   nuevas (`payload_locked_documents_rels`) y recién después borra las tablas. El CLI lo genera
 *   al revés: `DROP TABLE ... CASCADE` ya se lleva las restricciones, y los `DROP CONSTRAINT` que
 *   siguen fallan con "does not exist", así que la reversión no corría.
 * `down()` borra también los cinco tipos enumerados y las tablas con todo lo que tengan: quien
 * revierte esta migración pierde los perfiles, las asignaciones y el registro de cambios que se
 * hayan escrito después de aplicarla. Los de la migración de datos se pueden volver a armar con
 * ella; lo demás no.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_usuarios_tipo" AS ENUM('axs', 'clienta');
  CREATE TYPE "public"."enum_usuarios_alcance" AS ENUM('todas', 'asignadas');
  CREATE TYPE "public"."enum_perfiles_permisos" AS ENUM('clientas.ver', 'clientas.crear', 'clientas.editar', 'clientas.borrar', 'personas.ver', 'personas.crear', 'personas.editar', 'personas.borrar', 'personas.asignarPerfiles', 'perfiles.ver', 'perfiles.crear', 'perfiles.editar', 'perfiles.borrar', 'fotos.ver', 'fotos.subir', 'fotos.editar', 'fotos.borrar', 'videos.ver', 'videos.subir', 'videos.editar', 'videos.borrar', 'sitio.ver', 'sitio.editar', 'registro.ver');
  CREATE TYPE "public"."enum_perfiles_tipo" AS ENUM('axs', 'clienta');
  CREATE TYPE "public"."enum_cambios_de_acceso_accion" AS ENUM('perfilCreado', 'perfilEditado', 'perfilBorrado', 'perfilesDePersona', 'alcanceDePersona');
  CREATE TABLE "usuarios_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"perfiles_id" integer,
  	"clientas_id" integer
  );
  
  CREATE TABLE "perfiles_permisos" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_perfiles_permisos",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "perfiles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar NOT NULL,
  	"descripcion" varchar,
  	"tipo" "enum_perfiles_tipo" NOT NULL,
  	"protegido" boolean DEFAULT false,
  	"clave" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cambios_de_acceso" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"accion" "enum_cambios_de_acceso_accion" NOT NULL,
  	"autor_id" integer,
  	"por_sistema" boolean,
  	"perfil_id" integer,
  	"persona_id" integer,
  	"antes" jsonb,
  	"despues" jsonb,
  	"correo_del_autor" varchar,
  	"correo_de_la_persona" varchar,
  	"nombre_del_perfil" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "clientas" ADD COLUMN "maximo_de_personas" numeric DEFAULT 1 NOT NULL;
  ALTER TABLE "usuarios" ADD COLUMN "tipo" "enum_usuarios_tipo" DEFAULT 'clienta' NOT NULL;
  ALTER TABLE "usuarios" ADD COLUMN "alcance" "enum_usuarios_alcance" DEFAULT 'asignadas' NOT NULL;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "perfiles_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "cambios_de_acceso_id" integer;
  ALTER TABLE "usuarios_rels" ADD CONSTRAINT "usuarios_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "usuarios_rels" ADD CONSTRAINT "usuarios_rels_perfiles_fk" FOREIGN KEY ("perfiles_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "usuarios_rels" ADD CONSTRAINT "usuarios_rels_clientas_fk" FOREIGN KEY ("clientas_id") REFERENCES "public"."clientas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "perfiles_permisos" ADD CONSTRAINT "perfiles_permisos_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cambios_de_acceso" ADD CONSTRAINT "cambios_de_acceso_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cambios_de_acceso" ADD CONSTRAINT "cambios_de_acceso_perfil_id_perfiles_id_fk" FOREIGN KEY ("perfil_id") REFERENCES "public"."perfiles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cambios_de_acceso" ADD CONSTRAINT "cambios_de_acceso_persona_id_usuarios_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "usuarios_rels_order_idx" ON "usuarios_rels" USING btree ("order");
  CREATE INDEX "usuarios_rels_parent_idx" ON "usuarios_rels" USING btree ("parent_id");
  CREATE INDEX "usuarios_rels_path_idx" ON "usuarios_rels" USING btree ("path");
  CREATE INDEX "usuarios_rels_perfiles_id_idx" ON "usuarios_rels" USING btree ("perfiles_id");
  CREATE INDEX "usuarios_rels_clientas_id_idx" ON "usuarios_rels" USING btree ("clientas_id");
  CREATE INDEX "perfiles_permisos_order_idx" ON "perfiles_permisos" USING btree ("order");
  CREATE INDEX "perfiles_permisos_parent_idx" ON "perfiles_permisos" USING btree ("parent_id");
  CREATE UNIQUE INDEX "perfiles_nombre_idx" ON "perfiles" USING btree ("nombre");
  CREATE UNIQUE INDEX "perfiles_clave_idx" ON "perfiles" USING btree ("clave");
  CREATE INDEX "perfiles_updated_at_idx" ON "perfiles" USING btree ("updated_at");
  CREATE INDEX "perfiles_created_at_idx" ON "perfiles" USING btree ("created_at");
  CREATE INDEX "cambios_de_acceso_autor_idx" ON "cambios_de_acceso" USING btree ("autor_id");
  CREATE INDEX "cambios_de_acceso_perfil_idx" ON "cambios_de_acceso" USING btree ("perfil_id");
  CREATE INDEX "cambios_de_acceso_persona_idx" ON "cambios_de_acceso" USING btree ("persona_id");
  CREATE INDEX "cambios_de_acceso_updated_at_idx" ON "cambios_de_acceso" USING btree ("updated_at");
  CREATE INDEX "cambios_de_acceso_created_at_idx" ON "cambios_de_acceso" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_perfiles_fk" FOREIGN KEY ("perfiles_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cambios_de_acceso_fk" FOREIGN KEY ("cambios_de_acceso_id") REFERENCES "public"."cambios_de_acceso"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_perfiles_id_idx" ON "payload_locked_documents_rels" USING btree ("perfiles_id");
  CREATE INDEX "payload_locked_documents_rels_cambios_de_acceso_id_idx" ON "payload_locked_documents_rels" USING btree ("cambios_de_acceso_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_perfiles_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_cambios_de_acceso_fk";
  DROP INDEX "payload_locked_documents_rels_perfiles_id_idx";
  DROP INDEX "payload_locked_documents_rels_cambios_de_acceso_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "perfiles_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "cambios_de_acceso_id";
  ALTER TABLE "usuarios_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "perfiles_permisos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "perfiles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cambios_de_acceso" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "usuarios_rels" CASCADE;
  DROP TABLE "perfiles_permisos" CASCADE;
  DROP TABLE "perfiles" CASCADE;
  DROP TABLE "cambios_de_acceso" CASCADE;
  ALTER TABLE "clientas" DROP COLUMN "maximo_de_personas";
  ALTER TABLE "usuarios" DROP COLUMN "tipo";
  ALTER TABLE "usuarios" DROP COLUMN "alcance";
  DROP TYPE "public"."enum_usuarios_tipo";
  DROP TYPE "public"."enum_usuarios_alcance";
  DROP TYPE "public"."enum_perfiles_permisos";
  DROP TYPE "public"."enum_perfiles_tipo";
  DROP TYPE "public"."enum_cambios_de_acceso_accion";`)
}
