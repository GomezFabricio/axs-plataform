import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Sin bloqueo de documentos: cada colección y el global `sitio-sabrina` llevan `lockDocuments: false`,
 * y con eso Payload 3.93.0 no registra `payload-locked-documents` (locked-documents/config.js: sin
 * colecciones ni globales que bloquear devuelve `null`, y config/sanitize.js no la suma). Esa colección
 * dejaba a cualquiera con sesión listar, crear y borrar bloqueos de documentos de todas las clientas.
 * Se van sus dos tablas, `payload_locked_documents` y `payload_locked_documents_rels`, con sus índices
 * y claves foráneas. Los bloqueos que hubiera se pierden: duran cinco minutos y no guardan nada más.
 *
 * Generada con `payload migrate:create sin_bloqueo_de_documentos` (Payload 3.93.0), contra una base
 * `axs_verif_*` propia. Las sentencias quedaron como las generó el CLI. Cambios a mano: los tipos se
 * importan con `import type`, como en las demás migraciones, y se quitaron los parámetros sin uso. El
 * `down()` vuelve a crear las dos tablas vacías, como las dejaba `20261213_234940_perfiles_y_alcance`
 * (con la relación a cada colección de hoy); se comprobó comparando el esquema de una base migrada antes
 * de esta migración con el de la misma base después de `up()` y `down()`.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"clientas_id" integer,
  	"usuarios_id" integer,
  	"perfiles_id" integer,
  	"cambios_de_acceso_id" integer,
  	"medios_id" integer,
  	"videos_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_clientas_fk" FOREIGN KEY ("clientas_id") REFERENCES "public"."clientas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_usuarios_fk" FOREIGN KEY ("usuarios_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_perfiles_fk" FOREIGN KEY ("perfiles_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cambios_de_acceso_fk" FOREIGN KEY ("cambios_de_acceso_id") REFERENCES "public"."cambios_de_acceso"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_medios_fk" FOREIGN KEY ("medios_id") REFERENCES "public"."medios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_videos_fk" FOREIGN KEY ("videos_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_clientas_id_idx" ON "payload_locked_documents_rels" USING btree ("clientas_id");
  CREATE INDEX "payload_locked_documents_rels_usuarios_id_idx" ON "payload_locked_documents_rels" USING btree ("usuarios_id");
  CREATE INDEX "payload_locked_documents_rels_perfiles_id_idx" ON "payload_locked_documents_rels" USING btree ("perfiles_id");
  CREATE INDEX "payload_locked_documents_rels_cambios_de_acceso_id_idx" ON "payload_locked_documents_rels" USING btree ("cambios_de_acceso_id");
  CREATE INDEX "payload_locked_documents_rels_medios_id_idx" ON "payload_locked_documents_rels" USING btree ("medios_id");
  CREATE INDEX "payload_locked_documents_rels_videos_id_idx" ON "payload_locked_documents_rels" USING btree ("videos_id");`)
}
