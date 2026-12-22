import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * El precio promocional (tarea 3 del proyecto 4b): el monto de la promoción (`precio_promocional`) y el día en que vence
 * (`precio_promocion_hasta`) en todas las tablas que tienen un precio de `campoPrecio` (las propuestas de marca personal,
 * sus versiones y las presentaciones de los productos), y el texto de la fecha de la promoción de los ajustes
 * (`textos_de_precios_promocion_hasta`, en `sitios` y en sus versiones). Sin valores nuevos de tipos enumerados.
 *
 * Las sentencias las generó `payload migrate:create precio_promocional` (Payload 3.93.0), contra una base `axs_verif_*` con
 * todas las anteriores aplicadas, y se pasaron acá tal cual, igual que su `.json`. Sin identificadores de 64 caracteres o
 * más. Las filas que ya existen quedan con las columnas vacías: ninguna tenía promoción.
 *
 * `down()` borra las columnas, así que antes comprueba que ninguna fila tenga una promoción cargada (agregado a mano, con el
 * espíritu de D55 del proyecto 4) y, si alguna la tiene, lanza sin tocar nada: esta migración baja primero en su tanda, en su
 * propia transacción, y borrar las promociones de un cliente no es algo que una vuelta atrás tenga que hacer a escondidas. La
 * promoción hay que quitarla a mano antes de revertir. El texto de la fecha de los ajustes tampoco se borra a escondidas:
 * si algún sitio (o una versión suya) lo tiene distinto del que pone la plantilla, es que el cliente lo escribió, y `down()`
 * lanza diciendo cuántos sitios (D55 del molde de perfumerías). Vacío, o igual al de la plantilla, no frena, pero no vuelve solo:
 * la plantilla lo pone al crear un sitio, y al subir de nuevo la columna queda vacía en los sitios que ya existían. Hay que volver
 * a escribirlo en el panel (D91 del molde de marca personal).
 *
 * Desde D91 del molde de marca personal, antes que todo llama a `comprobarQueLaTandaPuedeBajar`, que corre las negativas de toda la
 * tanda de los dos moldes.
 */

/** El texto de la fecha que pone la plantilla de marca personal (`packages/cms-client/src/catalogo/marcaPersonal/plantilla.ts`). */
export const TEXTO_DE_LA_PLANTILLA = 'Hasta el {fecha}'

/**
 * Las tablas que guardan un precio y con él una promoción. `down()` mira estas; un test compara la lista con las tablas de la
 * base que tienen la columna (`migracion-precio-promocional.test.ts`), así una tabla nueva con precio no queda sin mirar.
 */
export const TABLAS_CON_PROMOCION: readonly string[] = [
  'sitios_blocks_propuestas_propuestas',
  '_sitios_v_blocks_propuestas_propuestas',
  'productos_presentaciones',
]

/**
 * Lanza, sin cambiar nada, si alguna fila de esas tablas tiene un monto de promoción o un día de vencimiento. El mensaje dice
 * la tabla y cuántos precios.
 */
export async function comprobarQueNingunPrecioTengaPromocion(db: MigrateDownArgs['db']): Promise<void> {
  for (const tabla of TABLAS_CON_PROMOCION) {
    const { rows } = await db.execute(
      sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE "precio_promocional" IS NOT NULL OR "precio_promocion_hasta" IS NOT NULL`,
    )
    const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (total > 0) {
      const cuantos = total === 1 ? 'un precio con promoción' : `${total} precios con promoción`
      throw new Error(
        `No se puede revertir el precio promocional: la tabla «${tabla}» tiene ${cuantos}. Quitá esas promociones a mano antes de revertir: la migración no borra promociones.`,
      )
    }
  }
}

/**
 * Lanza, sin cambiar nada, si algún sitio tiene el texto de la fecha de la promoción distinto del de la plantilla, en lo
 * publicado o en alguna de sus versiones. Vacío y nulo no cuentan. El mensaje dice cuántos sitios.
 */
export async function comprobarQueNingunTextoDeLaFechaEsteCambiado(db: MigrateDownArgs['db']): Promise<void> {
  const { rows } = await db.execute(sql`
    SELECT count(DISTINCT "sitio")::int AS total FROM (
      SELECT "id" AS "sitio" FROM "sitios"
        WHERE "textos_de_precios_promocion_hasta" IS NOT NULL AND "textos_de_precios_promocion_hasta" <> '' AND "textos_de_precios_promocion_hasta" <> ${TEXTO_DE_LA_PLANTILLA}
      UNION ALL
      SELECT "parent_id" AS "sitio" FROM "_sitios_v"
        WHERE "version_textos_de_precios_promocion_hasta" IS NOT NULL AND "version_textos_de_precios_promocion_hasta" <> '' AND "version_textos_de_precios_promocion_hasta" <> ${TEXTO_DE_LA_PLANTILLA}
    ) AS "cambiados"`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  const quienes = total === 1 ? '1 sitio tiene cambiado el texto' : `${total} sitios tienen cambiado el texto`
  const queHacer = total === 1 ? 'Dejá ese texto vacío o como el de la plantilla' : 'Dejá esos textos vacíos o como los de la plantilla'
  throw new Error(
    `No se puede revertir el precio promocional: ${quienes} de la fecha de la promoción («${TEXTO_DE_LA_PLANTILLA}» es el de la plantilla), en la tabla «sitios» o en sus versiones. ${queHacer} a mano antes de revertir: la migración no borra textos.`,
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_propuestas_propuestas" ADD COLUMN "precio_promocional" numeric;
  ALTER TABLE "sitios_blocks_propuestas_propuestas" ADD COLUMN "precio_promocion_hasta" timestamp(3) with time zone;
  ALTER TABLE "sitios" ADD COLUMN "textos_de_precios_promocion_hasta" varchar;
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" ADD COLUMN "precio_promocional" numeric;
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" ADD COLUMN "precio_promocion_hasta" timestamp(3) with time zone;
  ALTER TABLE "_sitios_v" ADD COLUMN "version_textos_de_precios_promocion_hasta" varchar;
  ALTER TABLE "productos_presentaciones" ADD COLUMN "precio_promocional" numeric;
  ALTER TABLE "productos_presentaciones" ADD COLUMN "precio_promocion_hasta" timestamp(3) with time zone;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_propuestas_propuestas" DROP COLUMN "precio_promocional";
  ALTER TABLE "sitios_blocks_propuestas_propuestas" DROP COLUMN "precio_promocion_hasta";
  ALTER TABLE "sitios" DROP COLUMN "textos_de_precios_promocion_hasta";
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" DROP COLUMN "precio_promocional";
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" DROP COLUMN "precio_promocion_hasta";
  ALTER TABLE "_sitios_v" DROP COLUMN "version_textos_de_precios_promocion_hasta";
  ALTER TABLE "productos_presentaciones" DROP COLUMN "precio_promocional";
  ALTER TABLE "productos_presentaciones" DROP COLUMN "precio_promocion_hasta";`)
}
