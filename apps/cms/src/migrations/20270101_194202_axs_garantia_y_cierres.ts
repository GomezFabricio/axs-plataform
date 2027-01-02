import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * Los textos de la maqueta aprobada del sitio de Axs que no tenían campo (D3 del cierre del sitio de Axs), todos opcionales:
 * - en los planes, la garantía de debajo de los planes del inicio (`textos_garantia`, con la marca `{plazo}`), el texto de su enlace y la
 *   nota de cada extra («una sola vez»);
 * - el cierre de la página de los planes y el de la de «A medida» (`cierre_*`: el título, el texto y los textos de los dos botones).
 * Son columnas de texto sin valor por defecto, en la tabla de cada bloque y en la de sus versiones: una vidriera que ya existe queda con
 * todas nulas, que el contrato entrega como nulas, y se dibuja como antes.
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_cierre_t4` con todas las anteriores
 * aplicadas. Cambios a mano: los tipos se importan con `import type`, se quitaron los parámetros sin uso, `down()` empieza con las
 * comprobaciones, y se quitaron las sentencias que el CLI sumó sin ser de este cambio (soltar el valor por defecto de catorce textos del
 * catálogo y el `NOT NULL` de `productos_notas_simples.nota`: lo que el código ya no declara y ninguna migración bajó). El `.json` es el
 * del CLI con esas mismas diferencias vueltas a como estaban, así la próxima `migrate:create` las sigue mostrando. Sin identificadores
 * de 64 caracteres o más.
 *
 * `down()` suelta las columnas y con ellas lo que tengan: se niega, antes de tocar nada, si algún bloque, publicado o en una versión, tiene
 * uno de estos textos escrito (`comprobarQueNingunTextoDeLaMaquetaTengaDatos`), y dice cuántos y de qué tabla. No borra nada: hay que
 * vaciarlos a mano (el patrón de D55 del proyecto 4). Vacío y nulo no cuentan. **Va en la tanda** (D91 del molde de marca personal): su
 * negativa es la primera de `NEGATIVAS` en `lib/tandaDeMigraciones.ts` y su `down()` empieza con `comprobarQueLaTandaPuedeBajar`. Es la
 * última registrada, la primera que baja.
 *
 * Las columnas viven en las tablas que crea `20261229_223201_bloques_de_axs_2` (los planes) y `20261229_214028_bloques_de_axs_1` (a medida):
 * esas, al bajar, las sueltan, y al volver a subir las crean sin ellas. Por eso esta baja antes y sube después en todo test que baje y suba
 * aquellas.
 */

const NOMBRE = '20270101_194202_axs_garantia_y_cierres'

/** Las columnas que suma, por tabla: las de los planes y las de «A medida», cada una en el bloque y en sus versiones. */
const COLUMNAS_DEL_CIERRE = ['cierre_titulo', 'cierre_texto', 'cierre_texto_del_boton', 'cierre_texto_del_secundario']
const COLUMNAS_DE_LOS_PLANES = ['textos_garantia', 'textos_texto_del_enlace_de_la_garantia', 'textos_nota_de_los_extras', ...COLUMNAS_DEL_CIERRE]

export const COLUMNAS_DE_LA_MAQUETA: Readonly<Record<string, readonly string[]>> = {
  sitios_blocks_axs_planes: COLUMNAS_DE_LOS_PLANES,
  _sitios_v_blocks_axs_planes: COLUMNAS_DE_LOS_PLANES,
  sitios_blocks_axs_a_medida: COLUMNAS_DEL_CIERRE,
  _sitios_v_blocks_axs_a_medida: COLUMNAS_DEL_CIERRE,
}

/**
 * Lanza, sin cambiar nada, si algún bloque guardado tiene uno de estos textos escrito: soltar la columna lo perdería. Una columna que ya
 * no está (se fue con su tabla, en un lote que baja entero) no tiene nada que mirar. El mensaje dice cuántos bloques y de qué tabla, con
 * la primera tabla que tiene alguno.
 */
export async function comprobarQueNingunTextoDeLaMaquetaTengaDatos(db: MigrateDownArgs['db']): Promise<void> {
  for (const [tabla, columnas] of Object.entries(COLUMNAS_DE_LA_MAQUETA)) {
    const quedan: string[] = []
    for (const columna of columnas) if (await existeLaColumna(db, tabla, columna)) quedan.push(columna)
    if (quedan.length === 0) continue
    const conTexto = sql.join(
      quedan.map((columna) => sql`btrim(COALESCE(${sql.identifier(columna)}, '')) <> ''`),
      sql` OR `,
    )
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE ${conTexto}`)
    const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (total === 0) continue
    const quienes = total === 1 ? '1 bloque tiene' : `${total} bloques tienen`
    throw new Error(
      `No se puede revertir «${NOMBRE}»: ${quienes} textos que se perderían (la garantía, la nota de los extras o el cierre de la página, en la tabla «${tabla}»). Vacialos a mano antes de revertir: la migración no borra nada.`,
    )
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_axs_planes" ADD COLUMN "textos_garantia" varchar;
  ALTER TABLE "sitios_blocks_axs_planes" ADD COLUMN "textos_texto_del_enlace_de_la_garantia" varchar;
  ALTER TABLE "sitios_blocks_axs_planes" ADD COLUMN "textos_nota_de_los_extras" varchar;
  ALTER TABLE "sitios_blocks_axs_planes" ADD COLUMN "cierre_titulo" varchar;
  ALTER TABLE "sitios_blocks_axs_planes" ADD COLUMN "cierre_texto" varchar;
  ALTER TABLE "sitios_blocks_axs_planes" ADD COLUMN "cierre_texto_del_boton" varchar;
  ALTER TABLE "sitios_blocks_axs_planes" ADD COLUMN "cierre_texto_del_secundario" varchar;
  ALTER TABLE "sitios_blocks_axs_a_medida" ADD COLUMN "cierre_titulo" varchar;
  ALTER TABLE "sitios_blocks_axs_a_medida" ADD COLUMN "cierre_texto" varchar;
  ALTER TABLE "sitios_blocks_axs_a_medida" ADD COLUMN "cierre_texto_del_boton" varchar;
  ALTER TABLE "sitios_blocks_axs_a_medida" ADD COLUMN "cierre_texto_del_secundario" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_planes" ADD COLUMN "textos_garantia" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_planes" ADD COLUMN "textos_texto_del_enlace_de_la_garantia" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_planes" ADD COLUMN "textos_nota_de_los_extras" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_planes" ADD COLUMN "cierre_titulo" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_planes" ADD COLUMN "cierre_texto" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_planes" ADD COLUMN "cierre_texto_del_boton" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_planes" ADD COLUMN "cierre_texto_del_secundario" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" ADD COLUMN "cierre_titulo" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" ADD COLUMN "cierre_texto" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" ADD COLUMN "cierre_texto_del_boton" varchar;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" ADD COLUMN "cierre_texto_del_secundario" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNingunTextoDeLaMaquetaTengaDatos(db)
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_axs_planes" DROP COLUMN "textos_garantia";
  ALTER TABLE "sitios_blocks_axs_planes" DROP COLUMN "textos_texto_del_enlace_de_la_garantia";
  ALTER TABLE "sitios_blocks_axs_planes" DROP COLUMN "textos_nota_de_los_extras";
  ALTER TABLE "sitios_blocks_axs_planes" DROP COLUMN "cierre_titulo";
  ALTER TABLE "sitios_blocks_axs_planes" DROP COLUMN "cierre_texto";
  ALTER TABLE "sitios_blocks_axs_planes" DROP COLUMN "cierre_texto_del_boton";
  ALTER TABLE "sitios_blocks_axs_planes" DROP COLUMN "cierre_texto_del_secundario";
  ALTER TABLE "sitios_blocks_axs_a_medida" DROP COLUMN "cierre_titulo";
  ALTER TABLE "sitios_blocks_axs_a_medida" DROP COLUMN "cierre_texto";
  ALTER TABLE "sitios_blocks_axs_a_medida" DROP COLUMN "cierre_texto_del_boton";
  ALTER TABLE "sitios_blocks_axs_a_medida" DROP COLUMN "cierre_texto_del_secundario";
  ALTER TABLE "_sitios_v_blocks_axs_planes" DROP COLUMN "textos_garantia";
  ALTER TABLE "_sitios_v_blocks_axs_planes" DROP COLUMN "textos_texto_del_enlace_de_la_garantia";
  ALTER TABLE "_sitios_v_blocks_axs_planes" DROP COLUMN "textos_nota_de_los_extras";
  ALTER TABLE "_sitios_v_blocks_axs_planes" DROP COLUMN "cierre_titulo";
  ALTER TABLE "_sitios_v_blocks_axs_planes" DROP COLUMN "cierre_texto";
  ALTER TABLE "_sitios_v_blocks_axs_planes" DROP COLUMN "cierre_texto_del_boton";
  ALTER TABLE "_sitios_v_blocks_axs_planes" DROP COLUMN "cierre_texto_del_secundario";
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" DROP COLUMN "cierre_titulo";
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" DROP COLUMN "cierre_texto";
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" DROP COLUMN "cierre_texto_del_boton";
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" DROP COLUMN "cierre_texto_del_secundario";`)
}
