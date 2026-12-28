import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { nuevaReferencia } from '../cobros/dominio/dinero'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'
import { MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION } from './20261228_041500_suscripciones_y_cobros'

/**
 * La cortesía de las clientas que ya existen (tarea 7 del proyecto de suscripciones y cobros, D18 y D33): desde que un sitio sale al
 * público solo con una suscripción `activa` o `enGracia`, una clienta sin suscripción dejaría su sitio fuera del aire. Esta migración
 * le da una suscripción `cortesia`, `activa`, de 0 pesos y con el motivo «Clienta anterior a los cobros» a cada clienta que no tiene
 * una viva (ni `dadaDeBaja` ni `borrada`), y deja su entrada en el historial. Es SQL a mano: no cambia el esquema, así que su `.json`
 * es el de `20261228_041500_suscripciones_y_cobros`, como el de las migraciones de datos anteriores. Sigue a esa.
 *
 * El plan de la cortesía sale del molde del sitio de la clienta (G6 del preflight, D66): `generico` si el molde es de marca personal o
 * de perfumes (los moldes genéricos al día de esta migración) y sin sitio, `aMedida` si no. Siempre mensual.
 *
 * Aplicarla dos veces no repite nada: solo mira a las clientas sin suscripción viva. Al terminar cuenta las que siguen sin ella y
 * lanza si queda alguna (D33): una clienta salteada se quedaría sin sitio.
 *
 * `down()` quita exactamente las suscripciones `medio = cortesia` con ese motivo, que no son nada más que las que puso `up()`. Antes
 * corre las negativas de toda la tanda (D91 del molde de marca personal) y después la suya (D52): se niega, sin cambiar nada, si
 * alguna de esas cortesías tiene un cobro. Las que tienen otro motivo, o las de pago, no se tocan: la negativa de
 * `_suscripciones_y_cobros` las cuenta como filas reales y frena la tanda (G2 del preflight).
 */

const MOLDES_GENERICOS = ['marcaPersonal', 'perfumes']

type Db = MigrateDownArgs['db']

/**
 * Lanza, sin cambiar nada, si alguna cortesía de la migración tiene un cobro: quitarla dejaría ese cobro sin su suscripción (D52).
 * El mensaje dice cuántas.
 */
export async function comprobarQueNingunaCortesiaTengaCobros(db: Db): Promise<void> {
  const { rows } = await db.execute(sql`
    SELECT count(*)::int AS total FROM "suscripciones" AS "s"
    WHERE "s"."medio" = 'cortesia' AND "s"."motivo_de_cortesia" IS NOT DISTINCT FROM ${MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION}::text
      AND EXISTS (SELECT 1 FROM "cobros" AS "c" WHERE "c"."suscripcion_id" = "s"."id")`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total === 0) return
  const cuales = total === 1 ? '1 cortesía tiene cobros' : `${total} cortesías tienen cobros`
  throw new Error(
    `No se puede revertir la cortesía de las clientas: ${cuales}. Revertir dejaría cobros sin su suscripción.`,
  )
}

/** Cuántas clientas no tienen una suscripción viva. */
async function clientasSinSuscripcion(db: MigrateUpArgs['db']): Promise<Array<{ id: number; molde: string | null }>> {
  const { rows } = await db.execute(sql`
    SELECT "c"."id", "s"."molde"::text AS "molde" FROM "clientas" AS "c"
    LEFT JOIN "sitios" AS "s" ON "s"."clienta_id" = "c"."id"
    WHERE NOT EXISTS (
      SELECT 1 FROM "suscripciones" AS "x"
      WHERE "x"."clienta_id" = "c"."id" AND "x"."estado" NOT IN ('dadaDeBaja', 'borrada')
    )
    ORDER BY "c"."id"`)
  return rows as Array<{ id: number; molde: string | null }>
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const { id, molde } of await clientasSinSuscripcion(db)) {
    const plan = molde === null || MOLDES_GENERICOS.includes(molde) ? 'generico' : 'aMedida'
    const { rows } = await db.execute(sql`
      INSERT INTO "suscripciones" ("clienta_id", "plan", "periodicidad", "medio", "estado", "monto", "monto_sin_cupon", "referencia", "motivo_de_cortesia")
      VALUES (${id}, ${plan}::"enum_suscripciones_plan", 'mensual', 'cortesia', 'activa', 0, 0, ${nuevaReferencia()}, ${MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION})
      RETURNING "id"`)
    // Una fila que la base descartó no tiene id: no se le escribe el historial, y la cuenta de abajo la encuentra sin suscripción.
    const suscripcion = (rows[0] as { id: number } | undefined)?.id
    if (suscripcion === undefined) continue
    await db.execute(sql`
      INSERT INTO "suscripciones_historial" ("_order", "_parent_id", "id", "en", "a", "porque", "quien")
      VALUES (1, ${suscripcion}, substr(md5(random()::text || clock_timestamp()::text), 1, 24), now(), 'activa', ${MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION}, 'sistema')`)
  }
  const salteadas = await clientasSinSuscripcion(db)
  if (salteadas.length > 0) {
    throw new Error(
      `La cortesía de las clientas no alcanzó a todas: ${salteadas.length} siguen sin suscripción y sus sitios quedarían fuera del aire (ids: ${salteadas.map(({ id }) => id).join(', ')}).`,
    )
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunaCortesiaTengaCobros(db)
  await db.execute(sql`
    DELETE FROM "suscripciones"
    WHERE "medio" = 'cortesia' AND "motivo_de_cortesia" IS NOT DISTINCT FROM ${MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION}::text;`)
}
