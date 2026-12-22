import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los valores nuevos de los tipos enumerados de `sitios` para el molde de perfumes (tarea 1 del proyecto 4b): el molde
 * `perfumes` y las paletas `azahar`, `iris` y `oud`, en la tabla principal y en las versiones. Va sola y antes de
 * `20261219_195243_perfumes_lugares`: Postgres no deja usar un valor nuevo de un tipo enumerado en la misma transacción que
 * lo agrega, y Payload corre cada migración en la suya (D39 del molde de perfumerías).
 *
 * Las sentencias las generó `payload migrate:create perfumes_valores` (Payload 3.93.0), contra una base `axs_verif_*` con
 * todas las anteriores aplicadas, junto con la columna del parámetro de lugares, y se pasaron acá tal cual; la columna fue
 * a la migración de lugares. Postgres no quita un valor de un tipo enumerado: `down()` (también el del CLI) pasa cada
 * columna a texto, rearma el tipo con los valores de antes y la vuelve al tipo. Eso no se puede hacer si alguna fila usa un
 * valor nuevo (un sitio de perfumes, una versión con la paleta Azahar): por eso `down()` primero lo comprueba
 * (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si alguna lo usa, lanza diciendo qué tabla y qué valor, sin tocar nada.
 * No borra filas: hay que cambiarlas a mano. La migración de lugares, que baja primero en la misma tanda, hace la misma
 * comprobación antes de soltar su columna, así la tanda no queda a medio revertir (cada migración baja en su propia
 * transacción). Es el patrón de D55 del proyecto 4, agregado a mano.
 *
 * Su `.json` es el de la migración anterior con esos cuatro tipos al día. Sin identificadores de 64 caracteres o más.
 */

const MOLDES_NUEVOS = ['perfumes']
const PALETAS_NUEVAS = ['azahar', 'iris', 'oud']

/**
 * Las columnas que `down()` vuelve al tipo de antes, con los valores que esta migración agregó a ese tipo. Son las que
 * rearma el `down()` que generó el CLI; un test compara la lista con las columnas de la base que usan estos tipos
 * (`migracion-perfumes.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  { tabla: 'sitios', columna: 'molde', valores: MOLDES_NUEVOS },
  { tabla: '_sitios_v', columna: 'version_molde', valores: MOLDES_NUEVOS },
  { tabla: 'sitios', columna: 'paleta', valores: PALETAS_NUEVAS },
  { tabla: '_sitios_v', columna: 'version_paleta', valores: PALETAS_NUEVAS },
]

/**
 * Lanza, sin cambiar nada, si alguna fila de esas columnas usa un valor que agregó esta migración: con él puesto, volver
 * el tipo al de antes falla. El mensaje dice la tabla, la columna y el valor.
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
        `No se puede revertir el molde de perfumes: la tabla «${tabla}» usa el valor «${valor}» en «${columna}», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_sitios_molde" ADD VALUE 'perfumes';
  ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'azahar';
  ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'iris';
  ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'oud';
  ALTER TYPE "public"."enum__sitios_v_version_molde" ADD VALUE 'perfumes';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'azahar';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'iris';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'oud';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "sitios" ALTER COLUMN "molde" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_molde";
  CREATE TYPE "public"."enum_sitios_molde" AS ENUM('sabrina', 'marcaPersonal');
  ALTER TABLE "sitios" ALTER COLUMN "molde" SET DATA TYPE "public"."enum_sitios_molde" USING "molde"::"public"."enum_sitios_molde";
  ALTER TABLE "sitios" ALTER COLUMN "paleta" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_paleta";
  CREATE TYPE "public"."enum_sitios_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa', 'lapacho', 'banado', 'laguna', 'noche');
  ALTER TABLE "sitios" ALTER COLUMN "paleta" SET DATA TYPE "public"."enum_sitios_paleta" USING "paleta"::"public"."enum_sitios_paleta";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_molde" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_version_molde";
  CREATE TYPE "public"."enum__sitios_v_version_molde" AS ENUM('sabrina', 'marcaPersonal');
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_molde" SET DATA TYPE "public"."enum__sitios_v_version_molde" USING "version_molde"::"public"."enum__sitios_v_version_molde";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_paleta" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_version_paleta";
  CREATE TYPE "public"."enum__sitios_v_version_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa', 'lapacho', 'banado', 'laguna', 'noche');
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_paleta" SET DATA TYPE "public"."enum__sitios_v_version_paleta" USING "version_paleta"::"public"."enum__sitios_v_version_paleta";`)
}
