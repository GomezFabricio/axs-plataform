import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Los permisos de la colección de productos (tarea 2 del proyecto 4b): suma `productos.ver` y `productos.editar` al tipo
 * enumerado de los permisos de un perfil. Va sola y antes de `20261219_202151_productos_permisos_datos`, que los usa:
 * Postgres no deja usar un valor nuevo de un tipo enumerado en la misma transacción que lo agrega, y Payload corre cada
 * migración en la suya (D39 del molde de perfumerías).
 *
 * Las sentencias las generó `payload migrate:create productos_permisos_valores` (Payload 3.93.0), contra una base
 * `axs_verif_*` con todas las anteriores aplicadas, junto con las tablas de productos, y se pasaron acá tal cual; las tablas
 * y el parámetro fueron a `20261219_202152_productos`. Cambios a mano: los tipos se importan con `import type`, como en las
 * demás, y se quitaron los parámetros sin uso.
 *
 * Postgres no quita un valor de un tipo enumerado: `down()` (también el del CLI) pasa la columna a texto, rearma el tipo con
 * los valores de antes y la vuelve al tipo. Eso no se puede hacer si algún perfil guarda uno de los permisos nuevos: por
 * eso `down()` primero lo comprueba (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si alguno lo guarda, lanza diciendo
 * qué tabla y qué valor, sin tocar nada. No borra filas: es el patrón de D55 del proyecto 4. En la tanda, la de datos baja
 * antes y quita las filas `productos.*` que ella agregó, como `datos_sitio_publicar`.
 *
 * Su `.json` es el de la migración anterior con el tipo de los permisos al día. Sin identificadores de 64 caracteres o más.
 */

const PERMISOS_NUEVOS = ['productos.ver', 'productos.editar']

/**
 * Las columnas que `down()` vuelve al tipo de antes, con los valores que esta migración agregó a ese tipo. Es la que rearma
 * el `down()` que generó el CLI; un test compara la lista con las columnas de la base que usan este tipo
 * (`migracion-productos.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  { tabla: 'perfiles_permisos', columna: 'value', valores: PERMISOS_NUEVOS },
]

/**
 * Lanza, sin cambiar nada, si alguna fila de esas columnas usa un valor que agregó esta migración: con él puesto, volver el
 * tipo al de antes falla. El mensaje dice la tabla, la columna y el valor.
 */
export async function comprobarQueNingunaFilaUsaLosValoresNuevos(db: MigrateDownArgs['db']): Promise<void> {
  for (const { tabla, columna, valores } of COLUMNAS_CON_VALORES_NUEVOS) {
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
        `No se puede revertir la colección de productos: la tabla «${tabla}» usa el valor «${valor}» en «${columna}», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'productos.ver' BEFORE 'registro.ver';
  ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'productos.editar' BEFORE 'registro.ver';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await db.execute(sql`
   ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_perfiles_permisos";
  CREATE TYPE "public"."enum_perfiles_permisos" AS ENUM('clientas.ver', 'clientas.crear', 'clientas.editar', 'clientas.borrar', 'personas.ver', 'personas.crear', 'personas.editar', 'personas.borrar', 'personas.asignarPerfiles', 'perfiles.ver', 'perfiles.crear', 'perfiles.editar', 'perfiles.borrar', 'fotos.ver', 'fotos.subir', 'fotos.editar', 'fotos.borrar', 'videos.ver', 'videos.subir', 'videos.editar', 'videos.borrar', 'sitio.ver', 'sitio.editar', 'sitio.publicar', 'registro.ver', 'parametros.ver', 'parametros.editar');
  ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE "public"."enum_perfiles_permisos" USING "value"::"public"."enum_perfiles_permisos";`)
}
