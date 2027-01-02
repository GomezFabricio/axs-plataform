import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * El género y la familia olfativa de un producto dejan de ser obligatorios en la tabla (diseño del sitio de decants, secciones 6.3
 * y 6.5; H3 del preflight: se suelta junto con el `required` de la colección, no antes). Los pide una regla de cada guardado para
 * todo cliente cuyo molde no los declara opcionales, así que ningún sitio que ya existe recibe un producto sin género. Toda fila de
 * hoy los tiene: no cambia ninguna.
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import
 * type`, se quitaron los parámetros sin uso y `down()` empieza con las comprobaciones.
 *
 * `down()` vuelve a poner `NOT NULL`, y Postgres no lo hace con una fila sin valor: se niega antes de tocar nada si algún producto
 * tiene el género o la familia sin elegir (`comprobarQueNingunProductoTengaGeneroOFamiliaSinElegir`) y dice cuántos. No inventa un
 * valor ni borra nada: hay que elegirlos a mano (el patrón de D53 y D55 del molde de perfumerías). Además corre la comprobación de
 * toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal, que incluye la de esta migración entre las
 * suyas): con un producto cargado se niega antes de tocar nada, así un lote con todo el molde no queda a medio revertir. Cuando se
 * escribió era la última registrada y la primera que bajaba; hoy le siguen el catálogo, las secciones, el molde y la nota de la
 * pasarela (`20261227_174309_decants_pasarela_nota` es la última y baja primero), y esta conserva la comprobación por si quedaron
 * en lotes distintos. Toda migración posterior suma sus negativas a esa tanda.
 */

const NOMBRE = '20261222_144416_decants_genero_y_familia'

/**
 * Lanza, sin cambiar nada, si algún producto tiene el género o la familia sin elegir: volver a hacerlos obligatorios dejaría la
 * migración a medias, y un valor inventado para cumplir con el campo es justo lo que el sitio de decants no hace. El mensaje dice
 * cuántos productos.
 */
export async function comprobarQueNingunProductoTengaGeneroOFamiliaSinElegir(db: MigrateDownArgs['db']): Promise<void> {
  const { rows } = await db.execute(
    sql`SELECT count(*)::int AS total FROM "productos" WHERE "genero" IS NULL OR "familia" IS NULL`,
  )
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  const quienes = total === 1 ? '1 producto tiene' : `${total} productos tienen`
  throw new Error(
    `No se puede revertir «${NOMBRE}»: ${quienes} el género o la familia sin elegir (volverían a ser obligatorios). Elegilos a mano antes de revertir: la migración no inventa ningún valor.`,
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "productos" ALTER COLUMN "genero" DROP NOT NULL;
  ALTER TABLE "productos" ALTER COLUMN "familia" DROP NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "productos" ALTER COLUMN "genero" SET NOT NULL;
  ALTER TABLE "productos" ALTER COLUMN "familia" SET NOT NULL;`)
}
