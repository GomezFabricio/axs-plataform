import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los valores nuevos de los tipos enumerados de `sitios` para el sitio de decants (tarea 12 del sitio de decants): el molde
 * `decants` y las paletas `decantsBotella` y `decantsNoche`, en la tabla principal y en las versiones. Ninguna migración usa los
 * valores (los elige Axs al armar el sitio y la clienta, la paleta, en el panel), así que va sola: Postgres no deja usar un valor
 * nuevo de un tipo enumerado en la misma transacción que lo agrega, y Payload corre cada migración en la suya (D39 del molde de
 * perfumerías).
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual. Su `.json` es el que generó el CLI (solo cambian los cuatro tipos). Cambios a mano: los
 * tipos se importan con `import type`, se quitaron los parámetros sin uso, y las dos comprobaciones de `down()`.
 *
 * Postgres no quita un valor de un tipo enumerado: `down()` (también el del CLI) pasa cada columna a texto, rearma el tipo con los
 * valores de antes y la vuelve al tipo. Los de antes incluyen `sabrinaCacao`, el de la paleta oscura de Sabrina
 * (`20261221_161718_paleta_oscura_de_sabrina`, que corre antes que esta): si el `down()` la dejara afuera, rearmaría el tipo sin un
 * valor que una migración anterior agregó (H4 del preflight). Eso no se puede hacer si un sitio o una versión usa el molde o las
 * paletas nuevas: por eso `down()` primero lo comprueba (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si alguna fila los usa,
 * lanza diciendo qué tabla y qué valor, sin tocar nada. No borra filas: hay que cambiarlas a mano (el patrón de D55 del proyecto 4).
 *
 * Cuando se escribió era la última registrada: su `down()` empieza llamando a `comprobarQueLaTandaPuedeBajar`, que corre las
 * negativas de toda la tanda (la de los productos entre ellas, D57 del molde de perfumerías) antes de tocar nada. Así un lote con
 * todo el molde no queda a medio revertir. Hoy le sigue la de la nota de la pasarela (tarea 17), que baja antes y tiene la negativa
 * primera en `NEGATIVAS`; esta es la segunda.
 *
 * Toda migración posterior que rearme `enum_sitios_molde`, `enum__sitios_v_version_molde`, `enum_sitios_paleta` o
 * `enum__sitios_v_version_paleta` (en su `down()`) tiene que incluir `decants`, `decantsBotella` y `decantsNoche` entre los valores
 * de antes.
 *
 * Sin identificadores de 64 caracteres o más.
 */

const MOLDES_NUEVOS = ['decants']
const PALETAS_NUEVAS = ['decantsBotella', 'decantsNoche']

/**
 * Las columnas que `down()` vuelve al tipo de antes, con los valores que esta migración agregó a ese tipo. Son las que rearma el
 * `down()` que generó el CLI; un test las compara con las columnas de la base que usan estos tipos (`migracion-decants-valores.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  { tabla: 'sitios', columna: 'molde', valores: MOLDES_NUEVOS },
  { tabla: 'sitios', columna: 'paleta', valores: PALETAS_NUEVAS },
  { tabla: '_sitios_v', columna: 'version_molde', valores: MOLDES_NUEVOS },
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
        `No se puede revertir el molde de decants: la tabla «${tabla}» usa el valor «${valor}» en «${columna}». Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_sitios_molde" ADD VALUE 'decants';
  ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'decantsBotella';
  ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'decantsNoche';
  ALTER TYPE "public"."enum__sitios_v_version_molde" ADD VALUE 'decants';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'decantsBotella';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'decantsNoche';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "sitios" ALTER COLUMN "molde" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_molde";
  CREATE TYPE "public"."enum_sitios_molde" AS ENUM('sabrina', 'marcaPersonal', 'perfumes', 'casaBenitez');
  ALTER TABLE "sitios" ALTER COLUMN "molde" SET DATA TYPE "public"."enum_sitios_molde" USING "molde"::"public"."enum_sitios_molde";
  ALTER TABLE "sitios" ALTER COLUMN "paleta" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_paleta";
  CREATE TYPE "public"."enum_sitios_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa', 'lapacho', 'banado', 'laguna', 'noche', 'azahar', 'iris', 'oud', 'casaBenitezPiedra', 'casaBenitezNoche', 'sabrinaCacao');
  ALTER TABLE "sitios" ALTER COLUMN "paleta" SET DATA TYPE "public"."enum_sitios_paleta" USING "paleta"::"public"."enum_sitios_paleta";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_molde" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_version_molde";
  CREATE TYPE "public"."enum__sitios_v_version_molde" AS ENUM('sabrina', 'marcaPersonal', 'perfumes', 'casaBenitez');
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_molde" SET DATA TYPE "public"."enum__sitios_v_version_molde" USING "version_molde"::"public"."enum__sitios_v_version_molde";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_paleta" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_version_paleta";
  CREATE TYPE "public"."enum__sitios_v_version_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa', 'lapacho', 'banado', 'laguna', 'noche', 'azahar', 'iris', 'oud', 'casaBenitezPiedra', 'casaBenitezNoche', 'sabrinaCacao');
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_paleta" SET DATA TYPE "public"."enum__sitios_v_version_paleta" USING "version_paleta"::"public"."enum__sitios_v_version_paleta";`)
}
