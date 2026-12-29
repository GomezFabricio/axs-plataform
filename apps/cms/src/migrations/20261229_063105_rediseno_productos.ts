import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * La foto del decant de un producto (DP5 del rediseño de los sitios de muestra y de decants): una segunda foto, el decant solo o
 * junto al frasco, que se ve en la ficha al lado de la foto 1. Una columna `imagen_del_decant_id` en `productos`, opcional y sin
 * valor por defecto, con su clave foránea a `medios` (`ON DELETE set null`, como la foto 1 y la de prueba) y su índice. `productos`
 * no tiene tabla de versiones. Los productos que ya existen quedan con la foto nula, que el contrato entrega como nula, y no cambian.
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import type`,
 * se quitaron los parámetros sin uso y `down()` empieza con las comprobaciones. Sin identificadores de 64 caracteres o más.
 *
 * **La fecha** se fijó al juntar el rediseño con cobros y el alta (nota a D12 y D30 del rediseño): se llamaba
 * `20261228_053105_rediseno_productos`, y va después de `20261229_045858_coleccion_de_altas`, la última de aquellas, en el mismo
 * orden. Las sentencias no cambiaron; el `.json` se rearmó sobre el de la colección de altas con lo que suma esta migración, y es
 * el que el CLI genera con ese esquema.
 *
 * `down()` suelta la columna y con ella la foto de cada producto: se niega, antes de tocar nada, si algún producto tiene una foto
 * del decant (`comprobarQueNingunProductoTengaFotoDelDecant`), y dice cuántos. No borra nada: hay que quitarlas a mano (el patrón
 * de D53 y D55 del molde de perfumerías). Cuando se escribió era la última registrada, la primera que baja; hoy le sigue la de las
 * variantes del rediseño (tarea 2), que baja antes y tiene su negativa primera. La primera que baja corre la comprobación de toda
 * la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal, que incluye la de esta migración, antes de la
 * de los productos, D57), y con un producto cargado se niega antes de tocar nada: un lote con todo el molde no queda a medio
 * revertir. Toda migración posterior suma sus negativas a esa tanda.
 *
 * La columna vive en la tabla que crea `20261219_202152_productos`: esa migración, al bajar, la suelta con `CASCADE` y se lleva la
 * columna y su clave foránea, y al volver a subir la crea sin ellas. Por eso esta baja antes y sube después en todo test que baje y
 * suba aquella.
 */

const NOMBRE = '20261229_063105_rediseno_productos'

/**
 * Lanza, sin cambiar nada, si algún producto tiene una foto del decant: soltar la columna la perdería. Una columna que ya no está
 * (la migración de los productos bajó antes) no tiene nada que mirar. El mensaje dice cuántos productos.
 */
export async function comprobarQueNingunProductoTengaFotoDelDecant(db: MigrateDownArgs['db']): Promise<void> {
  if (!(await existeLaColumna(db, 'productos', 'imagen_del_decant_id'))) return
  const { rows } = await db.execute(
    sql`SELECT count(*)::int AS total FROM "productos" WHERE "imagen_del_decant_id" IS NOT NULL`,
  )
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  const quienes = total === 1 ? '1 producto tiene' : `${total} productos tienen`
  throw new Error(
    `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (la foto del decant). Cambialos a mano antes de revertir: la migración no borra nada.`,
  )
}

/** Suelta la columna, sin comprobar nada: lo que hace `down()` después de sus negativas y lo que usan los tests de «lo que ya existe no cambia». */
export async function soltarLaFotoDelDecant(db: MigrateDownArgs['db']): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "productos" DROP CONSTRAINT "productos_imagen_del_decant_id_medios_id_fk";
  
  DROP INDEX "productos_imagen_del_decant_idx";
  ALTER TABLE "productos" DROP COLUMN "imagen_del_decant_id";`)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "productos" ADD COLUMN "imagen_del_decant_id" integer;
  ALTER TABLE "productos" ADD CONSTRAINT "productos_imagen_del_decant_id_medios_id_fk" FOREIGN KEY ("imagen_del_decant_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "productos_imagen_del_decant_idx" ON "productos" USING btree ("imagen_del_decant_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await soltarLaFotoDelDecant(db)
}
