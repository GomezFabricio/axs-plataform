import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Las tablas de las tres secciones exclusivas del sitio de decants (tarea 11 del sitio de decants): «Qué es un decant»
 * (`sitios_blocks_decants_que_es`), «Cómo pedir» (`sitios_blocks_decants_como_pedir`, con su lista de pasos) y «Combos»
 * (`sitios_blocks_decants_combos`, con su lista de combos), con sus versiones y sus tipos enumerados propios (la variante de cada
 * una). Los tres perfumes de cada combo se guardan en `sitios_rels` (la relación con `productos` que ya existe), así que no suman
 * tablas. Todo nullable, como las demás columnas de `sitios` (un borrador puede quedar a medias).
 *
 * Generada con `payload migrate:create` (Payload 3.93.0), contra una base `axs_verif_*` propia con todas las migraciones anteriores
 * aplicadas. Cambios a mano: los tipos se importan con `import type` y se quitaron los parámetros sin uso; y el CLI generó una sola
 * migración que además sumaba los valores nuevos del destino de una acción. Esos `ALTER TYPE ... ADD VALUE`, y en `down()` el
 * rearmado del tipo, se pasaron a `20261226_185037_decants_secciones_valores`, que corre antes (D39 del molde de perfumerías). Esta
 * migración no usa ninguno de esos valores. Sin identificadores de 64 caracteres o más.
 *
 * `down()`, antes de tocar nada (agregado a mano, el patrón de D55 del proyecto 4), se niega si
 * alguna fila usa un valor que agregó la de valores (sin eso, soltaría sus tablas y después la de valores no podría bajar: la tanda
 * quedaría a medio revertir) y si hay alguna de las tres secciones guardada, publicada o en una versión
 * (`comprobarQueNoHaySeccionesDeDecants`): soltar sus tablas borraría lo que escribió el cliente. `comprobarQueLaTandaPuedeBajar`
 * también corre la negativa de productos (D57 del molde de perfumerías): con productos cargados no baja, y el lote no queda a
 * medio revertir. Cuando se escribió era la última registrada y la primera de la tanda en bajar; hoy le siguen la del molde y las
 * paletas (`20261226_195905_decants_valores`) y la de la nota de la pasarela (`20261227_174309_decants_pasarela_nota`), que bajan
 * antes.
 */

/** Las tablas de las secciones exclusivas de decants, con sus versiones. Las de las listas de adentro cuelgan de ellas. */
export const TABLAS_DE_LAS_SECCIONES_DE_DECANTS = [
  'sitios_blocks_decants_que_es',
  'sitios_blocks_decants_como_pedir',
  'sitios_blocks_decants_combos',
  '_sitios_v_blocks_decants_que_es',
  '_sitios_v_blocks_decants_como_pedir',
  '_sitios_v_blocks_decants_combos',
]

/** Lanza, sin cambiar nada, si alguna de esas tablas tiene filas. El mensaje dice la tabla y cuántas. */
export async function comprobarQueNoHaySeccionesDeDecants(db: MigrateDownArgs['db']): Promise<void> {
  for (const tabla of TABLAS_DE_LAS_SECCIONES_DE_DECANTS) {
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`)
    const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (total > 0) {
      const cuantas = total === 1 ? 'tiene 1 sección guardada. Quitala' : `tiene ${total} secciones guardadas. Quitalas`
      throw new Error(
        `No se pueden revertir las secciones de decants: la tabla «${tabla}» ${cuantas} a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sitios_blocks_decants_que_es_variante" AS ENUM('fotoYExplicacion', 'definicion');
  CREATE TYPE "public"."enum_sitios_blocks_decants_como_pedir_variante" AS ENUM('pasos');
  CREATE TYPE "public"."enum_sitios_blocks_decants_combos_variante" AS ENUM('porOcasion');
  CREATE TYPE "public"."enum__sitios_v_blocks_decants_que_es_variante" AS ENUM('fotoYExplicacion', 'definicion');
  CREATE TYPE "public"."enum__sitios_v_blocks_decants_como_pedir_variante" AS ENUM('pasos');
  CREATE TYPE "public"."enum__sitios_v_blocks_decants_combos_variante" AS ENUM('porOcasion');
  CREATE TABLE "sitios_blocks_decants_que_es" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_decants_que_es_variante" DEFAULT 'fotoYExplicacion',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"explicacion" varchar,
  	"frasco" varchar,
  	"imagen_id" integer,
  	"leyenda" varchar,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_decants_como_pedir_pasos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_blocks_decants_como_pedir" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_decants_como_pedir_variante" DEFAULT 'pasos',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"medios_de_pago" varchar,
  	"zona_de_entrega" varchar,
  	"textos_medios_de_pago" varchar,
  	"textos_zona_de_entrega" varchar,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_decants_combos_combos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nombre" varchar,
  	"ocasion" varchar,
  	"precio_monto" numeric,
  	"precio_desde" boolean DEFAULT false,
  	"precio_promocional" numeric,
  	"precio_promocion_hasta" timestamp(3) with time zone,
  	"imagen_id" integer
  );
  
  CREATE TABLE "sitios_blocks_decants_combos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_decants_combos_variante" DEFAULT 'porOcasion',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"mensaje_de_consulta" varchar,
  	"textos_consultar" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_decants_que_es" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_decants_que_es_variante" DEFAULT 'fotoYExplicacion',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"explicacion" varchar,
  	"frasco" varchar,
  	"imagen_id" integer,
  	"leyenda" varchar,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_decants_como_pedir_pasos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_decants_como_pedir" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_decants_como_pedir_variante" DEFAULT 'pasos',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"medios_de_pago" varchar,
  	"zona_de_entrega" varchar,
  	"textos_medios_de_pago" varchar,
  	"textos_zona_de_entrega" varchar,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_decants_combos_combos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar,
  	"ocasion" varchar,
  	"precio_monto" numeric,
  	"precio_desde" boolean DEFAULT false,
  	"precio_promocional" numeric,
  	"precio_promocion_hasta" timestamp(3) with time zone,
  	"imagen_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_decants_combos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_decants_combos_variante" DEFAULT 'porOcasion',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"mensaje_de_consulta" varchar,
  	"textos_consultar" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "sitios_blocks_decants_que_es" ADD CONSTRAINT "sitios_blocks_decants_que_es_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_decants_que_es" ADD CONSTRAINT "sitios_blocks_decants_que_es_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_decants_como_pedir_pasos" ADD CONSTRAINT "sitios_blocks_decants_como_pedir_pasos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_decants_como_pedir"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_decants_como_pedir" ADD CONSTRAINT "sitios_blocks_decants_como_pedir_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_decants_combos_combos" ADD CONSTRAINT "sitios_blocks_decants_combos_combos_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_decants_combos_combos" ADD CONSTRAINT "sitios_blocks_decants_combos_combos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_decants_combos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_decants_combos" ADD CONSTRAINT "sitios_blocks_decants_combos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_decants_que_es" ADD CONSTRAINT "_sitios_v_blocks_decants_que_es_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_decants_que_es" ADD CONSTRAINT "_sitios_v_blocks_decants_que_es_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_decants_como_pedir_pasos" ADD CONSTRAINT "_sitios_v_blocks_decants_como_pedir_pasos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_decants_como_pedir"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_decants_como_pedir" ADD CONSTRAINT "_sitios_v_blocks_decants_como_pedir_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_decants_combos_combos" ADD CONSTRAINT "_sitios_v_blocks_decants_combos_combos_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_decants_combos_combos" ADD CONSTRAINT "_sitios_v_blocks_decants_combos_combos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_decants_combos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_decants_combos" ADD CONSTRAINT "_sitios_v_blocks_decants_combos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sitios_blocks_decants_que_es_order_idx" ON "sitios_blocks_decants_que_es" USING btree ("_order");
  CREATE INDEX "sitios_blocks_decants_que_es_parent_id_idx" ON "sitios_blocks_decants_que_es" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_decants_que_es_path_idx" ON "sitios_blocks_decants_que_es" USING btree ("_path");
  CREATE INDEX "sitios_blocks_decants_que_es_imagen_idx" ON "sitios_blocks_decants_que_es" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_decants_como_pedir_pasos_order_idx" ON "sitios_blocks_decants_como_pedir_pasos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_decants_como_pedir_pasos_parent_id_idx" ON "sitios_blocks_decants_como_pedir_pasos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_decants_como_pedir_order_idx" ON "sitios_blocks_decants_como_pedir" USING btree ("_order");
  CREATE INDEX "sitios_blocks_decants_como_pedir_parent_id_idx" ON "sitios_blocks_decants_como_pedir" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_decants_como_pedir_path_idx" ON "sitios_blocks_decants_como_pedir" USING btree ("_path");
  CREATE INDEX "sitios_blocks_decants_combos_combos_order_idx" ON "sitios_blocks_decants_combos_combos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_decants_combos_combos_parent_id_idx" ON "sitios_blocks_decants_combos_combos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_decants_combos_combos_imagen_idx" ON "sitios_blocks_decants_combos_combos" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_decants_combos_order_idx" ON "sitios_blocks_decants_combos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_decants_combos_parent_id_idx" ON "sitios_blocks_decants_combos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_decants_combos_path_idx" ON "sitios_blocks_decants_combos" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_decants_que_es_order_idx" ON "_sitios_v_blocks_decants_que_es" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_decants_que_es_parent_id_idx" ON "_sitios_v_blocks_decants_que_es" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_decants_que_es_path_idx" ON "_sitios_v_blocks_decants_que_es" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_decants_que_es_imagen_idx" ON "_sitios_v_blocks_decants_que_es" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_decants_como_pedir_pasos_order_idx" ON "_sitios_v_blocks_decants_como_pedir_pasos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_decants_como_pedir_pasos_parent_id_idx" ON "_sitios_v_blocks_decants_como_pedir_pasos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_decants_como_pedir_order_idx" ON "_sitios_v_blocks_decants_como_pedir" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_decants_como_pedir_parent_id_idx" ON "_sitios_v_blocks_decants_como_pedir" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_decants_como_pedir_path_idx" ON "_sitios_v_blocks_decants_como_pedir" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_decants_combos_combos_order_idx" ON "_sitios_v_blocks_decants_combos_combos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_decants_combos_combos_parent_id_idx" ON "_sitios_v_blocks_decants_combos_combos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_decants_combos_combos_imagen_idx" ON "_sitios_v_blocks_decants_combos_combos" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_decants_combos_order_idx" ON "_sitios_v_blocks_decants_combos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_decants_combos_parent_id_idx" ON "_sitios_v_blocks_decants_combos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_decants_combos_path_idx" ON "_sitios_v_blocks_decants_combos" USING btree ("_path");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
  DROP TABLE "sitios_blocks_decants_que_es" CASCADE;
  DROP TABLE "sitios_blocks_decants_como_pedir_pasos" CASCADE;
  DROP TABLE "sitios_blocks_decants_como_pedir" CASCADE;
  DROP TABLE "sitios_blocks_decants_combos_combos" CASCADE;
  DROP TABLE "sitios_blocks_decants_combos" CASCADE;
  DROP TABLE "_sitios_v_blocks_decants_que_es" CASCADE;
  DROP TABLE "_sitios_v_blocks_decants_como_pedir_pasos" CASCADE;
  DROP TABLE "_sitios_v_blocks_decants_como_pedir" CASCADE;
  DROP TABLE "_sitios_v_blocks_decants_combos_combos" CASCADE;
  DROP TABLE "_sitios_v_blocks_decants_combos" CASCADE;
  DROP TYPE "public"."enum_sitios_blocks_decants_que_es_variante";
  DROP TYPE "public"."enum_sitios_blocks_decants_como_pedir_variante";
  DROP TYPE "public"."enum_sitios_blocks_decants_combos_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_decants_que_es_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_decants_como_pedir_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_decants_combos_variante";`)
}
