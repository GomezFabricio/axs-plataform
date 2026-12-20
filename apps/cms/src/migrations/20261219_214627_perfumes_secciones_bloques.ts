import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueNoHayProductos } from './20261219_202152_productos'
import { comprobarQueNingunaFilaUsaLosValoresNuevos } from './20261219_214626_perfumes_secciones_valores'

/**
 * Las tablas de las cuatro secciones de productos del molde de perfumes (tarea 4 del proyecto 4b): catálogo, destacados,
 * promociones y local, con la lista de horarios del local y sus versiones; sus tipos enumerados propios (la variante de cada
 * una); y `sitios_rels` y `_sitios_v_rels`, donde Payload guarda los productos elegidos de los destacados (una relación con la
 * colección de productos). Todo nullable, como las demás columnas de `sitios` (un borrador puede quedar a medias).
 *
 * Generada con `payload migrate:create` (Payload 3.93.0), contra una base `axs_verif_*` propia con todas las migraciones
 * anteriores aplicadas. Cambios a mano: los tipos se importan con `import type` y se quitaron los parámetros sin uso; y el CLI
 * generó una sola migración que además sumaba los cuatro destinos nuevos de una acción. Esos `ALTER TYPE ... ADD VALUE`, y en
 * `down()` el rearmado del tipo, se pasaron a `20261219_214626_perfumes_secciones_valores`, que corre antes (D39 del molde de
 * perfumerías). Esta migración no usa ninguno de esos valores. Sin identificadores de 64 caracteres o más.
 *
 * `down()` es la primera de la tanda en bajar y, antes de tocar nada (agregado a mano, el patrón de D55 del proyecto 4), se
 * niega si alguna fila usa un valor que agregó la de valores (sin eso, soltaría sus tablas y después la de valores no podría
 * bajar: la tanda quedaría a medio revertir) y si hay alguna sección de productos guardada, publicada o en una versión
 * (`comprobarQueNoHaySeccionesDeProductos`): soltar sus tablas borraría lo que cargó el cliente.
 *
 * Además, antes que todo, se niega si hay algún producto cargado (`comprobarQueNoHayProductos`, la de
 * `20261219_202152_productos`): en producción todas las migraciones del molde de perfumes pueden caer en un solo lote, y
 * `migrate:down` las bajaría una por una hasta negarse recién en la de productos, con el lote a medio revertir (D57). Desde la tarea
 * 6 la última registrada es `20261220_014227_lujo_bloques`, que hace la misma comprobación; esta la conserva por si las del molde
 * quedaron en dos lotes: la primera que baja del lote más viejo también se niega (D62).
 */

/** Las tablas de las secciones de productos, con sus versiones. Las de las listas de adentro y las relaciones cuelgan de ellas. */
export const TABLAS_DE_LAS_SECCIONES = [
  'sitios_blocks_catalogo',
  'sitios_blocks_destacados',
  'sitios_blocks_promociones',
  'sitios_blocks_local',
  '_sitios_v_blocks_catalogo',
  '_sitios_v_blocks_destacados',
  '_sitios_v_blocks_promociones',
  '_sitios_v_blocks_local',
]

/** Lanza, sin cambiar nada, si alguna de esas tablas tiene filas. El mensaje dice la tabla y cuántas. */
export async function comprobarQueNoHaySeccionesDeProductos(db: MigrateDownArgs['db']): Promise<void> {
  for (const tabla of TABLAS_DE_LAS_SECCIONES) {
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`)
    const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (total > 0) {
      const cuantas = total === 1 ? 'tiene 1 sección guardada. Quitala' : `tiene ${total} secciones guardadas. Quitalas`
      throw new Error(
        `No se pueden revertir las secciones de productos: la tabla «${tabla}» ${cuantas} a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sitios_blocks_catalogo_variante" AS ENUM('grilla', 'lista');
  CREATE TYPE "public"."enum_sitios_blocks_destacados_variante" AS ENUM('protagonista', 'tira');
  CREATE TYPE "public"."enum_sitios_blocks_promociones_variante" AS ENUM('precios', 'vitrina');
  CREATE TYPE "public"."enum_sitios_blocks_local_variante" AS ENUM('fotoYDatos', 'datos');
  CREATE TYPE "public"."enum__sitios_v_blocks_catalogo_variante" AS ENUM('grilla', 'lista');
  CREATE TYPE "public"."enum__sitios_v_blocks_destacados_variante" AS ENUM('protagonista', 'tira');
  CREATE TYPE "public"."enum__sitios_v_blocks_promociones_variante" AS ENUM('precios', 'vitrina');
  CREATE TYPE "public"."enum__sitios_v_blocks_local_variante" AS ENUM('fotoYDatos', 'datos');
  CREATE TABLE "sitios_blocks_catalogo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_catalogo_variante" DEFAULT 'grilla',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"mostrar_filtros" boolean DEFAULT true,
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"mensaje_de_consulta" varchar,
  	"textos_todos" varchar,
  	"textos_ver_mas" varchar,
  	"textos_sin_resultados" varchar,
  	"textos_consultar" varchar,
  	"textos_salida" varchar,
  	"textos_corazon" varchar,
  	"textos_fondo" varchar,
  	"textos_cerrar" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_destacados" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_destacados_variante" DEFAULT 'protagonista',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"mensaje_de_consulta" varchar,
  	"textos_consultar" varchar,
  	"textos_salida" varchar,
  	"textos_corazon" varchar,
  	"textos_fondo" varchar,
  	"textos_cerrar" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_promociones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_promociones_variante" DEFAULT 'precios',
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
  
  CREATE TABLE "sitios_blocks_local_horarios" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"dias" varchar,
  	"horas" varchar
  );
  
  CREATE TABLE "sitios_blocks_local" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_local_variante" DEFAULT 'fotoYDatos',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"direccion" varchar,
  	"referencia" varchar,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"imagen_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"productos_id" integer
  );
  
  CREATE TABLE "_sitios_v_blocks_catalogo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_catalogo_variante" DEFAULT 'grilla',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"mostrar_filtros" boolean DEFAULT true,
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"mensaje_de_consulta" varchar,
  	"textos_todos" varchar,
  	"textos_ver_mas" varchar,
  	"textos_sin_resultados" varchar,
  	"textos_consultar" varchar,
  	"textos_salida" varchar,
  	"textos_corazon" varchar,
  	"textos_fondo" varchar,
  	"textos_cerrar" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_destacados" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_destacados_variante" DEFAULT 'protagonista',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"mensaje_de_consulta" varchar,
  	"textos_consultar" varchar,
  	"textos_salida" varchar,
  	"textos_corazon" varchar,
  	"textos_fondo" varchar,
  	"textos_cerrar" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_promociones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_promociones_variante" DEFAULT 'precios',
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
  
  CREATE TABLE "_sitios_v_blocks_local_horarios" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"dias" varchar,
  	"horas" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_local" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_local_variante" DEFAULT 'fotoYDatos',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"direccion" varchar,
  	"referencia" varchar,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"imagen_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"productos_id" integer
  );
  
  ALTER TABLE "sitios_blocks_catalogo" ADD CONSTRAINT "sitios_blocks_catalogo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_destacados" ADD CONSTRAINT "sitios_blocks_destacados_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_promociones" ADD CONSTRAINT "sitios_blocks_promociones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_local_horarios" ADD CONSTRAINT "sitios_blocks_local_horarios_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_local"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_local" ADD CONSTRAINT "sitios_blocks_local_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_local" ADD CONSTRAINT "sitios_blocks_local_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_rels" ADD CONSTRAINT "sitios_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_rels" ADD CONSTRAINT "sitios_rels_productos_fk" FOREIGN KEY ("productos_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD CONSTRAINT "_sitios_v_blocks_catalogo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_destacados" ADD CONSTRAINT "_sitios_v_blocks_destacados_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_promociones" ADD CONSTRAINT "_sitios_v_blocks_promociones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_local_horarios" ADD CONSTRAINT "_sitios_v_blocks_local_horarios_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_local"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_local" ADD CONSTRAINT "_sitios_v_blocks_local_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_local" ADD CONSTRAINT "_sitios_v_blocks_local_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_rels" ADD CONSTRAINT "_sitios_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_rels" ADD CONSTRAINT "_sitios_v_rels_productos_fk" FOREIGN KEY ("productos_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sitios_blocks_catalogo_order_idx" ON "sitios_blocks_catalogo" USING btree ("_order");
  CREATE INDEX "sitios_blocks_catalogo_parent_id_idx" ON "sitios_blocks_catalogo" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_catalogo_path_idx" ON "sitios_blocks_catalogo" USING btree ("_path");
  CREATE INDEX "sitios_blocks_destacados_order_idx" ON "sitios_blocks_destacados" USING btree ("_order");
  CREATE INDEX "sitios_blocks_destacados_parent_id_idx" ON "sitios_blocks_destacados" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_destacados_path_idx" ON "sitios_blocks_destacados" USING btree ("_path");
  CREATE INDEX "sitios_blocks_promociones_order_idx" ON "sitios_blocks_promociones" USING btree ("_order");
  CREATE INDEX "sitios_blocks_promociones_parent_id_idx" ON "sitios_blocks_promociones" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_promociones_path_idx" ON "sitios_blocks_promociones" USING btree ("_path");
  CREATE INDEX "sitios_blocks_local_horarios_order_idx" ON "sitios_blocks_local_horarios" USING btree ("_order");
  CREATE INDEX "sitios_blocks_local_horarios_parent_id_idx" ON "sitios_blocks_local_horarios" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_local_order_idx" ON "sitios_blocks_local" USING btree ("_order");
  CREATE INDEX "sitios_blocks_local_parent_id_idx" ON "sitios_blocks_local" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_local_path_idx" ON "sitios_blocks_local" USING btree ("_path");
  CREATE INDEX "sitios_blocks_local_imagen_idx" ON "sitios_blocks_local" USING btree ("imagen_id");
  CREATE INDEX "sitios_rels_order_idx" ON "sitios_rels" USING btree ("order");
  CREATE INDEX "sitios_rels_parent_idx" ON "sitios_rels" USING btree ("parent_id");
  CREATE INDEX "sitios_rels_path_idx" ON "sitios_rels" USING btree ("path");
  CREATE INDEX "sitios_rels_productos_id_idx" ON "sitios_rels" USING btree ("productos_id");
  CREATE INDEX "_sitios_v_blocks_catalogo_order_idx" ON "_sitios_v_blocks_catalogo" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_catalogo_parent_id_idx" ON "_sitios_v_blocks_catalogo" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_catalogo_path_idx" ON "_sitios_v_blocks_catalogo" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_destacados_order_idx" ON "_sitios_v_blocks_destacados" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_destacados_parent_id_idx" ON "_sitios_v_blocks_destacados" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_destacados_path_idx" ON "_sitios_v_blocks_destacados" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_promociones_order_idx" ON "_sitios_v_blocks_promociones" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_promociones_parent_id_idx" ON "_sitios_v_blocks_promociones" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_promociones_path_idx" ON "_sitios_v_blocks_promociones" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_local_horarios_order_idx" ON "_sitios_v_blocks_local_horarios" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_local_horarios_parent_id_idx" ON "_sitios_v_blocks_local_horarios" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_local_order_idx" ON "_sitios_v_blocks_local" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_local_parent_id_idx" ON "_sitios_v_blocks_local" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_local_path_idx" ON "_sitios_v_blocks_local" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_local_imagen_idx" ON "_sitios_v_blocks_local" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_rels_order_idx" ON "_sitios_v_rels" USING btree ("order");
  CREATE INDEX "_sitios_v_rels_parent_idx" ON "_sitios_v_rels" USING btree ("parent_id");
  CREATE INDEX "_sitios_v_rels_path_idx" ON "_sitios_v_rels" USING btree ("path");
  CREATE INDEX "_sitios_v_rels_productos_id_idx" ON "_sitios_v_rels" USING btree ("productos_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueNoHayProductos(db)
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await comprobarQueNoHaySeccionesDeProductos(db)
  await db.execute(sql`
  DROP TABLE "sitios_blocks_catalogo" CASCADE;
  DROP TABLE "sitios_blocks_destacados" CASCADE;
  DROP TABLE "sitios_blocks_promociones" CASCADE;
  DROP TABLE "sitios_blocks_local_horarios" CASCADE;
  DROP TABLE "sitios_blocks_local" CASCADE;
  DROP TABLE "sitios_rels" CASCADE;
  DROP TABLE "_sitios_v_blocks_catalogo" CASCADE;
  DROP TABLE "_sitios_v_blocks_destacados" CASCADE;
  DROP TABLE "_sitios_v_blocks_promociones" CASCADE;
  DROP TABLE "_sitios_v_blocks_local_horarios" CASCADE;
  DROP TABLE "_sitios_v_blocks_local" CASCADE;
  DROP TABLE "_sitios_v_rels" CASCADE;
  DROP TYPE "public"."enum_sitios_blocks_catalogo_variante";
  DROP TYPE "public"."enum_sitios_blocks_destacados_variante";
  DROP TYPE "public"."enum_sitios_blocks_promociones_variante";
  DROP TYPE "public"."enum_sitios_blocks_local_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_catalogo_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_destacados_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_promociones_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_local_variante";`)
}
