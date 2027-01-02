import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * La marca «Foto ilustrativa» de las fotos (diseño del sitio de decants, secciones 6.4, 6.5 y 16): una columna booleana en
 * `medios`, apagada por defecto, así que toda foto de antes queda sin marcar y Acosta, Casa Benítez y Sabrina no cambian.
 *
 * La sentencia la generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasó acá tal cual: la columna admite nulo (un checkbox de Payload no es `required`) y todo lector del dato
 * pregunta por `true`. Su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import type`, se quitaron
 * los parámetros sin uso y `down()` empieza con las comprobaciones.
 *
 * `down()` suelta la columna y con ella la marca de cada foto: no lo hace si alguna foto está marcada
 * (`comprobarQueNingunaFotoEsteMarcada`), y dice cuántas. No borra nada: hay que desmarcarlas a mano (el patrón de D53 y D55 del
 * molde de perfumerías). Además corre la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca
 * personal, que incluye la de esta migración entre las suyas): con un producto cargado se niega antes de tocar nada, así un lote
 * con todo el molde no queda a medio revertir. Cuando se escribió era la última registrada y la primera que bajaba; hoy le siguen
 * las de género y familia, el catálogo, las secciones, el molde y la nota de la pasarela (`20261227_174309_decants_pasarela_nota`
 * es la última y baja primero), y esta conserva la comprobación por si quedaron en lotes distintos. Toda migración posterior
 * suma sus negativas a esa tanda.
 */

const NOMBRE = '20261222_135847_decants_medios'

/**
 * Lanza, sin cambiar nada, si alguna foto está marcada como ilustrativa: soltar la columna perdería la marca, y una foto
 * generada pasaría a verse en el sitio sin su leyenda. El mensaje dice cuántas fotos.
 */
export async function comprobarQueNingunaFotoEsteMarcada(db: MigrateDownArgs['db']): Promise<void> {
  const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM "medios" WHERE "es_ilustrativa" = true`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  const quienes = total === 1 ? '1 foto tiene' : `${total} fotos tienen`
  throw new Error(
    `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (la marca «Foto ilustrativa»). Cambialos a mano antes de revertir: la migración no borra nada.`,
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "medios" ADD COLUMN "es_ilustrativa" boolean DEFAULT false;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "medios" DROP COLUMN "es_ilustrativa";`)
}
