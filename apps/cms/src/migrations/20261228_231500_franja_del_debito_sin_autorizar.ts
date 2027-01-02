import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * La franja del débito sin autorizar (ola final de la revisión de la rama del proyecto de suscripciones y cobros, I2): una columna de texto
 * en `parametros`, `cobros.textosDeLaFranja.debitoSinAutorizar`, con su valor inicial como valor por defecto. Es lo que lee la clienta en la
 * gracia de un débito automático que todavía no cobró ningún período (un sitio a medida recién publicado): no falló ningún cobro, falta
 * autorizar el débito.
 *
 * La sentencia es la que genera `payload migrate:create` (Payload 3.93.0) para un `text` obligatorio con valor inicial (la misma forma que
 * las otras columnas de la franja), y su `.json` es el de la migración anterior con esa columna agregada a `parametros`, con su `id` nuevo
 * (el `prevId` queda en ceros, como en todas). El nombre va después de `20261228_221500_registro_contenido_borrado`. Sin identificadores de
 * 64 caracteres o más.
 *
 * `down()` suelta la columna y con ella el texto: se niega, antes de tocar nada, si ya no es el inicial
 * (`comprobarQueLaFranjaDelDebitoSigueComoEmpezo`, D52): se perdería lo que Axs escribió. Es la última registrada, así que es la primera
 * que baja: corre antes la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal), que trae la
 * suya en primer lugar.
 *
 * La columna vive en la tabla que crea `_parametros` (proyecto del panel): esta baja antes y sube después en todo test que baje y suba
 * aquella.
 */

const COLUMNA = 'cobros_textos_de_la_franja_debito_sin_autorizar'

/** El valor inicial, el mismo de la sentencia de `up()`: escrito acá y no leído de `cobros/textos.ts`, así un cambio de aquel no cambia esto. */
const INICIAL = 'Falta autorizar tu débito: hacelo desde acá para que tu sitio no se pause.'

/** Lanza, sin cambiar nada, si el texto ya no es el inicial: soltar la columna perdería lo que escribió Axs. Sin la columna, nada. */
export async function comprobarQueLaFranjaDelDebitoSigueComoEmpezo(db: MigrateDownArgs['db']): Promise<void> {
  if (!(await existeLaColumna(db, 'parametros', COLUMNA))) return
  const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM "parametros" WHERE ${sql.identifier(COLUMNA)} IS DISTINCT FROM ${INICIAL}`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  throw new Error('No se puede revertir la franja del débito sin autorizar: la tabla «parametros» tiene datos. Revertir borraría cobros o registros.')
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "parametros" ADD COLUMN "cobros_textos_de_la_franja_debito_sin_autorizar" varchar DEFAULT 'Falta autorizar tu débito: hacelo desde acá para que tu sitio no se pause.' NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueLaFranjaDelDebitoSigueComoEmpezo(db)
  await db.execute(sql`
   ALTER TABLE "parametros" DROP COLUMN "cobros_textos_de_la_franja_debito_sin_autorizar";`)
}
