import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * El catálogo extendido y los textos de las fotos ilustrativas (tarea 5 del sitio de decants, secciones 6.5 y 8.4 del diseño):
 * en cada bloque de catálogo, los grupos de filtros que ofrece (`gruposDeFiltros`, una tabla de lista por cada una de las dos
 * tablas del bloque, la publicada y la de las versiones), qué hace con una presentación sin precio (`presentaciones_sin_precio`) y
 * los tres textos nuevos de la ficha (`textos_para_cuando`, `textos_botella`, `textos_prueba`); en los ajustes de `sitios` y de
 * sus versiones, los dos textos de las fotos ilustrativas.
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import
 * type`, se quitaron los parámetros sin uso, `up()` termina con los grupos de los catálogos que ya existían y `down()` empieza con
 * las comprobaciones. Sin identificadores de 64 caracteres o más.
 *
 * **Lo que ya existe no cambia** (sección 3 del diseño): cada columna nace con el valor por defecto de la colección (el texto de
 * partida, «a consultar»), que es lo que Postgres le pone a las filas que ya estaban, y cada catálogo guardado, publicado o en una
 * versión, recibe sus dos grupos de siempre, género y familia, en ese orden (lo que ya mostraba). Acosta y Casa Benítez siguen
 * igual. Los textos de las fotos ilustrativas también nacen con su texto de partida en todo sitio: el contrato los entrega vacíos
 * si el molde no muestra productos.
 *
 * `down()` suelta las tablas y las columnas, y con ellas lo que tengan: se niega, antes de tocar nada, si algún sitio tiene un
 * catálogo con otros grupos que género y familia, con las presentaciones sin precio ocultas o con alguno de los textos cambiado, o
 * unos textos de las fotos cambiados (`comprobarQueNingunCatalogoTengaDatosDeDecants`), y dice cuántos sitios. No borra nada: hay
 * que dejarlos como estaban a mano (el patrón de D53 y D55 del molde de perfumerías). Vacío y nulo no cuentan, como el texto de la
 * fecha de la promoción. Además corre la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca
 * personal, que incluye la de esta migración en primer lugar y es la que dice cuántos productos hay): con un producto cargado se
 * niega antes de tocar nada, así un lote con todo el molde no queda a medio revertir (D57 del molde de perfumerías, H2 del
 * preflight). Cuando se escribió era la última registrada; hoy le siguen las dos de las secciones exclusivas de decants (tarea 11), que bajan antes. Toda migración posterior suma sus negativas a esa tanda.
 */

const NOMBRE = '20261222_152154_decants_catalogo'

/** Los grupos con que nace todo catálogo, en su orden: lo que ya mostraba (género y familia). */
const GRUPOS_DE_SIEMPRE = ['genero', 'familia']

/** Los textos de partida del catálogo y de los ajustes, tal como los escribe `up()` (la colección los declara con estos valores). */
const TEXTOS_DE_PARTIDA_DEL_CATALOGO = [
  { columna: 'textos_para_cuando', texto: 'Para cuándo' },
  { columna: 'textos_botella', texto: 'Botella {numero}' },
  { columna: 'textos_prueba', texto: 'El decant junto a la botella de la que sale.' },
] as const

const TEXTOS_DE_PARTIDA_DE_LAS_FOTOS = [
  { columna: 'ilustrativa', texto: 'Imagen ilustrativa' },
  { columna: 'ilustrativa_detalle', texto: 'Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp.' },
] as const

type Db = MigrateDownArgs['db']
type Consulta = ReturnType<typeof sql>

/**
 * Las dos tablas del bloque de catálogo: la publicada y la de las versiones, con de dónde sale el sitio al que pertenece cada
 * catálogo (la publicada, por su padre directo; la de las versiones, por el padre de la versión) y el tipo enumerado de sus grupos.
 */
const TABLAS_DEL_BLOQUE = [
  {
    bloque: 'sitios_blocks_catalogo',
    grupos: 'sitios_blocks_catalogo_grupos_de_filtros',
    enumerado: '"public"."enum_sitios_blocks_catalogo_grupos_de_filtros"',
    desde: sql`"sitios_blocks_catalogo" AS "bloque"`,
    sitio: sql`"bloque"."_parent_id"`,
  },
  {
    bloque: '_sitios_v_blocks_catalogo',
    grupos: '_sitios_v_blocks_catalogo_grupos_de_filtros',
    enumerado: '"public"."enum__sitios_v_blocks_catalogo_grupos_de_filtros"',
    desde: sql`"_sitios_v_blocks_catalogo" AS "bloque" JOIN "_sitios_v" AS "version" ON "version"."id" = "bloque"."_parent_id"`,
    sitio: sql`"version"."parent_id"`,
  },
] as const

/** Suma a `afectados` los sitios de cada consulta (el mismo sitio no se cuenta dos veces) y dice si alguna devolvió alguno. */
async function sumarSitios(db: Db, consultas: Consulta[], afectados: Set<number>): Promise<boolean> {
  let hay = false
  for (const consulta of consultas) {
    const { rows } = await db.execute(consulta)
    for (const fila of rows) afectados.add(Number((fila as { sitio: unknown }).sitio))
    if (rows.length > 0) hay = true
  }
  return hay
}

/** Una condición por cada texto: cargado (ni nulo ni vacío) y distinto del de partida. */
function textoCambiado(columna: string, texto: string, tabla?: string): Consulta {
  const nombre = tabla === undefined ? sql.identifier(columna) : sql`${sql.identifier(tabla)}.${sql.identifier(columna)}`
  return sql`(${nombre} IS NOT NULL AND ${nombre} <> '' AND ${nombre} <> ${texto})`
}

/**
 * Lanza, sin cambiar nada, si algún sitio (publicado o en una versión) tiene datos que esta migración soltaría al bajar: un
 * catálogo con otros grupos de filtros que género y familia, con las presentaciones sin precio ocultas o con un texto nuevo
 * distinto del de partida, o unos textos de las fotos ilustrativas distintos de los de partida. El mensaje dice cuántos sitios y
 * qué datos.
 */
export async function comprobarQueNingunCatalogoTengaDatosDeDecants(db: Db): Promise<void> {
  const afectados = new Set<number>()
  const queHay: string[] = []
  const deSiempre = sql.raw(`ARRAY[${GRUPOS_DE_SIEMPRE.map((grupo) => `'${grupo}'`).join(', ')}]`)

  const otrosGrupos: Consulta[] = []
  const ocultas: Consulta[] = []
  const textosCambiados: Consulta[] = []
  for (const { grupos, desde, sitio } of TABLAS_DEL_BLOQUE) {
    // Los grupos en el orden en que se ven: un catálogo sin ninguno no tiene nada que perder.
    otrosGrupos.push(sql`SELECT ${sitio} AS "sitio" FROM ${desde} WHERE (
      SELECT array_agg("grupo"."value"::text ORDER BY "grupo"."order") FROM ${sql.identifier(grupos)} AS "grupo" WHERE "grupo"."parent_id" = "bloque"."id"
    ) <> ${deSiempre}`)
    ocultas.push(sql`SELECT ${sitio} AS "sitio" FROM ${desde} WHERE "bloque"."presentaciones_sin_precio" = 'ocultar'`)
    const cambiados = TEXTOS_DE_PARTIDA_DEL_CATALOGO.map(({ columna, texto }) => textoCambiado(columna, texto, 'bloque'))
    textosCambiados.push(sql`SELECT ${sitio} AS "sitio" FROM ${desde} WHERE ${sql.join(cambiados, sql` OR `)}`)
  }
  if (await sumarSitios(db, otrosGrupos, afectados)) queHay.push('grupos de filtros distintos de género y familia')
  if (await sumarSitios(db, ocultas, afectados)) queHay.push('presentaciones sin precio ocultas')
  if (await sumarSitios(db, textosCambiados, afectados)) queHay.push('textos de la ficha cambiados')

  const fotos = [
    { tabla: 'sitios', prefijo: 'textos_de_fotos_', sitio: sql`"id"` },
    { tabla: '_sitios_v', prefijo: 'version_textos_de_fotos_', sitio: sql`"parent_id"` },
  ].map(({ tabla, prefijo, sitio }) => {
    const cambiados = TEXTOS_DE_PARTIDA_DE_LAS_FOTOS.map(({ columna, texto }) => textoCambiado(prefijo + columna, texto))
    return sql`SELECT ${sitio} AS "sitio" FROM ${sql.identifier(tabla)} WHERE ${sql.join(cambiados, sql` OR `)}`
  })
  if (await sumarSitios(db, fotos, afectados)) queHay.push('textos de las fotos ilustrativas cambiados')

  const total = afectados.size
  if (total === 0) return
  const quienes = total === 1 ? '1 sitio tiene' : `${total} sitios tienen`
  throw new Error(
    `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (${queHay.join(', ')}). Cambialos a mano antes de revertir: la migración no borra nada.`,
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sitios_blocks_catalogo_grupos_de_filtros" AS ENUM('genero', 'familia', 'casa', 'momento', 'estacion');
  CREATE TYPE "public"."enum_sitios_blocks_catalogo_presentaciones_sin_precio" AS ENUM('aConsultar', 'ocultar');
  CREATE TYPE "public"."enum__sitios_v_blocks_catalogo_grupos_de_filtros" AS ENUM('genero', 'familia', 'casa', 'momento', 'estacion');
  CREATE TYPE "public"."enum__sitios_v_blocks_catalogo_presentaciones_sin_precio" AS ENUM('aConsultar', 'ocultar');
  CREATE TABLE "sitios_blocks_catalogo_grupos_de_filtros" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_sitios_blocks_catalogo_grupos_de_filtros",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_sitios_v_blocks_catalogo_grupos_de_filtros" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__sitios_v_blocks_catalogo_grupos_de_filtros",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "presentaciones_sin_precio" "enum_sitios_blocks_catalogo_presentaciones_sin_precio" DEFAULT 'aConsultar';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_para_cuando" varchar DEFAULT 'Para cuándo';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_botella" varchar DEFAULT 'Botella {numero}';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_prueba" varchar DEFAULT 'El decant junto a la botella de la que sale.';
  ALTER TABLE "sitios" ADD COLUMN "textos_de_fotos_ilustrativa" varchar DEFAULT 'Imagen ilustrativa';
  ALTER TABLE "sitios" ADD COLUMN "textos_de_fotos_ilustrativa_detalle" varchar DEFAULT 'Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp.';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "presentaciones_sin_precio" "enum__sitios_v_blocks_catalogo_presentaciones_sin_precio" DEFAULT 'aConsultar';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_para_cuando" varchar DEFAULT 'Para cuándo';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_botella" varchar DEFAULT 'Botella {numero}';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_prueba" varchar DEFAULT 'El decant junto a la botella de la que sale.';
  ALTER TABLE "_sitios_v" ADD COLUMN "version_textos_de_fotos_ilustrativa" varchar DEFAULT 'Imagen ilustrativa';
  ALTER TABLE "_sitios_v" ADD COLUMN "version_textos_de_fotos_ilustrativa_detalle" varchar DEFAULT 'Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp.';
  ALTER TABLE "sitios_blocks_catalogo_grupos_de_filtros" ADD CONSTRAINT "sitios_blocks_catalogo_grupos_de_filtros_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."sitios_blocks_catalogo"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_catalogo_grupos_de_filtros" ADD CONSTRAINT "_sitios_v_blocks_catalogo_grupos_de_filtros_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_sitios_v_blocks_catalogo"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sitios_blocks_catalogo_grupos_de_filtros_order_idx" ON "sitios_blocks_catalogo_grupos_de_filtros" USING btree ("order");
  CREATE INDEX "sitios_blocks_catalogo_grupos_de_filtros_parent_idx" ON "sitios_blocks_catalogo_grupos_de_filtros" USING btree ("parent_id");
  CREATE INDEX "_sitios_v_blocks_catalogo_grupos_de_filtros_order_idx" ON "_sitios_v_blocks_catalogo_grupos_de_filtros" USING btree ("order");
  CREATE INDEX "_sitios_v_blocks_catalogo_grupos_de_filtros_parent_idx" ON "_sitios_v_blocks_catalogo_grupos_de_filtros" USING btree ("parent_id");`)
  // Cada catálogo que ya estaba guardado, publicado o en una versión, sigue mostrando los filtros de siempre: género y familia, en ese
  // orden. Los grupos no tienen valor por defecto en la base (son filas de una lista), así que se escriben acá.
  for (const { bloque, grupos, enumerado } of TABLAS_DEL_BLOQUE) {
    await db.execute(sql`
      INSERT INTO ${sql.identifier(grupos)} ("order", "parent_id", "value")
      SELECT "grupo"."orden", "bloque"."id", "grupo"."valor"::${sql.raw(enumerado)}
      FROM ${sql.identifier(bloque)} AS "bloque"
      CROSS JOIN (VALUES ${sql.join(GRUPOS_DE_SIEMPRE.map((grupo, indice) => sql`(${indice + 1}::integer, ${grupo}::text)`), sql`, `)}) AS "grupo"("orden", "valor")`)
  }
}

/**
 * Suelta las tablas, las columnas y los tipos de esta migración, y con ellos lo que tengan: nada comprueba acá que no haya datos.
 * La usa `down()`, después de sus comprobaciones, y los tests que necesitan la base como estaba antes de esta migración con un
 * catálogo guardado (con uno, la tanda no deja bajar y `down()` se niega).
 */
export async function soltarElCatalogoExtendido(db: Db): Promise<void> {
  await db.execute(sql`
   DROP TABLE "sitios_blocks_catalogo_grupos_de_filtros" CASCADE;
  DROP TABLE "_sitios_v_blocks_catalogo_grupos_de_filtros" CASCADE;
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "presentaciones_sin_precio";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_para_cuando";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_botella";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_prueba";
  ALTER TABLE "sitios" DROP COLUMN "textos_de_fotos_ilustrativa";
  ALTER TABLE "sitios" DROP COLUMN "textos_de_fotos_ilustrativa_detalle";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "presentaciones_sin_precio";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_para_cuando";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_botella";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_prueba";
  ALTER TABLE "_sitios_v" DROP COLUMN "version_textos_de_fotos_ilustrativa";
  ALTER TABLE "_sitios_v" DROP COLUMN "version_textos_de_fotos_ilustrativa_detalle";
  DROP TYPE "public"."enum_sitios_blocks_catalogo_grupos_de_filtros";
  DROP TYPE "public"."enum_sitios_blocks_catalogo_presentaciones_sin_precio";
  DROP TYPE "public"."enum__sitios_v_blocks_catalogo_grupos_de_filtros";
  DROP TYPE "public"."enum__sitios_v_blocks_catalogo_presentaciones_sin_precio";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await soltarElCatalogoExtendido(db)
}
