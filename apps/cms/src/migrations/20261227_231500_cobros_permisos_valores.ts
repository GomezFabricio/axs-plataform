import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Los permisos de cobros (tarea 3 del proyecto de suscripciones y cobros, sección 16 del diseño): suma al tipo enumerado de los
 * permisos de un perfil `cobros.ver`, `cobros.pagar`, `cobros.darDeBaja`, `cobros.administrar`, `cobros.confirmarTransferencias`,
 * `precios.editar` y `cupones.editar`. Solo los valores: ningún perfil cambia en la base, porque la Titular y el Dueño de Axs los
 * reciben por ser dueños (`aportesDelPerfil`) y la Editora no tiene ninguno. Va sola y antes de toda migración de cobros que los
 * use: Postgres no deja usar un valor nuevo de un tipo enumerado en la misma transacción que lo agrega, y Payload corre cada
 * migración en la suya (D39 del molde de perfumerías).
 *
 * Las sentencias las generó la comparación de `payload migrate:create` (Payload 3.93.0) entre el tipo de la base y el catálogo
 * con el módulo de cobros: siete `ADD VALUE`, al final, detrás de `parametros.editar` (el catálogo los lista en ese orden). Su
 * `.json` es el de la migración anterior con el tipo de los permisos al día. Cambios a mano: los tipos se importan con
 * `import type`, se quitaron los parámetros sin uso y `down()` empieza con las comprobaciones. Sin identificadores de 64
 * caracteres o más.
 *
 * Postgres no quita un valor de un tipo enumerado: `down()` pasa la columna a texto, rearma el tipo con los valores de antes y la
 * vuelve al tipo. Eso no se puede hacer si algún perfil guarda uno de los valores nuevos: por eso `down()` primero lo comprueba
 * (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si alguno lo guarda, lanza diciendo qué tabla y qué valor, sin tocar nada. No
 * borra filas (D55 del proyecto 4): hay que cambiar esos perfiles a mano. Es la última registrada, así que es la primera que baja:
 * corre la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal), que incluye la de esta
 * migración en primer lugar, y con un producto cargado se niega antes de tocar nada. Toda migración posterior suma sus negativas a
 * esa tanda.
 *
 * El tipo lo rearman también `20261219_202150_productos_permisos_valores` y `20261217_060606_permiso_sitio_publicar` con listas fijas
 * de antes de estos valores: en toda reversión que baje una de ellas, esta baja antes y sube después.
 */

const PERMISOS_NUEVOS = [
  'cobros.ver',
  'cobros.pagar',
  'cobros.darDeBaja',
  'cobros.administrar',
  'cobros.confirmarTransferencias',
  'precios.editar',
  'cupones.editar',
]

/**
 * Las columnas que `down()` vuelve al tipo de antes, con los valores que esta migración agregó a ese tipo. Un test compara la
 * lista con las columnas de la base que usan este tipo (`migracion-cobros-permisos.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  { tabla: 'perfiles_permisos', columna: 'value', valores: PERMISOS_NUEVOS },
]

/**
 * Lanza, sin cambiar nada, si alguna fila de esas columnas usa un valor que agregó esta migración: con él puesto, volver el tipo al
 * de antes falla. El mensaje dice la tabla, la columna y el valor.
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
        `No se pueden revertir los permisos de cobros: la tabla «${tabla}» usa el valor «${valor}» en «${columna}», que agregó esta migración. Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'cobros.ver';
  ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'cobros.pagar';
  ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'cobros.darDeBaja';
  ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'cobros.administrar';
  ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'cobros.confirmarTransferencias';
  ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'precios.editar';
  ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'cupones.editar';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await db.execute(sql`
   ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_perfiles_permisos";
  CREATE TYPE "public"."enum_perfiles_permisos" AS ENUM('clientas.ver', 'clientas.crear', 'clientas.editar', 'clientas.borrar', 'personas.ver', 'personas.crear', 'personas.editar', 'personas.borrar', 'personas.asignarPerfiles', 'perfiles.ver', 'perfiles.crear', 'perfiles.editar', 'perfiles.borrar', 'fotos.ver', 'fotos.subir', 'fotos.editar', 'fotos.borrar', 'videos.ver', 'videos.subir', 'videos.editar', 'videos.borrar', 'sitio.ver', 'sitio.editar', 'sitio.publicar', 'productos.ver', 'productos.editar', 'registro.ver', 'parametros.ver', 'parametros.editar');
  ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE "public"."enum_perfiles_permisos" USING "value"::"public"."enum_perfiles_permisos";`)
}
