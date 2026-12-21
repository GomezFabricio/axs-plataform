import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueNoHayProductos } from './20261219_202152_productos'
import { comprobarQueNingunaFilaUsaLosValoresNuevos } from './20261220_014226_lujo_valores'

/**
 * Las tablas de las dos secciones de lujo (tarea 6 del proyecto 4b): la pasarela de productos (`sitios_pasarela`, con su lista de
 * diapositivas; el bloque lleva `dbName` para que sus nombres entren en los 63 caracteres) y el producto estrella
 * (`sitios_blocks_producto_estrella`, con su lista de momentos), con sus versiones y sus tipos enumerados propios (la variante de
 * cada una). Cada diapositiva y el producto estrella nombran un producto con una clave foránea a `productos` (`ON DELETE set null`).
 * Todo nullable, como las demás columnas de `sitios` (un borrador puede quedar a medias).
 *
 * Generada con `payload migrate:create` (Payload 3.93.0), contra una base `axs_verif_*` propia con todas las migraciones anteriores
 * aplicadas. Cambios a mano: los tipos se importan con `import type` y se quitaron los parámetros sin uso; y el CLI generó una sola
 * migración que además sumaba los valores nuevos del molde, las paletas y el destino de una acción. Esos `ALTER TYPE ... ADD VALUE`,
 * y en `down()` el rearmado de los tipos, se pasaron a `20261220_014226_lujo_valores`, que corre antes (D39 del molde de
 * perfumerías). Esta migración no usa ninguno de esos valores. Sin identificadores de 64 caracteres o más.
 *
 * `down()` es la primera de la tanda en bajar y, antes de tocar nada (agregado a mano, el patrón de D55 del proyecto 4), se niega si
 * alguna fila usa un valor que agregó la de valores (sin eso, soltaría sus tablas y después la de valores no podría bajar: la tanda
 * quedaría a medio revertir) y si hay alguna sección de lujo guardada, publicada o en una versión
 * (`comprobarQueNoHaySeccionesDeLujo`): soltar sus tablas borraría lo que armó Axs para un cliente.
 *
 * Además, antes que todo, se niega si hay algún producto cargado (`comprobarQueNoHayProductos`, la de `20261219_202152_productos`):
 * en producción todas las migraciones del molde de perfumes pueden caer en un solo lote, y `migrate:down` las bajaría una por una
 * hasta negarse recién en la de productos, con el lote a medio revertir. Fue la última registrada hasta la paleta oscura de
 * Sabrina (`20261221_161718_paleta_oscura_de_sabrina`, tarea 15b del molde de marca personal), que ahora es la primera que baja y
 * hace la misma comprobación (lo fija `migracion-secciones-de-productos.test.ts`). Esta la conserva, como la de bloques de las
 * secciones de productos: si quedaron en lotes distintos, cada lote baja entero o no baja (D57, D62).
 */

/** Las tablas de las secciones de lujo, con sus versiones. Las de las listas de adentro cuelgan de ellas. */
export const TABLAS_DE_LAS_SECCIONES_DE_LUJO = [
  'sitios_pasarela',
  'sitios_blocks_producto_estrella',
  '_sitios_pasarela_v',
  '_sitios_v_blocks_producto_estrella',
]

/** Lanza, sin cambiar nada, si alguna de esas tablas tiene filas. El mensaje dice la tabla y cuántas. */
export async function comprobarQueNoHaySeccionesDeLujo(db: MigrateDownArgs['db']): Promise<void> {
  for (const tabla of TABLAS_DE_LAS_SECCIONES_DE_LUJO) {
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`)
    const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (total > 0) {
      const cuantas = total === 1 ? 'tiene 1 sección guardada. Quitala' : `tiene ${total} secciones guardadas. Quitalas`
      throw new Error(
        `No se pueden revertir las secciones de lujo: la tabla «${tabla}» ${cuantas} a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_sitios_pasarela_variante" AS ENUM('escenario');
  CREATE TYPE "public"."enum_sitios_blocks_producto_estrella_variante" AS ENUM('secuencia');
  CREATE TYPE "public"."enum__sitios_pasarela_v_variante" AS ENUM('escenario');
  CREATE TYPE "public"."enum__sitios_v_blocks_producto_estrella_variante" AS ENUM('secuencia');
  CREATE TABLE "sitios_pasarela_diapositivas" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"producto_id" integer,
  	"material" varchar
  );
  CREATE TABLE "sitios_pasarela" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_pasarela_variante" DEFAULT 'escenario',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"mensaje_de_consulta" varchar,
  	"textos_consultar" varchar,
  	"textos_anterior" varchar,
  	"textos_siguiente" varchar,
  	"block_name" varchar
  );
  CREATE TABLE "sitios_blocks_producto_estrella_momentos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"texto" varchar
  );
  CREATE TABLE "sitios_blocks_producto_estrella" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_producto_estrella_variante" DEFAULT 'secuencia',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"producto_id" integer,
  	"material" varchar,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"block_name" varchar
  );
  CREATE TABLE "_sitios_pasarela_v_diapositivas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"producto_id" integer,
  	"material" varchar,
  	"_uuid" varchar
  );
  CREATE TABLE "_sitios_pasarela_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_pasarela_v_variante" DEFAULT 'escenario',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"mensaje_de_consulta" varchar,
  	"textos_consultar" varchar,
  	"textos_anterior" varchar,
  	"textos_siguiente" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  CREATE TABLE "_sitios_v_blocks_producto_estrella_momentos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"texto" varchar,
  	"_uuid" varchar
  );
  CREATE TABLE "_sitios_v_blocks_producto_estrella" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_producto_estrella_variante" DEFAULT 'secuencia',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"producto_id" integer,
  	"material" varchar,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  ALTER TABLE "sitios_pasarela_diapositivas" ADD CONSTRAINT "sitios_pasarela_diapositivas_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_pasarela_diapositivas" ADD CONSTRAINT "sitios_pasarela_diapositivas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_pasarela"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_pasarela" ADD CONSTRAINT "sitios_pasarela_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_producto_estrella_momentos" ADD CONSTRAINT "sitios_blocks_producto_estrella_momentos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_producto_estrella"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_producto_estrella" ADD CONSTRAINT "sitios_blocks_producto_estrella_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_producto_estrella" ADD CONSTRAINT "sitios_blocks_producto_estrella_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_pasarela_v_diapositivas" ADD CONSTRAINT "_sitios_pasarela_v_diapositivas_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_pasarela_v_diapositivas" ADD CONSTRAINT "_sitios_pasarela_v_diapositivas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_pasarela_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_pasarela_v" ADD CONSTRAINT "_sitios_pasarela_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_producto_estrella_momentos" ADD CONSTRAINT "_sitios_v_blocks_producto_estrella_momentos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_producto_estrella"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_producto_estrella" ADD CONSTRAINT "_sitios_v_blocks_producto_estrella_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_producto_estrella" ADD CONSTRAINT "_sitios_v_blocks_producto_estrella_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sitios_pasarela_diapositivas_order_idx" ON "sitios_pasarela_diapositivas" USING btree ("_order");
  CREATE INDEX "sitios_pasarela_diapositivas_parent_id_idx" ON "sitios_pasarela_diapositivas" USING btree ("_parent_id");
  CREATE INDEX "sitios_pasarela_diapositivas_producto_idx" ON "sitios_pasarela_diapositivas" USING btree ("producto_id");
  CREATE INDEX "sitios_pasarela_order_idx" ON "sitios_pasarela" USING btree ("_order");
  CREATE INDEX "sitios_pasarela_parent_id_idx" ON "sitios_pasarela" USING btree ("_parent_id");
  CREATE INDEX "sitios_pasarela_path_idx" ON "sitios_pasarela" USING btree ("_path");
  CREATE INDEX "sitios_blocks_producto_estrella_momentos_order_idx" ON "sitios_blocks_producto_estrella_momentos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_producto_estrella_momentos_parent_id_idx" ON "sitios_blocks_producto_estrella_momentos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_producto_estrella_order_idx" ON "sitios_blocks_producto_estrella" USING btree ("_order");
  CREATE INDEX "sitios_blocks_producto_estrella_parent_id_idx" ON "sitios_blocks_producto_estrella" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_producto_estrella_path_idx" ON "sitios_blocks_producto_estrella" USING btree ("_path");
  CREATE INDEX "sitios_blocks_producto_estrella_producto_idx" ON "sitios_blocks_producto_estrella" USING btree ("producto_id");
  CREATE INDEX "_sitios_pasarela_v_diapositivas_order_idx" ON "_sitios_pasarela_v_diapositivas" USING btree ("_order");
  CREATE INDEX "_sitios_pasarela_v_diapositivas_parent_id_idx" ON "_sitios_pasarela_v_diapositivas" USING btree ("_parent_id");
  CREATE INDEX "_sitios_pasarela_v_diapositivas_producto_idx" ON "_sitios_pasarela_v_diapositivas" USING btree ("producto_id");
  CREATE INDEX "_sitios_pasarela_v_order_idx" ON "_sitios_pasarela_v" USING btree ("_order");
  CREATE INDEX "_sitios_pasarela_v_parent_id_idx" ON "_sitios_pasarela_v" USING btree ("_parent_id");
  CREATE INDEX "_sitios_pasarela_v_path_idx" ON "_sitios_pasarela_v" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_producto_estrella_momentos_order_idx" ON "_sitios_v_blocks_producto_estrella_momentos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_producto_estrella_momentos_parent_id_idx" ON "_sitios_v_blocks_producto_estrella_momentos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_producto_estrella_order_idx" ON "_sitios_v_blocks_producto_estrella" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_producto_estrella_parent_id_idx" ON "_sitios_v_blocks_producto_estrella" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_producto_estrella_path_idx" ON "_sitios_v_blocks_producto_estrella" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_producto_estrella_producto_idx" ON "_sitios_v_blocks_producto_estrella" USING btree ("producto_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueNoHayProductos(db)
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await comprobarQueNoHaySeccionesDeLujo(db)
  await db.execute(sql`
  DROP TABLE "sitios_pasarela_diapositivas" CASCADE;
  DROP TABLE "sitios_pasarela" CASCADE;
  DROP TABLE "sitios_blocks_producto_estrella_momentos" CASCADE;
  DROP TABLE "sitios_blocks_producto_estrella" CASCADE;
  DROP TABLE "_sitios_pasarela_v_diapositivas" CASCADE;
  DROP TABLE "_sitios_pasarela_v" CASCADE;
  DROP TABLE "_sitios_v_blocks_producto_estrella_momentos" CASCADE;
  DROP TABLE "_sitios_v_blocks_producto_estrella" CASCADE;
  DROP TYPE "public"."enum_sitios_pasarela_variante";
  DROP TYPE "public"."enum_sitios_blocks_producto_estrella_variante";
  DROP TYPE "public"."enum__sitios_pasarela_v_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_producto_estrella_variante";`)
}
