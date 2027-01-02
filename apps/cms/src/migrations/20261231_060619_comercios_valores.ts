import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los valores nuevos de los tipos enumerados para el molde de comercios (tarea 1 del molde de comercios, diseño 5.8): `comercios` en el
 * molde de un sitio y de sus versiones, en el rubro de un alta, en los rubros abiertos del alta y en el rubro de la sección de rubros
 * del sitio de Axs (y de sus versiones), y `categoria` en los grupos de filtros del catálogo (y de sus versiones). Ninguna migración usa
 * los valores, así que van solos: Postgres no deja usar un valor nuevo de un tipo enumerado en la misma transacción que lo agrega, y
 * Payload corre cada migración en la suya (D39 del molde de perfumerías). La que los usa es `20261231_060620_comercios_columnas`.
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_comercios_t1` con todas las
 * anteriores aplicadas, junto con las de las columnas, y se separaron a mano: acá quedan las ocho `ADD VALUE`, tal cual. Su `.json` es el
 * de `20261229_223201_bloques_de_axs_2` con esos ocho tipos como los dejó el CLI. Cambios a mano: los tipos se importan con
 * `import type`, se quitaron los parámetros sin uso, y las dos comprobaciones de `down()`.
 *
 * Postgres no quita un valor de un tipo enumerado: `down()` (también el del CLI) pasa cada columna a texto, rearma el tipo con los
 * valores de antes y la vuelve al tipo. Los de antes incluyen los de decants y el molde `axs` (`20261229_204710_molde_axs_valores`,
 * que corre antes que esta). Eso no se puede hacer si una fila usa un valor nuevo: por eso `down()` primero lo comprueba
 * (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si alguna fila los usa, lanza diciendo qué tabla y qué valor, sin tocar nada. No
 * borra filas: hay que cambiarlas a mano (el patrón de D55 del proyecto 4).
 *
 * **Va en la tanda** (D91 del molde de marca personal): su negativa va en `NEGATIVAS` de `lib/tandaDeMigraciones.ts`, después de la de
 * las columnas de comercios, y su `down()` empieza llamando a `comprobarQueLaTandaPuedeBajar`. Después corre la propia, que protege
 * los tipos aunque la tanda no la corra.
 *
 * Toda migración posterior que rearme alguno de estos ocho tipos (en su `down()`) tiene que incluir `comercios` o `categoria` entre los
 * valores de antes.
 *
 * Sin identificadores de 64 caracteres o más.
 */

const NOMBRE = '20261231_060619_comercios_valores'

const MOLDE = ['comercios']
const GRUPO = ['categoria']

/**
 * Las columnas que `down()` vuelve al tipo de antes, con los valores que esta migración agregó a ese tipo. Son las que rearma el
 * `down()` que generó el CLI; un test las compara con las columnas de la base que usan estos tipos
 * (`migracion-comercios-valores.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  { tabla: 'sitios', columna: 'molde', valores: MOLDE },
  { tabla: '_sitios_v', columna: 'version_molde', valores: MOLDE },
  { tabla: 'altas', columna: 'rubro', valores: MOLDE },
  { tabla: 'parametros_altas_rubros_abiertos', columna: 'value', valores: MOLDE },
  { tabla: 'sitios_blocks_axs_rubros_rubros', columna: 'rubro', valores: MOLDE },
  { tabla: '_sitios_v_blocks_axs_rubros_rubros', columna: 'rubro', valores: MOLDE },
  { tabla: 'sitios_blocks_catalogo_grupos_de_filtros', columna: 'value', valores: GRUPO },
  { tabla: '_sitios_v_blocks_catalogo_grupos_de_filtros', columna: 'value', valores: GRUPO },
]

/**
 * Lanza, sin cambiar nada, si alguna fila de esas columnas usa un valor que agregó esta migración: con él puesto, volver el tipo
 * al de antes falla. El mensaje dice la tabla, la columna y el valor. La tabla de una migración que ya bajó no tiene filas que
 * mirar (D91 del molde de marca personal).
 */
export async function comprobarQueNingunaFilaUsaLosValoresNuevos(db: MigrateDownArgs['db']): Promise<void> {
  for (const { tabla, columna, valores } of COLUMNAS_CON_VALORES_NUEVOS) {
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
        `No se puede revertir «${NOMBRE}»: la tabla «${tabla}» usa el valor «${valor}» en «${columna}». Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_sitios_blocks_catalogo_grupos_de_filtros" ADD VALUE 'categoria';
  ALTER TYPE "public"."enum_sitios_blocks_axs_rubros_rubros_rubro" ADD VALUE 'comercios';
  ALTER TYPE "public"."enum_sitios_molde" ADD VALUE 'comercios';
  ALTER TYPE "public"."enum__sitios_v_blocks_catalogo_grupos_de_filtros" ADD VALUE 'categoria';
  ALTER TYPE "public"."enum__sitios_v_blocks_axs_rubros_rubros_rubro" ADD VALUE 'comercios';
  ALTER TYPE "public"."enum__sitios_v_version_molde" ADD VALUE 'comercios';
  ALTER TYPE "public"."enum_altas_rubro" ADD VALUE 'comercios';
  ALTER TYPE "public"."enum_parametros_altas_rubros_abiertos" ADD VALUE 'comercios';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_catalogo_grupos_de_filtros" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_blocks_catalogo_grupos_de_filtros";
  CREATE TYPE "public"."enum_sitios_blocks_catalogo_grupos_de_filtros" AS ENUM('genero', 'familia', 'casa', 'momento', 'estacion');
  ALTER TABLE "sitios_blocks_catalogo_grupos_de_filtros" ALTER COLUMN "value" SET DATA TYPE "public"."enum_sitios_blocks_catalogo_grupos_de_filtros" USING "value"::"public"."enum_sitios_blocks_catalogo_grupos_de_filtros";
  ALTER TABLE "sitios_blocks_axs_rubros_rubros" ALTER COLUMN "rubro" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_blocks_axs_rubros_rubros_rubro";
  CREATE TYPE "public"."enum_sitios_blocks_axs_rubros_rubros_rubro" AS ENUM('marcaPersonal', 'perfumes');
  ALTER TABLE "sitios_blocks_axs_rubros_rubros" ALTER COLUMN "rubro" SET DATA TYPE "public"."enum_sitios_blocks_axs_rubros_rubros_rubro" USING "rubro"::"public"."enum_sitios_blocks_axs_rubros_rubros_rubro";
  ALTER TABLE "sitios" ALTER COLUMN "molde" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_molde";
  CREATE TYPE "public"."enum_sitios_molde" AS ENUM('sabrina', 'marcaPersonal', 'perfumes', 'casaBenitez', 'decants', 'axs');
  ALTER TABLE "sitios" ALTER COLUMN "molde" SET DATA TYPE "public"."enum_sitios_molde" USING "molde"::"public"."enum_sitios_molde";
  ALTER TABLE "_sitios_v_blocks_catalogo_grupos_de_filtros" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_blocks_catalogo_grupos_de_filtros";
  CREATE TYPE "public"."enum__sitios_v_blocks_catalogo_grupos_de_filtros" AS ENUM('genero', 'familia', 'casa', 'momento', 'estacion');
  ALTER TABLE "_sitios_v_blocks_catalogo_grupos_de_filtros" ALTER COLUMN "value" SET DATA TYPE "public"."enum__sitios_v_blocks_catalogo_grupos_de_filtros" USING "value"::"public"."enum__sitios_v_blocks_catalogo_grupos_de_filtros";
  ALTER TABLE "_sitios_v_blocks_axs_rubros_rubros" ALTER COLUMN "rubro" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_blocks_axs_rubros_rubros_rubro";
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_rubros_rubros_rubro" AS ENUM('marcaPersonal', 'perfumes');
  ALTER TABLE "_sitios_v_blocks_axs_rubros_rubros" ALTER COLUMN "rubro" SET DATA TYPE "public"."enum__sitios_v_blocks_axs_rubros_rubros_rubro" USING "rubro"::"public"."enum__sitios_v_blocks_axs_rubros_rubros_rubro";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_molde" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_version_molde";
  CREATE TYPE "public"."enum__sitios_v_version_molde" AS ENUM('sabrina', 'marcaPersonal', 'perfumes', 'casaBenitez', 'decants', 'axs');
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_molde" SET DATA TYPE "public"."enum__sitios_v_version_molde" USING "version_molde"::"public"."enum__sitios_v_version_molde";
  ALTER TABLE "altas" ALTER COLUMN "rubro" SET DATA TYPE text;
  DROP TYPE "public"."enum_altas_rubro";
  CREATE TYPE "public"."enum_altas_rubro" AS ENUM('marcaPersonal', 'perfumes');
  ALTER TABLE "altas" ALTER COLUMN "rubro" SET DATA TYPE "public"."enum_altas_rubro" USING "rubro"::"public"."enum_altas_rubro";
  ALTER TABLE "parametros_altas_rubros_abiertos" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_parametros_altas_rubros_abiertos";
  CREATE TYPE "public"."enum_parametros_altas_rubros_abiertos" AS ENUM('marcaPersonal', 'perfumes');
  ALTER TABLE "parametros_altas_rubros_abiertos" ALTER COLUMN "value" SET DATA TYPE "public"."enum_parametros_altas_rubros_abiertos" USING "value"::"public"."enum_parametros_altas_rubros_abiertos";`)
}
