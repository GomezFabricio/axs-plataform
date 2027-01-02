import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * Las columnas del molde de comercios (tarea 1 del molde de comercios, diseño 5.8), que usan los valores de
 * `20261231_060619_comercios_valores`:
 * - `parametros.lugares_por_molde_comercios`, el parámetro de lugares de un sitio de comercios, que nace en 6, como perfumes.
 * - `productos.categoria`, la categoría de un producto de comercios, nula en los que ya existen.
 * - Sin `NOT NULL` en `productos.casa` y en `productos_presentaciones.etiqueta`: en comercios la marca puede quedar vacía y, con una sola
 *   opción, también su nombre. En los demás moldes las siguen pidiendo dos reglas de cada guardado (`marcaSegunElMolde` y
 *   `etiquetaSegunElMolde`, en `collections/Productos.ts`).
 * - «Es un caso de» en los rubros de la sección de rubros del sitio de Axs y en sus versiones: un tipo enumerado nuevo con los tres
 *   rubros y su columna, nula en los que ya existen.
 *
 * Ninguna toca datos que ya existen. Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base
 * `axs_verif_comercios_t1` con todas las anteriores aplicadas, junto con las de los valores, y se pasaron acá tal cual; su `.json` es el
 * que generó el CLI. Cambios a mano: los tipos se importan con `import type`, se quitaron los parámetros sin uso, y la comprobación de
 * `down()`.
 *
 * `down()` se niega antes de tocar nada si revertir perdería algo o dejaría la base con filas que el código de antes no acepta
 * (`comprobarQueNadaUsaLasColumnasDeComercios`): un producto sin marca o una opción sin nombre (volver a `NOT NULL` fallaría, y en
 * blanco no pasarían el `required` de antes), una categoría escrita o un rubro que es un caso de otro (soltar la columna los borraría) o
 * el parámetro de comercios distinto de 6 (lo que fijó Axs no vuelve al subir de nuevo). No borra ni cambia filas: hay que hacerlo a
 * mano (el patrón de D55 del proyecto 4).
 *
 * **Va en la tanda** (D91 del molde de marca personal): su negativa es la primera de `NEGATIVAS` en `lib/tandaDeMigraciones.ts` y su
 * `down()` empieza llamando a `comprobarQueLaTandaPuedeBajar`. Cuando se escribió era la última registrada, la primera que baja.
 *
 * Sin identificadores de 64 caracteres o más.
 */

const NOMBRE = '20261231_060620_comercios_columnas'

/** Lo que tenía `lugares_por_molde_comercios` al subir: su valor por defecto. */
const LUGARES_INICIALES_DE_COMERCIOS = 6

type Db = MigrateDownArgs['db']

async function cuantas(db: Db, consulta: ReturnType<typeof sql>): Promise<number> {
  const { rows } = await db.execute(consulta)
  return Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
}

function frenar(motivo: string, queHacer: string): never {
  throw new Error(`No se puede revertir «${NOMBRE}»: ${motivo}. ${queHacer} antes de revertir: la migración no cambia ni borra datos.`)
}

/** Un producto sin marca, con una opción sin nombre o con categoría: lo que mira la negativa mientras siguen las columnas de los productos. */
async function comprobarLosProductos(db: Db): Promise<void> {
  const sinMarca = await cuantas(db, sql`SELECT count(*)::int AS total FROM "productos" WHERE "casa" IS NULL OR btrim("casa") = ''`)
  if (sinMarca > 0) {
    frenar(
      sinMarca === 1 ? '1 producto no tiene marca (la columna «casa» de la tabla «productos»)' : `${sinMarca} productos no tienen marca (la columna «casa» de la tabla «productos»)`,
      sinMarca === 1 ? 'Escribile la marca a mano' : 'Escribile la marca a mano a cada uno',
    )
  }
  const sinNombre = await cuantas(
    db,
    sql`SELECT count(DISTINCT "_parent_id")::int AS total FROM "productos_presentaciones" WHERE "etiqueta" IS NULL OR btrim("etiqueta") = ''`,
  )
  if (sinNombre > 0) {
    frenar(
      sinNombre === 1
        ? '1 producto tiene una opción sin nombre (la columna «etiqueta» de la tabla «productos_presentaciones»)'
        : `${sinNombre} productos tienen una opción sin nombre (la columna «etiqueta» de la tabla «productos_presentaciones»)`,
      'Escribile el nombre a mano a cada opción',
    )
  }
  const conCategoria = await cuantas(db, sql`SELECT count(*)::int AS total FROM "productos" WHERE btrim(coalesce("categoria", '')) <> ''`)
  if (conCategoria > 0) {
    frenar(
      conCategoria === 1 ? '1 producto tiene categoría (la columna «categoria» de la tabla «productos»)' : `${conCategoria} productos tienen categoría (la columna «categoria» de la tabla «productos»)`,
      conCategoria === 1 ? 'Vaciala a mano' : 'Vacialas a mano',
    )
  }
}

/**
 * Lanza, sin cambiar nada, si alguna fila usa lo que esta migración suma, con el mensaje de lo primero que encuentra: un producto sin
 * marca o con una opción sin nombre (nulos o en blanco, F5 del preflight del molde de comercios), un producto con categoría, un rubro
 * que es un caso de otro (en lo guardado o en una versión) o el parámetro de lugares de comercios distinto de 6. Mira solo las columnas que
 * siguen en la base: en un lote que baja entero, la tabla de los rubros de Axs ya no está cuando baja una de antes (D91 del molde de
 * marca personal).
 */
export async function comprobarQueNadaUsaLasColumnasDeComercios(db: Db): Promise<void> {
  if (await existeLaColumna(db, 'productos', 'categoria')) await comprobarLosProductos(db)
  for (const tabla of ['sitios_blocks_axs_rubros_rubros', '_sitios_v_blocks_axs_rubros_rubros']) {
    if (!(await existeLaColumna(db, tabla, 'es_un_caso_de'))) continue
    const casos = await cuantas(db, sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE "es_un_caso_de" IS NOT NULL`)
    if (casos > 0) {
      frenar(
        `${casos === 1 ? '1 rubro es' : `${casos} rubros son`} un caso de otro (la columna «es_un_caso_de» de la tabla «${tabla}»)`,
        'Sacale «Es un caso de» a mano a cada uno, en el sitio y en sus versiones',
      )
    }
  }
  if (!(await existeLaColumna(db, 'parametros', 'lugares_por_molde_comercios'))) return
  const cambiados = await cuantas(
    db,
    sql`SELECT count(*)::int AS total FROM "parametros" WHERE "lugares_por_molde_comercios" IS DISTINCT FROM ${LUGARES_INICIALES_DE_COMERCIOS}`,
  )
  if (cambiados > 0) {
    frenar(
      `el parámetro de lugares de comercio no es ${LUGARES_INICIALES_DE_COMERCIOS} (la columna «lugares_por_molde_comercios» de la tabla «parametros»)`,
      `Dejalo en ${LUGARES_INICIALES_DE_COMERCIOS} desde los parámetros del panel`,
    )
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sitios_blocks_axs_rubros_rubros_es_un_caso_de" AS ENUM('marcaPersonal', 'perfumes', 'comercios');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_rubros_rubros_es_un_caso_de" AS ENUM('marcaPersonal', 'perfumes', 'comercios');
  ALTER TABLE "productos_presentaciones" ALTER COLUMN "etiqueta" DROP NOT NULL;
  ALTER TABLE "productos" ALTER COLUMN "casa" DROP NOT NULL;
  ALTER TABLE "sitios_blocks_axs_rubros_rubros" ADD COLUMN "es_un_caso_de" "enum_sitios_blocks_axs_rubros_rubros_es_un_caso_de";
  ALTER TABLE "_sitios_v_blocks_axs_rubros_rubros" ADD COLUMN "es_un_caso_de" "enum__sitios_v_blocks_axs_rubros_rubros_es_un_caso_de";
  ALTER TABLE "productos" ADD COLUMN "categoria" varchar;
  ALTER TABLE "parametros" ADD COLUMN "lugares_por_molde_comercios" numeric DEFAULT 6 NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNadaUsaLasColumnasDeComercios(db)
  await db.execute(sql`
   ALTER TABLE "productos_presentaciones" ALTER COLUMN "etiqueta" SET NOT NULL;
  ALTER TABLE "productos" ALTER COLUMN "casa" SET NOT NULL;
  ALTER TABLE "sitios_blocks_axs_rubros_rubros" DROP COLUMN "es_un_caso_de";
  ALTER TABLE "_sitios_v_blocks_axs_rubros_rubros" DROP COLUMN "es_un_caso_de";
  ALTER TABLE "productos" DROP COLUMN "categoria";
  ALTER TABLE "parametros" DROP COLUMN "lugares_por_molde_comercios";
  DROP TYPE "public"."enum_sitios_blocks_axs_rubros_rubros_es_un_caso_de";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_rubros_rubros_es_un_caso_de";`)
}
