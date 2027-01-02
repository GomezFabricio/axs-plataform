import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * La nota de debajo del video de la pasarela de productos (tarea 17 del sitio de decants, sección 18 del diseño): una columna de
 * texto opcional, `nota`, en la tabla del bloque y en la de sus versiones. Sin valor por defecto: las pasarelas que ya existen (la de
 * Casa Benítez) quedan con la nota nula, que el contrato entrega como nula, y no cambian.
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import type`,
 * se quitaron los parámetros sin uso y `down()` empieza con las comprobaciones. Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta las dos columnas y con ellas lo que tengan: se niega, antes de tocar nada, si alguna pasarela, publicada o en una
 * versión, tiene una nota con texto (`comprobarQueNingunaNotaTengaTexto`), y dice cuántas. No borra nada: hay que vaciarlas a mano
 * (el patrón de D53 y D55 del molde de perfumerías). Vacío y nulo no cuentan. Es la última registrada, así que es la primera que
 * baja: corre la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal, que incluye la de
 * esta migración en primer lugar y la de los productos, D57), y con un producto cargado se niega antes de tocar nada: un lote con
 * todo el molde no queda a medio revertir. Toda migración posterior suma sus negativas a esa tanda.
 *
 * La columna vive en las tablas que crea `20261220_014227_lujo_bloques`: esa migración, al bajar, las suelta, y al volver a subir las
 * crea sin la columna. Por eso la de la nota baja antes y sube después en todo test que baje y suba aquella.
 */

const NOMBRE = '20261227_174309_decants_pasarela_nota'

/** Las dos tablas de la pasarela que tienen la columna: la del bloque y la de sus versiones. */
const TABLAS_CON_NOTA = ['sitios_pasarela', '_sitios_pasarela_v']

/**
 * Lanza, sin cambiar nada, si alguna pasarela guardada tiene una nota con texto: soltar la columna la perdería. Una tabla o una
 * columna que ya no están no tienen nada que mirar. El mensaje dice cuántas pasarelas.
 */
export async function comprobarQueNingunaNotaTengaTexto(db: MigrateDownArgs['db']): Promise<void> {
  let total = 0
  for (const tabla of TABLAS_CON_NOTA) {
    if (!(await existeLaColumna(db, tabla, 'nota'))) continue
    const { rows } = await db.execute(
      sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE btrim(COALESCE("nota", '')) <> ''`,
    )
    total += Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  }
  if (total === 0) return
  const quienes = total === 1 ? '1 pasarela tiene' : `${total} pasarelas tienen`
  throw new Error(
    `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (la nota de debajo del video). Cambialos a mano antes de revertir: la migración no borra nada.`,
  )
}

/** Suelta las dos columnas, sin comprobar nada: lo que hace `down()` después de sus negativas y lo que usan los tests de «lo que ya existe no cambia». */
export async function soltarLaNota(db: MigrateDownArgs['db']): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_pasarela" DROP COLUMN "nota";
  ALTER TABLE "_sitios_pasarela_v" DROP COLUMN "nota";`)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_pasarela" ADD COLUMN "nota" varchar;
  ALTER TABLE "_sitios_pasarela_v" ADD COLUMN "nota" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await soltarLaNota(db)
}
