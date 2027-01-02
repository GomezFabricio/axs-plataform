import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Suma el bloque de reels al contenido de Sabrina: las columnas `reels_titulo` y `reels_copete`
 * en `sitio_sabrina` y la tabla de la lista, con sus relaciones a `videos` y a `medios` (la
 * portada). Solo agrega: una base con contenido queda igual, con la sección vacía, y el endpoint
 * la entrega como `{ titulo: "", copete: "", reels: [] }`.
 *
 * Generada con `payload migrate:create seccion_reels` (Payload 3.93.0, Node 26). Dos cambios a
 * mano, los mismos que en 20261213_170936_videos:
 * - los tipos se importan con `import type` (el import de valor que genera el CLI falla al
 *   cargar el archivo);
 * - se quitaron los parámetros sin uso de `up()` y `down()`.
 * El `down()` generado no necesitó reordenarse: no suelta ninguna restricción después de borrar la
 * tabla. Se probó aplicando, revirtiendo y volviendo a aplicar.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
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
  
  ALTER TABLE "sitio_sabrina" ADD COLUMN "reels_titulo" varchar;
  ALTER TABLE "sitio_sabrina" ADD COLUMN "reels_copete" varchar;
  ALTER TABLE "sitio_sabrina_reels_reels" ADD CONSTRAINT "sitio_sabrina_reels_reels_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_reels_reels" ADD CONSTRAINT "sitio_sabrina_reels_reels_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitio_sabrina_reels_reels" ADD CONSTRAINT "sitio_sabrina_reels_reels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitio_sabrina"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sitio_sabrina_reels_reels_order_idx" ON "sitio_sabrina_reels_reels" USING btree ("_order");
  CREATE INDEX "sitio_sabrina_reels_reels_parent_id_idx" ON "sitio_sabrina_reels_reels" USING btree ("_parent_id");
  CREATE INDEX "sitio_sabrina_reels_reels_video_idx" ON "sitio_sabrina_reels_reels" USING btree ("video_id");
  CREATE INDEX "sitio_sabrina_reels_reels_imagen_idx" ON "sitio_sabrina_reels_reels" USING btree ("imagen_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "sitio_sabrina_reels_reels" CASCADE;
  ALTER TABLE "sitio_sabrina" DROP COLUMN "reels_titulo";
  ALTER TABLE "sitio_sabrina" DROP COLUMN "reels_copete";`)
}
