import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los permisos de las altas y la acción del correo (tarea 3 del proyecto del alta con vista previa, sección 16 del diseño, D28, D71 y
 * D73): suma al tipo enumerado de los permisos de un perfil `altas.ver` y `altas.administrar`, y al de la acción del registro de
 * cambios de acceso `correoDePersona`, la entrada que deja «Cambiar el correo» de una persona después de entregarle los accesos.
 * Solo los valores: ningún perfil cambia en la base, porque el Dueño de Axs los recibe por ser dueño (`aportesDelPerfil`) y la
 * Titular y la Editora no tienen ninguno. Va sola y antes de toda migración del alta que los use: Postgres no deja usar un valor
 * nuevo de un tipo enumerado en la misma transacción que lo agrega, y Payload corre cada migración en la suya (D39 del molde de
 * perfumerías).
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra la cadena anterior, y su `.json` es el del comando: tres
 * `ADD VALUE`, al final de cada tipo (el catálogo suma el módulo de altas después del de cobros, y la acción nueva va después de
 * `contenidoBorrado`). Cambios a mano: los tipos se importan con `import type`, se quitaron los parámetros sin uso y `down()` empieza
 * con las comprobaciones. Sin identificadores de 64 caracteres o más. El nombre va después de
 * `20261228_235500_credenciales_de_mercado_pago` y no se llama `_altas` a secas: los tests buscan una migración por el final de su
 * nombre, y `_altas` también es el final de las que siguen en este proyecto.
 *
 * Postgres no quita un valor de un tipo enumerado: `down()` pasa cada columna a texto, rearma el tipo con los valores de antes y la
 * vuelve al tipo. Eso no se puede hacer si alguna fila guarda uno de los valores nuevos, y por eso `down()` primero lo comprueba
 * (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si alguna lo guarda, lanza diciendo qué tabla y qué valor, sin tocar nada y sin
 * borrar filas (D55 del proyecto 4): un perfil con `altas.ver` se cambia a mano, y el registro de cambios de acceso no se edita ni se
 * borra, así que con una entrada `correoDePersona` esta migración ya no baja. Es la última registrada, así que es la primera que
 * baja: corre antes la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal y D66 del
 * proyecto de cobros), que trae la suya en primer lugar.
 *
 * Los dos tipos los rearman también migraciones anteriores con listas fijas de antes de estos valores (`20261228_235500_credenciales_de_mercado_pago`
 * y otras para los permisos, `20261228_221500_registro_contenido_borrado` y `20261215_023734_panel_personas` para la acción): en toda
 * reversión que baje una de ellas, esta baja antes y sube después.
 */

/**
 * Las columnas que `down()` vuelve al tipo de antes, con los valores que esta migración agregó a ese tipo. Un test compara la lista con
 * las columnas de la base que usan cada tipo (`migracion-permisos-de-altas.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; tipo: string; valores: readonly string[] }> = [
  { tabla: 'perfiles_permisos', columna: 'value', tipo: 'enum_perfiles_permisos', valores: ['altas.ver', 'altas.administrar'] },
  { tabla: 'cambios_de_acceso', columna: 'accion', tipo: 'enum_cambios_de_acceso_accion', valores: ['correoDePersona'] },
]

/**
 * Lanza, sin cambiar nada, si alguna fila usa un valor que agregó esta migración: con él puesto, volver el tipo al de antes falla. Un
 * perfil se cambia a mano; el registro no se edita ni se borra. El mensaje dice la tabla, la columna y el valor. Una tabla que ya no
 * está no tiene nada que mirar.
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
    if (typeof valor !== 'string') continue
    if (tabla === 'cambios_de_acceso') {
      throw new Error(
        `No se pueden revertir los permisos de altas: la tabla «${tabla}» usa el valor «${valor}» en «${columna}», que agregó esta migración. El registro de cambios no se edita ni se borra: esta migración ya no se revierte.`,
      )
    }
    throw new Error(
      `No se pueden revertir los permisos de altas: la tabla «${tabla}» usa el valor «${valor}» en «${columna}», que agregó esta migración. Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
    )
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'altas.ver';
  ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'altas.administrar';
  ALTER TYPE "public"."enum_cambios_de_acceso_accion" ADD VALUE 'correoDePersona';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await db.execute(sql`
   ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_perfiles_permisos";
  CREATE TYPE "public"."enum_perfiles_permisos" AS ENUM('clientas.ver', 'clientas.crear', 'clientas.editar', 'clientas.borrar', 'personas.ver', 'personas.crear', 'personas.editar', 'personas.borrar', 'personas.asignarPerfiles', 'perfiles.ver', 'perfiles.crear', 'perfiles.editar', 'perfiles.borrar', 'fotos.ver', 'fotos.subir', 'fotos.editar', 'fotos.borrar', 'videos.ver', 'videos.subir', 'videos.editar', 'videos.borrar', 'sitio.ver', 'sitio.editar', 'sitio.publicar', 'productos.ver', 'productos.editar', 'registro.ver', 'parametros.ver', 'parametros.editar', 'cobros.ver', 'cobros.pagar', 'cobros.darDeBaja', 'cobros.administrar', 'cobros.confirmarTransferencias', 'cobros.configurarCredenciales', 'precios.editar', 'cupones.editar');
  ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE "public"."enum_perfiles_permisos" USING "value"::"public"."enum_perfiles_permisos";
  ALTER TABLE "cambios_de_acceso" ALTER COLUMN "accion" SET DATA TYPE text;
  DROP TYPE "public"."enum_cambios_de_acceso_accion";
  CREATE TYPE "public"."enum_cambios_de_acceso_accion" AS ENUM('perfilCreado', 'perfilEditado', 'perfilBorrado', 'perfilesDePersona', 'alcanceDePersona', 'claveProvisoria', 'contenidoBorrado');
  ALTER TABLE "cambios_de_acceso" ALTER COLUMN "accion" SET DATA TYPE "public"."enum_cambios_de_acceso_accion" USING "accion"::"public"."enum_cambios_de_acceso_accion";`)
}
