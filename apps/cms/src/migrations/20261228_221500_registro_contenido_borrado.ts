import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * El registro del contenido borrado (tarea 22b del proyecto de suscripciones y cobros, sección 14, D42, G8 del preflight): suma al
 * tipo enumerado de la acción del registro de cambios de acceso el valor `contenidoBorrado`, la entrada que deja «Borrar el
 * contenido» de un cliente con quién lo hizo y qué cliente. Solo el valor: el cliente va en `despues` (`{ clienta }`), que ya existe,
 * así la tabla no cambia de forma. Nada usa el valor en esta migración: Postgres no deja usar un valor nuevo de un tipo enumerado en
 * la misma transacción que lo agrega (D39 del molde de perfumerías).
 *
 * La sentencia la generó `payload migrate:create` (Payload 3.93.0) contra la cadena anterior, y su `.json` es el del comando. Cambios a
 * mano: los tipos se importan con `import type`, se quitaron los parámetros sin uso y `down()` empieza con las comprobaciones. El nombre
 * va después de `20261228_201500_pedidos_de_arrepentimiento`. Sin identificadores de 64 caracteres o más.
 *
 * Postgres no quita un valor de un tipo enumerado: `down()` pasa la columna a texto, rearma el tipo con los valores de antes y la
 * vuelve al tipo. Con una entrada `contenidoBorrado` guardada eso falla, y el registro no se edita ni se borra (ni siquiera para
 * revertir): `down()` se niega antes de tocar nada (`comprobarQueNingunaEntradaEsDeContenidoBorrado`, D52 y D55 del proyecto 4), sin
 * borrar filas. Es la última registrada, así que es la primera que baja: corre antes la comprobación de toda la tanda
 * (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal), que trae la suya en primer lugar.
 *
 * El tipo lo rearma también `20261215_023734_panel_personas` con una lista fija de antes de `claveProvisoria`: en toda reversión que
 * baje aquella, esta baja antes y sube después (`migracion-del-panel.test.ts`).
 */

/**
 * Las columnas que `down()` vuelve al tipo de antes, con el valor que esta migración agregó a ese tipo. Un test compara la lista con
 * las columnas de la base que usan este tipo (`migracion-registro-contenido-borrado.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  { tabla: 'cambios_de_acceso', columna: 'accion', valores: ['contenidoBorrado'] },
]

/**
 * Lanza, sin cambiar nada, si alguna entrada del registro usa el valor que agregó esta migración: con ella puesta, volver el tipo al de
 * antes falla, y el registro no se edita ni se borra.
 */
export async function comprobarQueNingunaEntradaEsDeContenidoBorrado(db: MigrateDownArgs['db']): Promise<void> {
  for (const { tabla, columna, valores } of COLUMNAS_CON_VALORES_NUEVOS) {
    const lista = sql.join(
      valores.map((valor) => sql`${valor}`),
      sql`, `,
    )
    const { rows } = await db.execute(
      sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE ${sql.identifier(columna)}::text IN (${lista})`,
    )
    const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (total > 0) {
      throw new Error(`No se puede revertir el registro del contenido borrado: la tabla «${tabla}» tiene datos. Revertir borraría cobros o registros.`)
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_cambios_de_acceso_accion" ADD VALUE 'contenidoBorrado';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunaEntradaEsDeContenidoBorrado(db)
  await db.execute(sql`
   ALTER TABLE "cambios_de_acceso" ALTER COLUMN "accion" SET DATA TYPE text;
  DROP TYPE "public"."enum_cambios_de_acceso_accion";
  CREATE TYPE "public"."enum_cambios_de_acceso_accion" AS ENUM('perfilCreado', 'perfilEditado', 'perfilBorrado', 'perfilesDePersona', 'alcanceDePersona', 'claveProvisoria');
  ALTER TABLE "cambios_de_acceso" ALTER COLUMN "accion" SET DATA TYPE "public"."enum_cambios_de_acceso_accion" USING "accion"::"public"."enum_cambios_de_acceso_accion";`)
}
