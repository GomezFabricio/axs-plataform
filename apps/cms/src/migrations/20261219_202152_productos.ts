import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Las tablas de la colección de productos (tarea 2 del proyecto 4b): `productos` y sus presentaciones, con los tipos
 * enumerados propios del género y de la familia olfativa, y el parámetro `maximoDeProductos`
 * (`parametros.maximo_de_productos`, obligatorio, en 300 por defecto: la fila que ya existe lo toma sin que nadie lo cargue).
 * El cliente y la foto se sueltan con `ON DELETE set null`, como en las fotos: borrar un cliente deja sus productos sin
 * cliente, y una foto en uso por un producto no se borra (la guardia de `archivosDeClienta.ts`).
 *
 * Generada con `payload migrate:create productos_permisos_valores` (Payload 3.93.0), contra una base `axs_verif_*` con todas
 * las anteriores aplicadas. Cambios a mano: los tipos se importan con `import type` y se quitaron los parámetros sin uso; y
 * el CLI generó una sola migración que además sumaba los dos permisos nuevos al tipo de los permisos de un perfil. Esos
 * `ALTER TYPE ... ADD VALUE`, y en `down()` el rearmado de ese tipo, se pasaron a
 * `20261219_202150_productos_permisos_valores`, que corre antes (D39 del molde de perfumerías). Esta migración no usa
 * ninguno de esos valores: los tipos que crea son nuevos y nacen en su transacción. Su `.json` es el que generó el CLI.
 * Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta las tablas y la columna del parámetro con su valor, pero antes se niega, sin tocar nada, si `productos`
 * tiene alguna fila (agregado a mano, con el espíritu de D55 del proyecto 4). Payload revierte cada migración en su propia
 * transacción y corta en la primera que falla: sin esta comprobación, revertir un lote con las de la tarea 1 y un sitio de
 * molde `perfumes` borraría el catálogo y recién después se negaría la de valores de perfumes. Los productos hay que
 * sacarlos a mano antes de revertir.
 */

/** Lanza, sin cambiar nada, si hay algún producto cargado. El mensaje dice cuántos y qué hacer. */
export async function comprobarQueNoHayProductos(db: MigrateDownArgs['db']): Promise<void> {
  const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM "productos"`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  const cuantos = total === 1 ? '1 producto' : `${total} productos`
  const queHacer = total === 1 ? 'Pasalo a mano a otro lado o borralo' : 'Pasalos a mano a otro lado o borralos'
  throw new Error(
    `No se puede revertir la colección de productos: la tabla «productos» tiene ${cuantos}. ${queHacer} antes de revertir: la migración no borra productos.`,
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_productos_genero" AS ENUM('femenino', 'masculino', 'unisex');
  CREATE TYPE "public"."enum_productos_familia" AS ENUM('floral', 'frutal', 'citrica', 'amaderada', 'oriental', 'gourmand', 'aromatica', 'acuatica', 'chipre');
  CREATE TABLE "productos_presentaciones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"etiqueta" varchar NOT NULL,
  	"precio_monto" numeric,
  	"precio_desde" boolean DEFAULT false
  );
  
  CREATE TABLE "productos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"nombre" varchar NOT NULL,
  	"casa" varchar NOT NULL,
  	"descripcion" varchar,
  	"genero" "enum_productos_genero" NOT NULL,
  	"familia" "enum_productos_familia" NOT NULL,
  	"notas_salida" varchar,
  	"notas_corazon" varchar,
  	"notas_fondo" varchar,
  	"imagen_id" integer,
  	"activo" boolean DEFAULT true,
  	"de_ejemplo" boolean DEFAULT false,
  	"clienta_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "parametros" ADD COLUMN "maximo_de_productos" numeric DEFAULT 300 NOT NULL;
  ALTER TABLE "productos_presentaciones" ADD CONSTRAINT "productos_presentaciones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "productos" ADD CONSTRAINT "productos_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "productos" ADD CONSTRAINT "productos_clienta_id_clientas_id_fk" FOREIGN KEY ("clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "productos_presentaciones_order_idx" ON "productos_presentaciones" USING btree ("_order");
  CREATE INDEX "productos_presentaciones_parent_id_idx" ON "productos_presentaciones" USING btree ("_parent_id");
  CREATE INDEX "productos__order_idx" ON "productos" USING btree ("_order");
  CREATE INDEX "productos_imagen_idx" ON "productos" USING btree ("imagen_id");
  CREATE INDEX "productos_clienta_idx" ON "productos" USING btree ("clienta_id");
  CREATE INDEX "productos_updated_at_idx" ON "productos" USING btree ("updated_at");
  CREATE INDEX "productos_created_at_idx" ON "productos" USING btree ("created_at");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   DROP TABLE "productos_presentaciones" CASCADE;
  DROP TABLE "productos" CASCADE;
  ALTER TABLE "parametros" DROP COLUMN "maximo_de_productos";
  DROP TYPE "public"."enum_productos_genero";
  DROP TYPE "public"."enum_productos_familia";`)
}
