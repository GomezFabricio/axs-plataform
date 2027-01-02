import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los valores nuevos del destino de una acción (`enum_accion_destino`) para las cuatro secciones de productos del molde de
 * perfumes (tarea 4 del proyecto 4b): `catalogo`, `destacados`, `promociones` y `local`, que un botón ya puede elegir como
 * destino. Va sola y antes de `20261219_214627_perfumes_secciones_bloques`: Postgres no deja usar un valor nuevo de un tipo
 * enumerado en la misma transacción que lo agrega, y Payload corre cada migración en la suya (D39 del molde de perfumerías).
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) dentro de una sola migración con los bloques, contra una
 * base `axs_verif_*` con todas las anteriores aplicadas, y se pasaron acá tal cual. Postgres no quita un valor de un tipo
 * enumerado: `down()` (también el del CLI) pasa cada columna a texto, rearma el tipo con los valores de antes y la vuelve al
 * tipo. Eso no se puede hacer si alguna fila usa un valor nuevo (un botón que lleva al catálogo): por eso `down()` primero lo
 * comprueba (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si alguna lo usa, lanza diciendo qué tabla y qué valor, sin tocar
 * nada. No borra filas: hay que cambiarlas a mano. La migración de los bloques, que baja primero en la misma tanda, hace la misma
 * comprobación antes de soltar sus tablas, así la tanda no queda a medio revertir (el patrón de D55 del proyecto 4). Agregado a
 * mano.
 *
 * Su `.json` es el de la migración anterior con ese tipo al día. Sin identificadores de 64 caracteres o más.
 */

const DESTINOS_NUEVOS = ['catalogo', 'destacados', 'promociones', 'local']

/**
 * Las columnas de las tablas que ya existían que `down()` vuelve al tipo de antes, con los valores que esta migración agregó a
 * ese tipo. Son las que rearma el `down()` que generó el CLI; un test compara la lista con las columnas de la base que usan el
 * tipo, sin las de las tablas de los bloques nuevos (`migracion-secciones-de-productos.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  ['sitios_blocks_portada', 'boton_principal_accion_destino'],
  ['sitios_blocks_portada', 'boton_secundario_accion_destino'],
  ['sitios_blocks_enlaces_enlaces', 'accion_destino'],
  ['sitios_blocks_propuestas_propuestas', 'boton_accion_destino'],
  ['sitios_blocks_sabrina_hero', 'boton_principal_accion_destino'],
  ['sitios_blocks_sabrina_hero', 'boton_secundario_accion_destino'],
  ['sitios_blocks_sabrina_pack', 'boton_accion_destino'],
  ['sitios', 'cabecera_boton_accion_destino'],
  ['sitios', 'bandera_accion_destino'],
  ['_sitios_v_blocks_portada', 'boton_principal_accion_destino'],
  ['_sitios_v_blocks_portada', 'boton_secundario_accion_destino'],
  ['_sitios_v_blocks_enlaces_enlaces', 'accion_destino'],
  ['_sitios_v_blocks_propuestas_propuestas', 'boton_accion_destino'],
  ['_sitios_v_blocks_sabrina_hero', 'boton_principal_accion_destino'],
  ['_sitios_v_blocks_sabrina_hero', 'boton_secundario_accion_destino'],
  ['_sitios_v_blocks_sabrina_pack', 'boton_accion_destino'],
  ['_sitios_v', 'version_cabecera_boton_accion_destino'],
  ['_sitios_v', 'version_bandera_accion_destino'],
].map(([tabla, columna]) => ({ tabla: tabla!, columna: columna!, valores: DESTINOS_NUEVOS }))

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
        `No se pueden revertir las secciones de productos: la tabla «${tabla}» usa el valor «${valor}» en «${columna}», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'catalogo' BEFORE 'sabrinaHero';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'destacados' BEFORE 'sabrinaHero';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'promociones' BEFORE 'sabrinaHero';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'local' BEFORE 'sabrinaHero';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios" ALTER COLUMN "cabecera_boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios" ALTER COLUMN "bandera_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_cabecera_boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_bandera_accion_destino" SET DATA TYPE text;
  DROP TYPE "public"."enum_accion_destino";
  CREATE TYPE "public"."enum_accion_destino" AS ENUM('faq', 'testimonios', 'sobreMi', 'contacto', 'marcas', 'comoTrabajo', 'proposito', 'portada', 'galeria', 'enlaces', 'cifras', 'propuestas', 'contenidos', 'sabrinaHero', 'sabrinaPilares', 'sabrinaExperiencias', 'sabrinaPack', 'sabrinaReels');
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios" ALTER COLUMN "cabecera_boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "cabecera_boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios" ALTER COLUMN "bandera_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "bandera_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_cabecera_boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "version_cabecera_boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_bandera_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "version_bandera_accion_destino"::"public"."enum_accion_destino";`)
}
