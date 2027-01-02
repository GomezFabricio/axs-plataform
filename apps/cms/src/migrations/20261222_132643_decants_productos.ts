import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los campos de decants de la colección de productos (diseño del sitio de decants, sección 6.1 y 6.5): las notas simples y
 * el «para cuándo» (momentos y estaciones, cada uno con su tabla de lista), la frase, el número de botella y la foto de prueba
 * (con `ON DELETE SET NULL`: borrar la foto no borra el producto). Todo nulo o vacío: las filas de hoy no cambian y Acosta y
 * Casa Benítez siguen igual. `genero` y `familia` siguen `NOT NULL` hasta la tarea que los vuelve opcionales (H3 del preflight).
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual. Su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con
 * `import type`, se quitaron los parámetros sin uso, y `down()` empieza con las comprobaciones. Sin identificadores de 64
 * caracteres o más.
 *
 * `down()` suelta las tablas de las listas y las columnas, y con ellas lo que tengan: no lo hace si algún producto tiene un dato
 * de decants (`comprobarQueNingunProductoTengaDatosDeDecants`), y dice cuántos. No borra nada: hay que vaciarlos a mano (el
 * patrón de D53 y D55 del molde de perfumerías). Además corre la comprobación de toda la tanda
 * (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal): con un producto cargado se niega antes de tocar nada, así un
 * lote con todo el molde no queda a medio revertir. Cuando se escribió era la última registrada y la primera que bajaba; hoy le
 * siguen las de `medios`, género y familia, el catálogo, las secciones, el molde y la nota de la pasarela
 * (`20261227_174309_decants_pasarela_nota` es la última y baja primero), y esta conserva la comprobación por si quedaron en lotes
 * distintos. Toda migración posterior suma sus negativas a esa tanda.
 */

const NOMBRE = '20261222_132643_decants_productos'

/** Las tablas de las listas de esta migración: de ellas cuelgan las notas simples, los momentos y las estaciones. */
const TABLAS_DE_LAS_LISTAS = [
  { tabla: 'productos_notas_simples', padre: '_parent_id', que: 'notas simples' },
  { tabla: 'productos_para_cuando_momentos', padre: 'parent_id', que: 'momentos' },
  { tabla: 'productos_para_cuando_estaciones', padre: 'parent_id', que: 'estaciones' },
] as const

/** Las columnas nuevas de `productos`: el dato que perdería quien tenga alguna cargada. */
const COLUMNAS_DE_PRODUCTOS = [
  { columna: 'para_cuando_frase', que: 'frase de «para cuándo»' },
  { columna: 'numero_de_botella', que: 'número de botella' },
  { columna: 'imagen_de_prueba_id', que: 'foto de prueba' },
] as const

/**
 * Lanza, sin cambiar nada, si algún producto tiene un dato que esta migración soltaría al bajar: una nota simple, un momento,
 * una estación, la frase, el número de botella o la foto de prueba. El mensaje dice cuántos productos y qué datos.
 */
export async function comprobarQueNingunProductoTengaDatosDeDecants(db: MigrateDownArgs['db']): Promise<void> {
  const conDatos = new Set<number>()
  const queHay: string[] = []
  // Cada tabla y cada columna corre solo mientras siga en la base: la de una migración que ya bajó (o la de `productos`, si
  // bajó la que la crea) no tiene nada que mirar.
  for (const { tabla, padre, que } of TABLAS_DE_LAS_LISTAS) {
    if (!(await existeLaTabla(db, tabla))) continue
    const { rows } = await db.execute(sql`SELECT DISTINCT ${sql.identifier(padre)} AS id FROM ${sql.identifier(tabla)}`)
    if (rows.length > 0) queHay.push(que)
    for (const fila of rows) conDatos.add(Number((fila as { id: unknown }).id))
  }
  for (const { columna, que } of COLUMNAS_DE_PRODUCTOS) {
    if (!(await existeLaColumna(db, 'productos', columna))) continue
    const { rows } = await db.execute(sql`SELECT "id" FROM "productos" WHERE ${sql.identifier(columna)} IS NOT NULL`)
    if (rows.length > 0) queHay.push(que)
    for (const fila of rows) conDatos.add(Number((fila as { id: unknown }).id))
  }
  const total = conDatos.size
  if (total === 0) return
  const quienes = total === 1 ? '1 producto tiene' : `${total} productos tienen`
  throw new Error(
    `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (${queHay.join(', ')}). Cambialos a mano antes de revertir: la migración no borra nada.`,
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_productos_para_cuando_momentos" AS ENUM('dia', 'noche');
  CREATE TYPE "public"."enum_productos_para_cuando_estaciones" AS ENUM('primavera', 'verano', 'otono', 'invierno');
  CREATE TABLE "productos_notas_simples" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nota" varchar NOT NULL
  );
  
  CREATE TABLE "productos_para_cuando_momentos" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_productos_para_cuando_momentos",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "productos_para_cuando_estaciones" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_productos_para_cuando_estaciones",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "productos" ADD COLUMN "para_cuando_frase" varchar;
  ALTER TABLE "productos" ADD COLUMN "imagen_de_prueba_id" integer;
  ALTER TABLE "productos" ADD COLUMN "numero_de_botella" varchar;
  ALTER TABLE "productos_notas_simples" ADD CONSTRAINT "productos_notas_simples_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "productos_para_cuando_momentos" ADD CONSTRAINT "productos_para_cuando_momentos_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "productos_para_cuando_estaciones" ADD CONSTRAINT "productos_para_cuando_estaciones_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "productos_notas_simples_order_idx" ON "productos_notas_simples" USING btree ("_order");
  CREATE INDEX "productos_notas_simples_parent_id_idx" ON "productos_notas_simples" USING btree ("_parent_id");
  CREATE INDEX "productos_para_cuando_momentos_order_idx" ON "productos_para_cuando_momentos" USING btree ("order");
  CREATE INDEX "productos_para_cuando_momentos_parent_idx" ON "productos_para_cuando_momentos" USING btree ("parent_id");
  CREATE INDEX "productos_para_cuando_estaciones_order_idx" ON "productos_para_cuando_estaciones" USING btree ("order");
  CREATE INDEX "productos_para_cuando_estaciones_parent_idx" ON "productos_para_cuando_estaciones" USING btree ("parent_id");
  ALTER TABLE "productos" ADD CONSTRAINT "productos_imagen_de_prueba_id_medios_id_fk" FOREIGN KEY ("imagen_de_prueba_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "productos_imagen_de_prueba_idx" ON "productos" USING btree ("imagen_de_prueba_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "productos_notas_simples" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "productos_para_cuando_momentos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "productos_para_cuando_estaciones" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "productos_notas_simples" CASCADE;
  DROP TABLE "productos_para_cuando_momentos" CASCADE;
  DROP TABLE "productos_para_cuando_estaciones" CASCADE;
  ALTER TABLE "productos" DROP CONSTRAINT "productos_imagen_de_prueba_id_medios_id_fk";
  
  DROP INDEX "productos_imagen_de_prueba_idx";
  ALTER TABLE "productos" DROP COLUMN "para_cuando_frase";
  ALTER TABLE "productos" DROP COLUMN "imagen_de_prueba_id";
  ALTER TABLE "productos" DROP COLUMN "numero_de_botella";
  DROP TYPE "public"."enum_productos_para_cuando_momentos";
  DROP TYPE "public"."enum_productos_para_cuando_estaciones";`)
}
