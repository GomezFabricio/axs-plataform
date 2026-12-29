import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * El contador de la vitrina del catálogo (ronda 1 de la tarea 10 del rediseño de los sitios de muestra y de decants): dos textos más
 * en el grupo `textos` del catálogo, `textos_contador` («Se ven {n} perfumes», con la cantidad en `{n}`) y `textos_contador_de_uno`
 * (el singular, «Se ve 1 perfume»). Cada uno vive en la tabla publicada y en la de sus versiones. Los dibuja solo la variante
 * `vitrina`; en las demás el panel no los muestra.
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import
 * type`, se quitaron los parámetros sin uso y `down()` empieza con la comprobación de la tanda. Sin identificadores de 64
 * caracteres o más.
 *
 * **La fecha** se fijó al juntar el rediseño con cobros y el alta (nota a D12 y D30 del rediseño): se llamaba
 * `20261228_111654_rediseno_contador`, y va después de `20261229_045858_coleccion_de_altas`, la última de aquellas, en el mismo
 * orden. Las sentencias no cambiaron; el `.json`, el de la más nueva, lo volvió a generar el CLI sobre el árbol junto.
 *
 * **Lo que ya existe no cambia:** los dos textos nacen con el texto de partida, el valor por defecto de la columna, que Postgres le
 * pone a las filas que ya estaban. El contrato los entrega a todo catálogo; Rocío, Acosta y Sabrina no los dibujan.
 *
 * `down()` suelta las cuatro columnas y se niega, antes de tocar nada, si algún catálogo tiene uno de los dos textos distinto del de la
 * migración (`comprobarQueNingunCatalogoTengaElContadorCambiado`), y dice cuántos y de qué tabla. El texto de partida, el vacío y el
 * nulo no cuentan. La comprobación corre primera en la tanda de los moldes (`comprobarQueLaTandaPuedeBajar`): es la última
 * registrada, la primera que baja. Las columnas viven en las tablas del catálogo que crea `20261219_214627_perfumes_secciones_bloques`:
 * esta baja antes y sube después en todo test que baje y suba aquella.
 */

const NOMBRE = '20261229_121654_rediseno_contador'

/** Los dos textos del contador con su texto de partida, tal como los escribe `up()` (la colección los declara con estos valores). */
const TEXTOS_DEL_CONTADOR = [
  { columna: 'textos_contador', texto: 'Se ven {n} perfumes' },
  { columna: 'textos_contador_de_uno', texto: 'Se ve 1 perfume' },
] as const

type Db = MigrateDownArgs['db']

/** Las dos tablas del bloque del catálogo: la publicada y la de las versiones. */
const TABLAS_DEL_CATALOGO = ['sitios_blocks_catalogo', '_sitios_v_blocks_catalogo'] as const

/**
 * Lanza, sin cambiar nada, si algún catálogo tiene un texto del contador distinto del de la migración. Una columna que ya no está (la
 * migración de los bloques del catálogo bajó antes) no tiene nada que mirar. El mensaje dice cuántos, de qué tabla.
 */
export async function comprobarQueNingunCatalogoTengaElContadorCambiado(db: Db): Promise<void> {
  const conDatos: string[] = []
  let total = 0
  const cambiado = sql.join(
    TEXTOS_DEL_CONTADOR.map(({ columna, texto }) => sql`(COALESCE(${sql.identifier(columna)}, '') <> '' AND ${sql.identifier(columna)} <> ${texto})`),
    sql` OR `,
  )
  for (const tabla of TABLAS_DEL_CATALOGO) {
    if (!(await existeLaColumna(db, tabla, 'textos_contador'))) continue
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE ${cambiado}`)
    const cuantos = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (cuantos === 0) continue
    total += cuantos
    conDatos.push(`${cuantos} ${cuantos === 1 ? 'catálogo' : 'catálogos'} de la tabla «${tabla}»`)
  }
  if (total === 0) return
  throw new Error(
    `No se puede revertir «${NOMBRE}»: ${conDatos.join(' y ')} ${total === 1 ? 'tiene' : 'tienen'} datos que se perderían (un texto del contador de la vitrina cambiado). Cambialos a mano antes de revertir: la migración no borra nada.`,
  )
}

/** Suelta las cuatro columnas, sin comprobar nada: lo que hace `down()` después de sus negativas. */
export async function soltarElContador(db: Db): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_contador";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_contador_de_uno";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_contador";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_contador_de_uno";`)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_contador" varchar DEFAULT 'Se ven {n} perfumes';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_contador_de_uno" varchar DEFAULT 'Se ve 1 perfume';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_contador" varchar DEFAULT 'Se ven {n} perfumes';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_contador_de_uno" varchar DEFAULT 'Se ve 1 perfume';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await soltarElContador(db)
}
