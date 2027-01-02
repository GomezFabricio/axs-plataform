import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los valores nuevos del destino de una acción (`enum_accion_destino`) para las tres secciones exclusivas del sitio de decants
 * (tarea 11 del sitio de decants): `decantsQueEs`, `decantsComoPedir` y `decantsCombos`, que un botón ya puede elegir como «Lleva
 * a». Van antes de `pasarelaDeProductos`: es el orden de `TIPOS_DE_SECCION` (catálogo, Sabrina,
 * decants, lujo) y el que genera el CLI (`ADD VALUE ... BEFORE`). Va sola y antes de `20261226_185038_decants_secciones_bloques`:
 * Postgres no deja usar un valor nuevo de un tipo enumerado en la misma transacción que lo agrega, y Payload corre cada migración
 * en la suya (D39 del molde de perfumerías).
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) dentro de una sola migración con los bloques, contra una base
 * `axs_verif_*` con todas las anteriores aplicadas, y se pasaron acá tal cual. Postgres no quita un valor de un tipo enumerado:
 * `down()` (también el del CLI) pasa cada columna a texto, rearma el tipo con los valores de antes y la vuelve al tipo. Eso no se
 * puede hacer si alguna fila usa un valor nuevo (un botón que lleva a «Cómo pedir»): por eso `down()` primero lo comprueba
 * (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si alguna lo usa, lanza diciendo qué tabla y qué valor, sin tocar nada. No
 * borra filas: hay que cambiarlas a mano. La migración de los bloques, que baja primero en la misma tanda, hace la misma
 * comprobación antes de soltar sus tablas, así la tanda no queda a medio revertir (el patrón de D55 del proyecto 4). Agregados a
 * mano: el `import type`, los parámetros sin uso quitados y las comprobaciones de `down()`.
 *
 * Su `.json` es el de la migración anterior con `enum_accion_destino` al día. Sin identificadores de 64 caracteres o más.
 */

const DESTINOS_NUEVOS = ['decantsQueEs', 'decantsComoPedir', 'decantsCombos']

/**
 * Las columnas de las tablas que ya existían que usan el destino de una acción. `down()` las vuelve al tipo de antes (son las que
 * rearma el `down()` que generó el CLI).
 */
const COLUMNAS_DEL_DESTINO = [
  ['sitios_blocks_portada', 'boton_principal_accion_destino'],
  ['sitios_blocks_portada', 'boton_secundario_accion_destino'],
  ['sitios_blocks_enlaces_enlaces', 'accion_destino'],
  ['sitios_blocks_propuestas_propuestas', 'boton_accion_destino'],
  ['sitios_blocks_catalogo', 'accion_destino'],
  ['sitios_blocks_destacados', 'accion_destino'],
  ['sitios_blocks_promociones', 'accion_destino'],
  ['sitios_blocks_local', 'boton_accion_destino'],
  ['sitios_blocks_sabrina_hero', 'boton_principal_accion_destino'],
  ['sitios_blocks_sabrina_hero', 'boton_secundario_accion_destino'],
  ['sitios_blocks_sabrina_pack', 'boton_accion_destino'],
  ['sitios_pasarela', 'accion_destino'],
  ['sitios_blocks_producto_estrella', 'boton_accion_destino'],
  ['sitios', 'cabecera_boton_accion_destino'],
  ['sitios', 'bandera_accion_destino'],
  ['_sitios_v_blocks_portada', 'boton_principal_accion_destino'],
  ['_sitios_v_blocks_portada', 'boton_secundario_accion_destino'],
  ['_sitios_v_blocks_enlaces_enlaces', 'accion_destino'],
  ['_sitios_v_blocks_propuestas_propuestas', 'boton_accion_destino'],
  ['_sitios_v_blocks_catalogo', 'accion_destino'],
  ['_sitios_v_blocks_destacados', 'accion_destino'],
  ['_sitios_v_blocks_promociones', 'accion_destino'],
  ['_sitios_v_blocks_local', 'boton_accion_destino'],
  ['_sitios_v_blocks_sabrina_hero', 'boton_principal_accion_destino'],
  ['_sitios_v_blocks_sabrina_hero', 'boton_secundario_accion_destino'],
  ['_sitios_v_blocks_sabrina_pack', 'boton_accion_destino'],
  ['_sitios_pasarela_v', 'accion_destino'],
  ['_sitios_v_blocks_producto_estrella', 'boton_accion_destino'],
  ['_sitios_v', 'version_cabecera_boton_accion_destino'],
  ['_sitios_v', 'version_bandera_accion_destino']
] as const

/** Las de las tres tablas de bloques que crea la migración siguiente (con sus versiones): bajan antes que esta, pero se miran igual. */
const COLUMNAS_DE_LOS_BLOQUES_NUEVOS = [
  ['sitios_blocks_decants_que_es', 'boton_accion_destino'],
  ['sitios_blocks_decants_como_pedir', 'boton_accion_destino'],
  ['sitios_blocks_decants_combos', 'accion_destino'],
  ['_sitios_v_blocks_decants_que_es', 'boton_accion_destino'],
  ['_sitios_v_blocks_decants_como_pedir', 'boton_accion_destino'],
  ['_sitios_v_blocks_decants_combos', 'accion_destino'],
] as const

/**
 * Las columnas con los valores que agregó esta migración. Un test compara las de `COLUMNAS_DEL_DESTINO` con las columnas de la base
 * que usan el tipo, sin las de los bloques nuevos (`migracion-decants-secciones.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  ...COLUMNAS_DEL_DESTINO,
  ...COLUMNAS_DE_LOS_BLOQUES_NUEVOS,
].map(([tabla, columna]) => ({ tabla, columna, valores: DESTINOS_NUEVOS }))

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
        `No se pueden revertir las secciones de decants: la tabla «${tabla}» usa el valor «${valor}» en «${columna}», que agregó esta migración. Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'decantsQueEs' BEFORE 'pasarelaDeProductos';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'decantsComoPedir' BEFORE 'pasarelaDeProductos';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'decantsCombos' BEFORE 'pasarelaDeProductos';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_catalogo" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_destacados" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_promociones" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_local" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_pasarela" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_producto_estrella" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios" ALTER COLUMN "cabecera_boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios" ALTER COLUMN "bandera_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_catalogo" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_destacados" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_promociones" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_local" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_pasarela_v" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_producto_estrella" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_cabecera_boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_bandera_accion_destino" SET DATA TYPE text;
  DROP TYPE "public"."enum_accion_destino";
  CREATE TYPE "public"."enum_accion_destino" AS ENUM('faq', 'testimonios', 'sobreMi', 'contacto', 'marcas', 'comoTrabajo', 'proposito', 'portada', 'galeria', 'enlaces', 'cifras', 'propuestas', 'contenidos', 'catalogo', 'destacados', 'promociones', 'local', 'sabrinaHero', 'sabrinaPilares', 'sabrinaExperiencias', 'sabrinaPack', 'sabrinaReels', 'pasarelaDeProductos', 'productoEstrella');
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_catalogo" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_destacados" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_promociones" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_local" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_pasarela" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_producto_estrella" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios" ALTER COLUMN "cabecera_boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "cabecera_boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios" ALTER COLUMN "bandera_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "bandera_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_catalogo" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_destacados" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_promociones" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_local" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_pasarela_v" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_producto_estrella" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_cabecera_boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "version_cabecera_boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_bandera_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "version_bandera_accion_destino"::"public"."enum_accion_destino";`)
}
