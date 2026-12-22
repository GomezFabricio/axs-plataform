import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * La paleta oscura de Sabrina (tarea 15b del molde de marca personal, D86): suma `sabrinaCacao` a los tipos enumerados de la
 * paleta de un sitio, en la tabla principal y en las versiones. Ninguna migración usa el valor (lo elige la clienta en el panel),
 * así que va sola.
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual. Su `.json` es el que generó el CLI (solo cambian los dos tipos). Cambios a mano: los tipos
 * se importan con `import type`, se quitaron los parámetros sin uso, y las dos comprobaciones de `down()`. Sin identificadores de
 * 64 caracteres o más.
 *
 * Postgres no quita un valor de un tipo enumerado: `down()` (también el del CLI) pasa cada columna a texto, rearma el tipo con los
 * valores de antes y la vuelve al tipo. Eso no se puede hacer si un sitio o una versión usa la paleta Cacao: por eso `down()`
 * primero lo comprueba (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si alguna fila la usa, lanza diciendo qué tabla y qué
 * valor, sin tocar nada. No borra filas: hay que cambiarlas a mano (el patrón de D55 del proyecto 4).
 *
 * Además, antes que todo, se niega si hay algún producto cargado (`comprobarQueNoHayProductos`, la de `20261219_202152_productos`):
 * como esta es la última registrada, es la primera que baja, y si cayera en un mismo lote con las del molde de perfumes,
 * `migrate:down` bajaría esta y las de lujo antes de negarse recién en la de productos, con el lote a medio revertir. La de bloques
 * de lujo conserva la misma comprobación por si quedaron en dos lotes (D57 y D62 del molde de perfumerías).
 *
 * Toda migración posterior que rearme `enum_sitios_paleta` o `enum__sitios_v_version_paleta` (en su `down()`, como la de los
 * valores de decants) tiene que incluir `sabrinaCacao` entre los valores de antes.
 */

const PALETAS_NUEVAS = ['sabrinaCacao']

/**
 * Las columnas que `down()` vuelve al tipo de antes, con el valor que esta migración agregó. Son las que rearma el `down()` que
 * generó el CLI; un test las compara con las columnas de la base que usan estos tipos (`migracion-paleta-oscura-de-sabrina.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  { tabla: 'sitios', columna: 'paleta', valores: PALETAS_NUEVAS },
  { tabla: '_sitios_v', columna: 'version_paleta', valores: PALETAS_NUEVAS },
]

/**
 * Lanza, sin cambiar nada, si alguna fila de esas columnas usa un valor que agregó esta migración: con él puesto, volver el tipo
 * al de antes falla. El mensaje dice la tabla, la columna y el valor.
 */
export async function comprobarQueNingunaFilaUsaLosValoresNuevos(db: MigrateDownArgs['db']): Promise<void> {
  for (const { tabla, columna, valores } of COLUMNAS_CON_VALORES_NUEVOS) {
    // La tabla de una migración que ya bajó no tiene filas que mirar (D91 del molde de marca personal).
    if (!(await existeLaTabla(db, tabla))) continue
    const lista = sql.join(
      valores.map((valor) => sql`${valor}`),
      sql`, `,
    )
    const { rows } = await db.execute(
      sql`SELECT ${sql.identifier(columna)}::text AS valor FROM ${sql.identifier(tabla)} WHERE ${sql.identifier(columna)}::text IN (${lista}) LIMIT 1`,
    )
    const valor = (rows[0] as { valor?: unknown } | undefined)?.valor
    if (typeof valor === 'string') {
      throw new Error(
        `No se puede revertir la paleta oscura de Sabrina: la tabla «${tabla}» usa el valor «${valor}» en «${columna}». Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'sabrinaCacao';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'sabrinaCacao';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "sitios" ALTER COLUMN "paleta" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_paleta";
  CREATE TYPE "public"."enum_sitios_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa', 'lapacho', 'banado', 'laguna', 'noche', 'azahar', 'iris', 'oud', 'casaBenitezPiedra', 'casaBenitezNoche');
  ALTER TABLE "sitios" ALTER COLUMN "paleta" SET DATA TYPE "public"."enum_sitios_paleta" USING "paleta"::"public"."enum_sitios_paleta";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_paleta" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_version_paleta";
  CREATE TYPE "public"."enum__sitios_v_version_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa', 'lapacho', 'banado', 'laguna', 'noche', 'azahar', 'iris', 'oud', 'casaBenitezPiedra', 'casaBenitezNoche');
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_paleta" SET DATA TYPE "public"."enum__sitios_v_version_paleta" USING "version_paleta"::"public"."enum__sitios_v_version_paleta";`)
}
