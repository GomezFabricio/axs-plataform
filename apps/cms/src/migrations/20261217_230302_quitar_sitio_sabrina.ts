import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Paso 4 de la mudanza (tarea 19, sección 14 del diseño): se van las tablas del global `sitio-sabrina` (el contenido
 * de Sabrina antes de la colección `sitios`), su tipo enumerado y la columna `clientas.theme`, que nadie leía.
 *
 * Generada con `payload migrate:create quitar_sitio_sabrina` (Payload 3.93.0), contra una base `axs_verif_*` propia con
 * todas las migraciones anteriores aplicadas. Las sentencias de `DROP`, `CREATE` y `ALTER` quedaron como las generó el
 * CLI. Cambios a mano: los tipos se importan con `import type`, se quitaron los parámetros sin uso, y `up()` empieza por
 * una negativa: **si el global tiene contenido (`config_nombre` no nulo) y el cliente `sabrina` no tiene ningún sitio
 * en `sitios`, lanza y no suelta nada** (Payload corre cada migración en su propia transacción, así que lo anterior
 * queda aplicado y esta no). Quiere decir que no se corrió la copia (`sitios:copiar`, paso 2): se corre con el código
 * anterior a esta migración, que todavía la trae, y se vuelve a migrar. Una base sin contenido en el global (una
 * instalación nueva) pasa. Sin identificadores de 64 caracteres o más.
 *
 * `down()` rearma las tablas, el tipo enumerado y la columna como estaban antes, **vacías: el contenido del global y lo
 * que guardara `theme` no vuelven** (para eso está el respaldo de antes de migrar). Alcanza para que el código anterior
 * arranque: su global sale vacío (como en una instalación nueva) y lo que sirve sale de `sitios`, que no se toca. La
 * columna `theme` vuelve al final de `clientas`, no en su lugar de antes; Payload la busca por el nombre. El tipo
 * enumerado se crea en la misma transacción que las tablas que lo usan, que Postgres permite (lo que no permite es usar
 * un valor recién agregado a un tipo que ya existía, D70 y D84). Si después se revierte también la migración base, su
 * `down()` no suelta este tipo enumerado (D70): volver a aplicar todo desde cero falla igual que antes de este cambio.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DO $$
   BEGIN
     IF EXISTS (SELECT 1 FROM "sitio_sabrina" WHERE "config_nombre" IS NOT NULL)
       AND NOT EXISTS (
         SELECT 1 FROM "sitios" INNER JOIN "clientas" ON "clientas"."id" = "sitios"."clienta_id"
         WHERE "clientas"."slug" = 'sabrina'
       ) THEN
       RAISE EXCEPTION 'El contenido del sitio de Sabrina no se copió a la colección de sitios. Correr sitios:copiar con el código anterior antes de esta migración.';
     END IF;
   END $$;`)
  await db.execute(sql`
   DROP TABLE "sitio_sabrina_hero_escenas" CASCADE;
  DROP TABLE "sitio_sabrina_sobre_mi_parrafos" CASCADE;
  DROP TABLE "sitio_sabrina_pilares_pilares" CASCADE;
  DROP TABLE "sitio_sabrina_reels_reels" CASCADE;
  DROP TABLE "sitio_sabrina_pack_incluye" CASCADE;
  DROP TABLE "sitio_sabrina_como_trabajo_pasos" CASCADE;
  DROP TABLE "sitio_sabrina_experiencias_experiencias" CASCADE;
  DROP TABLE "sitio_sabrina_experiencias_tambien_organizo" CASCADE;
  DROP TABLE "sitio_sabrina_testimonios_testimonios" CASCADE;
  DROP TABLE "sitio_sabrina_marcas_marcas" CASCADE;
  DROP TABLE "sitio_sabrina_faq_items" CASCADE;
  DROP TABLE "sitio_sabrina_redes_redes" CASCADE;
  DROP TABLE "sitio_sabrina" CASCADE;
  ALTER TABLE "clientas" DROP COLUMN "theme";
  DROP TYPE "public"."enum_sitio_sabrina_pilares_pilares_variante";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sitio_sabrina_pilares_pilares_variante" AS ENUM('grande', 'compacto', 'banda');
  CREATE TABLE "sitio_sabrina_hero_escenas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"etiqueta" varchar NOT NULL,
  	"titulo" varchar NOT NULL,
  	"copete" varchar NOT NULL,
  	"imagen_id" integer NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina_sobre_mi_parrafos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texto" varchar NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina_pilares_pilares" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icono" varchar NOT NULL,
  	"titulo" varchar NOT NULL,
  	"descripcion" varchar NOT NULL,
  	"nota" varchar,
  	"variante" "enum_sitio_sabrina_pilares_pilares_variante" DEFAULT 'compacto' NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina_reels_reels" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titulo" varchar NOT NULL,
  	"descripcion" varchar,
  	"video_id" integer NOT NULL,
  	"imagen_id" integer NOT NULL,
  	"enlace" varchar
  );
  
  CREATE TABLE "sitio_sabrina_pack_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina_como_trabajo_pasos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"numero" varchar NOT NULL,
  	"titulo" varchar NOT NULL,
  	"descripcion" varchar NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina_experiencias_experiencias" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titulo" varchar NOT NULL,
  	"descripcion" varchar NOT NULL,
  	"imagen_id" integer NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina_experiencias_tambien_organizo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icono" varchar NOT NULL,
  	"texto" varchar NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina_testimonios_testimonios" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"cita" varchar NOT NULL,
  	"nombre" varchar NOT NULL,
  	"rol" varchar NOT NULL,
  	"destacado" boolean DEFAULT false
  );
  
  CREATE TABLE "sitio_sabrina_marcas_marcas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nombre" varchar NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"pregunta" varchar NOT NULL,
  	"respuesta" varchar NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina_redes_redes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icono" varchar NOT NULL,
  	"etiqueta" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "sitio_sabrina" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"config_nombre" varchar NOT NULL,
  	"config_acento" varchar NOT NULL,
  	"config_acento_suave" varchar NOT NULL,
  	"config_whatsapp" varchar NOT NULL,
  	"config_instagram" varchar,
  	"config_tiktok" varchar,
  	"hero_cta_primario" varchar NOT NULL,
  	"hero_cta_secundario" varchar NOT NULL,
  	"sobre_mi_copete" varchar NOT NULL,
  	"sobre_mi_titulo" varchar NOT NULL,
  	"sobre_mi_imagen_id" integer NOT NULL,
  	"proposito_icono" varchar NOT NULL,
  	"proposito_texto" varchar NOT NULL,
  	"pilares_titulo" varchar NOT NULL,
  	"pilares_copete" varchar NOT NULL,
  	"reels_titulo" varchar,
  	"reels_copete" varchar,
  	"pack_etiqueta" varchar NOT NULL,
  	"pack_titulo" varchar NOT NULL,
  	"pack_descripcion" varchar NOT NULL,
  	"pack_cita" varchar NOT NULL,
  	"pack_imagen_id" integer NOT NULL,
  	"como_trabajo_copete" varchar NOT NULL,
  	"como_trabajo_titulo" varchar NOT NULL,
  	"experiencias_titulo" varchar NOT NULL,
  	"experiencias_copete" varchar NOT NULL,
  	"testimonios_titulo" varchar NOT NULL,
  	"marcas_copete" varchar NOT NULL,
  	"faq_titulo" varchar NOT NULL,
  	"contacto_titulo" varchar NOT NULL,
  	"contacto_descripcion" varchar NOT NULL,
  	"redes_nombre" varchar NOT NULL,
  	"redes_descripcion" varchar NOT NULL,
  	"redes_ubicacion" varchar NOT NULL,
  	"redes_nota" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "clientas" ADD COLUMN "theme" jsonb;
  ALTER TABLE "sitio_sabrina_hero_escenas" ADD CONSTRAINT "sitio_sabrina_hero_escenas_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_hero_escenas" ADD CONSTRAINT "sitio_sabrina_hero_escenas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_sobre_mi_parrafos" ADD CONSTRAINT "sitio_sabrina_sobre_mi_parrafos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_pilares_pilares" ADD CONSTRAINT "sitio_sabrina_pilares_pilares_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_reels_reels" ADD CONSTRAINT "sitio_sabrina_reels_reels_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_reels_reels" ADD CONSTRAINT "sitio_sabrina_reels_reels_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_reels_reels" ADD CONSTRAINT "sitio_sabrina_reels_reels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_pack_incluye" ADD CONSTRAINT "sitio_sabrina_pack_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_como_trabajo_pasos" ADD CONSTRAINT "sitio_sabrina_como_trabajo_pasos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_experiencias_experiencias" ADD CONSTRAINT "sitio_sabrina_experiencias_experiencias_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_experiencias_experiencias" ADD CONSTRAINT "sitio_sabrina_experiencias_experiencias_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_experiencias_tambien_organizo" ADD CONSTRAINT "sitio_sabrina_experiencias_tambien_organizo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_testimonios_testimonios" ADD CONSTRAINT "sitio_sabrina_testimonios_testimonios_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_marcas_marcas" ADD CONSTRAINT "sitio_sabrina_marcas_marcas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_faq_items" ADD CONSTRAINT "sitio_sabrina_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_redes_redes" ADD CONSTRAINT "sitio_sabrina_redes_redes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitio_sabrina" ADD CONSTRAINT "sitio_sabrina_sobre_mi_imagen_id_medios_id_fk" FOREIGN KEY ("sobre_mi_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitio_sabrina" ADD CONSTRAINT "sitio_sabrina_pack_imagen_id_medios_id_fk" FOREIGN KEY ("pack_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "sitio_sabrina_hero_escenas_order_idx" ON "sitio_sabrina_hero_escenas" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_hero_escenas_parent_id_idx" ON "sitio_sabrina_hero_escenas" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_hero_escenas_imagen_idx" ON "sitio_sabrina_hero_escenas" USING btree ("imagen_id");
  CREATE INDEX "sitio_sabrina_sobre_mi_parrafos_order_idx" ON "sitio_sabrina_sobre_mi_parrafos" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_sobre_mi_parrafos_parent_id_idx" ON "sitio_sabrina_sobre_mi_parrafos" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_pilares_pilares_order_idx" ON "sitio_sabrina_pilares_pilares" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_pilares_pilares_parent_id_idx" ON "sitio_sabrina_pilares_pilares" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_reels_reels_order_idx" ON "sitio_sabrina_reels_reels" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_reels_reels_parent_id_idx" ON "sitio_sabrina_reels_reels" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_reels_reels_video_idx" ON "sitio_sabrina_reels_reels" USING btree ("video_id");
  CREATE INDEX "sitio_sabrina_reels_reels_imagen_idx" ON "sitio_sabrina_reels_reels" USING btree ("imagen_id");
  CREATE INDEX "sitio_sabrina_pack_incluye_order_idx" ON "sitio_sabrina_pack_incluye" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_pack_incluye_parent_id_idx" ON "sitio_sabrina_pack_incluye" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_como_trabajo_pasos_order_idx" ON "sitio_sabrina_como_trabajo_pasos" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_como_trabajo_pasos_parent_id_idx" ON "sitio_sabrina_como_trabajo_pasos" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_experiencias_experiencias_order_idx" ON "sitio_sabrina_experiencias_experiencias" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_experiencias_experiencias_parent_id_idx" ON "sitio_sabrina_experiencias_experiencias" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_experiencias_experiencias_imagen_idx" ON "sitio_sabrina_experiencias_experiencias" USING btree ("imagen_id");
  CREATE INDEX "sitio_sabrina_experiencias_tambien_organizo_order_idx" ON "sitio_sabrina_experiencias_tambien_organizo" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_experiencias_tambien_organizo_parent_id_idx" ON "sitio_sabrina_experiencias_tambien_organizo" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_testimonios_testimonios_order_idx" ON "sitio_sabrina_testimonios_testimonios" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_testimonios_testimonios_parent_id_idx" ON "sitio_sabrina_testimonios_testimonios" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_marcas_marcas_order_idx" ON "sitio_sabrina_marcas_marcas" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_marcas_marcas_parent_id_idx" ON "sitio_sabrina_marcas_marcas" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_faq_items_order_idx" ON "sitio_sabrina_faq_items" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_faq_items_parent_id_idx" ON "sitio_sabrina_faq_items" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_redes_redes_order_idx" ON "sitio_sabrina_redes_redes" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_redes_redes_parent_id_idx" ON "sitio_sabrina_redes_redes" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_sobre_mi_sobre_mi_imagen_idx" ON "sitio_sabrina" USING btree ("sobre_mi_imagen_id");
  CREATE INDEX "sitio_sabrina_pack_pack_imagen_idx" ON "sitio_sabrina" USING btree ("pack_imagen_id");`)
}
