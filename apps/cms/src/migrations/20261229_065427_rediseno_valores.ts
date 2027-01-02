import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Las variantes nuevas del rediseño de los sitios (tarea 2 del rediseño, DP1): `giro` para la portada, `vitrina` para el catálogo,
 * `conFoto` para los enlaces y `giros` para la pasarela de productos, en el tipo enumerado de la variante de cada tabla de bloques y
 * en el de su versión (ocho tipos). Cada una va al final de su lista, que es donde Postgres suma un valor nuevo: la primera sigue
 * siendo la de partida de las secciones que ya existen. Ninguna migración usa los valores (los elige quien arma el sitio en el
 * panel, y ningún molde los ofrece todavía), así que va sola: Postgres no deja usar un valor nuevo de un tipo enumerado en la misma
 * transacción que lo agrega, y Payload corre cada migración en la suya (D39 del molde de perfumerías).
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI (solo cambian los ocho tipos). Cambios a mano: los tipos
 * se importan con `import type`, se quitaron los parámetros sin uso y `down()` empieza con la comprobación de la tanda.
 *
 * **La fecha** se fijó al juntar el rediseño con cobros y el alta (nota a D12 y D30 del rediseño): se llamaba
 * `20261228_055427_rediseno_valores`, y va después de `20261229_045858_coleccion_de_altas`, la última de aquellas, en el mismo
 * orden. Las sentencias no cambiaron; el `.json` se rearmó sobre el de la colección de altas con lo que suma esta migración, y es
 * el que el CLI genera con ese esquema.
 *
 * Postgres no quita un valor de un tipo enumerado: `down()` (también el del CLI) pasa cada columna a texto, rearma el tipo con los
 * valores de antes y la vuelve al tipo con su valor por defecto. Eso no se puede hacer si alguna fila usa un valor nuevo: por eso
 * `down()` primero lo comprueba (`comprobarQueNingunaFilaUsaLosValoresNuevos`, que `comprobarQueLaTandaPuedeBajar` corre en primer
 * lugar, D91 del molde de marca personal) y, si alguna fila lo usa, lanza diciendo cuántas y en qué tabla, sin tocar nada. No borra
 * filas: hay que cambiarlas a mano (el patrón de D55 del molde de perfumerías). Cuando se escribió era la última registrada, la
 * primera que baja; hoy le sigue la de la portada con giro (tarea 3), que baja antes. La primera que baja corre la tanda entera, así
 * que un lote con todo el molde no queda a medio revertir.
 *
 * Los cuatro tipos de las secciones viven en tablas que crean `20261218_072933_marca_personal_bloques` (portada y enlaces),
 * `20261219_214627_perfumes_secciones_bloques` (catálogo) y `20261220_014227_lujo_bloques` (pasarela): esas migraciones, al bajar,
 * sueltan sus tipos y, al volver a subir, los crean sin estos valores. Por eso esta baja antes y sube después en todo test que
 * baje y suba aquellas. Toda migración posterior que rearme alguno de estos ocho tipos tiene que incluir los valores nuevos entre
 * los de antes. Sin identificadores de 64 caracteres o más.
 */

const NOMBRE = '20261229_065427_rediseno_valores'

/**
 * Las columnas de variante que usan los ocho tipos, con el valor que esta migración agregó a cada tipo. `down()` las vuelve al tipo
 * de antes (son las que rearma el `down()` que generó el CLI); un test las compara con las columnas de la base que usan esos tipos.
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  { tabla: 'sitios_blocks_portada', columna: 'variante', valores: ['giro'] },
  { tabla: 'sitios_blocks_enlaces', columna: 'variante', valores: ['conFoto'] },
  { tabla: 'sitios_blocks_catalogo', columna: 'variante', valores: ['vitrina'] },
  { tabla: 'sitios_pasarela', columna: 'variante', valores: ['giros'] },
  { tabla: '_sitios_v_blocks_portada', columna: 'variante', valores: ['giro'] },
  { tabla: '_sitios_v_blocks_enlaces', columna: 'variante', valores: ['conFoto'] },
  { tabla: '_sitios_v_blocks_catalogo', columna: 'variante', valores: ['vitrina'] },
  { tabla: '_sitios_pasarela_v', columna: 'variante', valores: ['giros'] },
]

/**
 * Lanza, sin cambiar nada, si alguna fila de esas columnas usa un valor que agregó esta migración: con él puesto, volver el tipo al
 * de antes falla. El mensaje dice cuántas filas, en qué tabla y qué valor. La tabla de una migración que ya bajó no tiene filas que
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
      sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE ${sql.identifier(columna)}::text IN (${lista})`,
    )
    const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (total === 0) continue
    const quienes = total === 1 ? `1 fila de la tabla «${tabla}» tiene` : `${total} filas de la tabla «${tabla}» tienen`
    throw new Error(
      `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (el valor «${valores.join('», «')}» de «${columna}»). Cambialos a mano antes de revertir: la migración no borra nada.`,
    )
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_sitios_blocks_portada_variante" ADD VALUE 'giro';
  ALTER TYPE "public"."enum_sitios_blocks_enlaces_variante" ADD VALUE 'conFoto';
  ALTER TYPE "public"."enum_sitios_blocks_catalogo_variante" ADD VALUE 'vitrina';
  ALTER TYPE "public"."enum_sitios_pasarela_variante" ADD VALUE 'giros';
  ALTER TYPE "public"."enum__sitios_v_blocks_portada_variante" ADD VALUE 'giro';
  ALTER TYPE "public"."enum__sitios_v_blocks_enlaces_variante" ADD VALUE 'conFoto';
  ALTER TYPE "public"."enum__sitios_v_blocks_catalogo_variante" ADD VALUE 'vitrina';
  ALTER TYPE "public"."enum__sitios_pasarela_v_variante" ADD VALUE 'giros';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "variante" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "variante" SET DEFAULT 'retratoAlCostado'::text;
  DROP TYPE "public"."enum_sitios_blocks_portada_variante";
  CREATE TYPE "public"."enum_sitios_blocks_portada_variante" AS ENUM('retratoAlCostado', 'fotoCompleta');
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "variante" SET DEFAULT 'retratoAlCostado'::"public"."enum_sitios_blocks_portada_variante";
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "variante" SET DATA TYPE "public"."enum_sitios_blocks_portada_variante" USING "variante"::"public"."enum_sitios_blocks_portada_variante";
  ALTER TABLE "sitios_blocks_enlaces" ALTER COLUMN "variante" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_enlaces" ALTER COLUMN "variante" SET DEFAULT 'lista'::text;
  DROP TYPE "public"."enum_sitios_blocks_enlaces_variante";
  CREATE TYPE "public"."enum_sitios_blocks_enlaces_variante" AS ENUM('lista', 'columnas');
  ALTER TABLE "sitios_blocks_enlaces" ALTER COLUMN "variante" SET DEFAULT 'lista'::"public"."enum_sitios_blocks_enlaces_variante";
  ALTER TABLE "sitios_blocks_enlaces" ALTER COLUMN "variante" SET DATA TYPE "public"."enum_sitios_blocks_enlaces_variante" USING "variante"::"public"."enum_sitios_blocks_enlaces_variante";
  ALTER TABLE "sitios_blocks_catalogo" ALTER COLUMN "variante" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_catalogo" ALTER COLUMN "variante" SET DEFAULT 'grilla'::text;
  DROP TYPE "public"."enum_sitios_blocks_catalogo_variante";
  CREATE TYPE "public"."enum_sitios_blocks_catalogo_variante" AS ENUM('grilla', 'lista');
  ALTER TABLE "sitios_blocks_catalogo" ALTER COLUMN "variante" SET DEFAULT 'grilla'::"public"."enum_sitios_blocks_catalogo_variante";
  ALTER TABLE "sitios_blocks_catalogo" ALTER COLUMN "variante" SET DATA TYPE "public"."enum_sitios_blocks_catalogo_variante" USING "variante"::"public"."enum_sitios_blocks_catalogo_variante";
  ALTER TABLE "sitios_pasarela" ALTER COLUMN "variante" SET DATA TYPE text;
  ALTER TABLE "sitios_pasarela" ALTER COLUMN "variante" SET DEFAULT 'escenario'::text;
  DROP TYPE "public"."enum_sitios_pasarela_variante";
  CREATE TYPE "public"."enum_sitios_pasarela_variante" AS ENUM('escenario');
  ALTER TABLE "sitios_pasarela" ALTER COLUMN "variante" SET DEFAULT 'escenario'::"public"."enum_sitios_pasarela_variante";
  ALTER TABLE "sitios_pasarela" ALTER COLUMN "variante" SET DATA TYPE "public"."enum_sitios_pasarela_variante" USING "variante"::"public"."enum_sitios_pasarela_variante";
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "variante" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "variante" SET DEFAULT 'retratoAlCostado'::text;
  DROP TYPE "public"."enum__sitios_v_blocks_portada_variante";
  CREATE TYPE "public"."enum__sitios_v_blocks_portada_variante" AS ENUM('retratoAlCostado', 'fotoCompleta');
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "variante" SET DEFAULT 'retratoAlCostado'::"public"."enum__sitios_v_blocks_portada_variante";
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "variante" SET DATA TYPE "public"."enum__sitios_v_blocks_portada_variante" USING "variante"::"public"."enum__sitios_v_blocks_portada_variante";
  ALTER TABLE "_sitios_v_blocks_enlaces" ALTER COLUMN "variante" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_enlaces" ALTER COLUMN "variante" SET DEFAULT 'lista'::text;
  DROP TYPE "public"."enum__sitios_v_blocks_enlaces_variante";
  CREATE TYPE "public"."enum__sitios_v_blocks_enlaces_variante" AS ENUM('lista', 'columnas');
  ALTER TABLE "_sitios_v_blocks_enlaces" ALTER COLUMN "variante" SET DEFAULT 'lista'::"public"."enum__sitios_v_blocks_enlaces_variante";
  ALTER TABLE "_sitios_v_blocks_enlaces" ALTER COLUMN "variante" SET DATA TYPE "public"."enum__sitios_v_blocks_enlaces_variante" USING "variante"::"public"."enum__sitios_v_blocks_enlaces_variante";
  ALTER TABLE "_sitios_v_blocks_catalogo" ALTER COLUMN "variante" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_catalogo" ALTER COLUMN "variante" SET DEFAULT 'grilla'::text;
  DROP TYPE "public"."enum__sitios_v_blocks_catalogo_variante";
  CREATE TYPE "public"."enum__sitios_v_blocks_catalogo_variante" AS ENUM('grilla', 'lista');
  ALTER TABLE "_sitios_v_blocks_catalogo" ALTER COLUMN "variante" SET DEFAULT 'grilla'::"public"."enum__sitios_v_blocks_catalogo_variante";
  ALTER TABLE "_sitios_v_blocks_catalogo" ALTER COLUMN "variante" SET DATA TYPE "public"."enum__sitios_v_blocks_catalogo_variante" USING "variante"::"public"."enum__sitios_v_blocks_catalogo_variante";
  ALTER TABLE "_sitios_pasarela_v" ALTER COLUMN "variante" SET DATA TYPE text;
  ALTER TABLE "_sitios_pasarela_v" ALTER COLUMN "variante" SET DEFAULT 'escenario'::text;
  DROP TYPE "public"."enum__sitios_pasarela_v_variante";
  CREATE TYPE "public"."enum__sitios_pasarela_v_variante" AS ENUM('escenario');
  ALTER TABLE "_sitios_pasarela_v" ALTER COLUMN "variante" SET DEFAULT 'escenario'::"public"."enum__sitios_pasarela_v_variante";
  ALTER TABLE "_sitios_pasarela_v" ALTER COLUMN "variante" SET DATA TYPE "public"."enum__sitios_pasarela_v_variante" USING "variante"::"public"."enum__sitios_pasarela_v_variante";`)
}
