import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna } from '../lib/tandaDeMigraciones'

/**
 * La portada con giro (tarea 3 del rediseño de los sitios de muestra y de decants, DP8): en cada bloque de portada, de la tabla
 * publicada y de la de las versiones, el énfasis del título (`enfasis`), el producto del giro (`producto_id`, con su clave
 * foránea a `productos`, `ON DELETE set null`, y su índice), la clave de su material (`material`) y los textos de sus tres
 * controles (`textos_pausar`, `textos_seguir` y `textos_ver_el_giro`). No hay texto de leyenda de imagen ilustrativa: decants
 * no la muestra (D8).
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import
 * type`, se quitaron los parámetros sin uso y `down()` empieza con la comprobación de la tanda. Sin identificadores de 64
 * caracteres o más.
 *
 * **La fecha** se fijó al juntar el rediseño con cobros y el alta (nota a D12 y D30 del rediseño): se llamaba
 * `20261228_063647_rediseno_portada`, y va después de `20261229_045858_coleccion_de_altas`, la última de aquellas, en el mismo
 * orden. Las sentencias no cambiaron; el `.json` se rearmó sobre el de la colección de altas con lo que suma esta migración, y es
 * el que el CLI genera con ese esquema.
 *
 * **Lo que ya existe no cambia:** el énfasis, el producto y el material nacen vacíos, y los tres textos nacen con el texto de
 * partida (el valor por defecto de la columna, que Postgres le pone a las filas que ya estaban). El contrato entrega a cada
 * portada el énfasis nulo, el giro nulo y esos textos, y las de Rocío y de Acosta no los dibujan.
 *
 * `down()` suelta las columnas y con ellas lo que tengan: se niega, antes de tocar nada, si alguna portada, publicada o de una
 * versión, tiene énfasis, producto o material, o un texto del giro distinto del de la migración
 * (`comprobarQueNingunaPortadaTengaDatosDelGiro`), y dice cuántas. No borra nada: hay que dejarlas como estaban a mano (el patrón
 * de D53 y D55 del molde de perfumerías). Vacío y nulo no cuentan. La comprobación corre primera en la tanda de los moldes
 * (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal), así la primera que baja se niega antes de tocar nada y un
 * lote con todo el molde no queda a medio revertir. Es la última registrada, la primera que baja. Toda migración posterior suma
 * sus negativas a esa tanda.
 *
 * Las columnas viven en las tablas que crea `20261218_072933_marca_personal_bloques` y la clave foránea apunta a la que crea
 * `20261219_202152_productos`: la de productos, al bajar, suelta su tabla con `CASCADE` y se lleva la clave foránea; la de
 * bloques, al bajar, suelta las dos tablas de portada. Por eso esta baja antes y sube después en todo test que baje y suba
 * aquellas.
 */

const NOMBRE = '20261229_073647_rediseno_portada'

/** Los textos con que nacen los controles del giro, tal como los escribe `up()` (la colección los declara con estos valores). */
const TEXTOS_DE_PARTIDA = [
  { columna: 'textos_pausar', texto: 'Pausar el giro' },
  { columna: 'textos_seguir', texto: 'Seguir el giro' },
  { columna: 'textos_ver_el_giro', texto: 'Ver el giro' },
] as const

/** Las dos tablas del bloque de portada: la publicada y la de las versiones. */
const TABLAS_DE_LA_PORTADA = ['sitios_blocks_portada', '_sitios_v_blocks_portada'] as const

/**
 * Lanza, sin cambiar nada, si alguna portada tiene lo que sueltan las columnas: un énfasis, un producto, un material o un texto del
 * giro distinto del de la migración. Vacío y nulo no cuentan. Una tabla que ya no está (la migración de los bloques bajó antes) no
 * tiene nada que mirar. El mensaje dice cuántas portadas, de qué tabla.
 */
export async function comprobarQueNingunaPortadaTengaDatosDelGiro(db: MigrateDownArgs['db']): Promise<void> {
  const conDatos: string[] = []
  let total = 0
  for (const tabla of TABLAS_DE_LA_PORTADA) {
    if (!(await existeLaColumna(db, tabla, 'enfasis'))) continue
    const textos = sql.join(
      TEXTOS_DE_PARTIDA.map(
        ({ columna, texto }) => sql`(COALESCE(${sql.identifier(columna)}, '') <> '' AND ${sql.identifier(columna)} <> ${texto})`,
      ),
      sql` OR `,
    )
    const { rows } = await db.execute(sql`
      SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}
      WHERE COALESCE("enfasis", '') <> '' OR COALESCE("material", '') <> '' OR "producto_id" IS NOT NULL OR ${textos}`)
    const enLaTabla = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (enLaTabla === 0) continue
    total += enLaTabla
    conDatos.push(`${enLaTabla} ${enLaTabla === 1 ? 'portada' : 'portadas'} de la tabla «${tabla}»`)
  }
  if (total === 0) return
  throw new Error(
    `No se puede revertir «${NOMBRE}»: ${conDatos.join(' y ')} ${total === 1 ? 'tiene' : 'tienen'} datos que se perderían (el énfasis, el producto, el material o un texto del giro). Cambialos a mano antes de revertir: la migración no borra nada.`,
  )
}

/** Suelta las columnas, sin comprobar nada: lo que hace `down()` después de sus negativas y lo que usan los tests de «lo que ya existe no cambia». */
export async function soltarLosDatosDelGiro(db: MigrateDownArgs['db']): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_portada" DROP CONSTRAINT "sitios_blocks_portada_producto_id_productos_id_fk";
  
  ALTER TABLE "_sitios_v_blocks_portada" DROP CONSTRAINT "_sitios_v_blocks_portada_producto_id_productos_id_fk";
  
  DROP INDEX "sitios_blocks_portada_producto_idx";
  DROP INDEX "_sitios_v_blocks_portada_producto_idx";
  ALTER TABLE "sitios_blocks_portada" DROP COLUMN "enfasis";
  ALTER TABLE "sitios_blocks_portada" DROP COLUMN "producto_id";
  ALTER TABLE "sitios_blocks_portada" DROP COLUMN "material";
  ALTER TABLE "sitios_blocks_portada" DROP COLUMN "textos_pausar";
  ALTER TABLE "sitios_blocks_portada" DROP COLUMN "textos_seguir";
  ALTER TABLE "sitios_blocks_portada" DROP COLUMN "textos_ver_el_giro";
  ALTER TABLE "_sitios_v_blocks_portada" DROP COLUMN "enfasis";
  ALTER TABLE "_sitios_v_blocks_portada" DROP COLUMN "producto_id";
  ALTER TABLE "_sitios_v_blocks_portada" DROP COLUMN "material";
  ALTER TABLE "_sitios_v_blocks_portada" DROP COLUMN "textos_pausar";
  ALTER TABLE "_sitios_v_blocks_portada" DROP COLUMN "textos_seguir";
  ALTER TABLE "_sitios_v_blocks_portada" DROP COLUMN "textos_ver_el_giro";`)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_portada" ADD COLUMN "enfasis" varchar;
  ALTER TABLE "sitios_blocks_portada" ADD COLUMN "producto_id" integer;
  ALTER TABLE "sitios_blocks_portada" ADD COLUMN "material" varchar;
  ALTER TABLE "sitios_blocks_portada" ADD COLUMN "textos_pausar" varchar DEFAULT 'Pausar el giro';
  ALTER TABLE "sitios_blocks_portada" ADD COLUMN "textos_seguir" varchar DEFAULT 'Seguir el giro';
  ALTER TABLE "sitios_blocks_portada" ADD COLUMN "textos_ver_el_giro" varchar DEFAULT 'Ver el giro';
  ALTER TABLE "_sitios_v_blocks_portada" ADD COLUMN "enfasis" varchar;
  ALTER TABLE "_sitios_v_blocks_portada" ADD COLUMN "producto_id" integer;
  ALTER TABLE "_sitios_v_blocks_portada" ADD COLUMN "material" varchar;
  ALTER TABLE "_sitios_v_blocks_portada" ADD COLUMN "textos_pausar" varchar DEFAULT 'Pausar el giro';
  ALTER TABLE "_sitios_v_blocks_portada" ADD COLUMN "textos_seguir" varchar DEFAULT 'Seguir el giro';
  ALTER TABLE "_sitios_v_blocks_portada" ADD COLUMN "textos_ver_el_giro" varchar DEFAULT 'Ver el giro';
  ALTER TABLE "sitios_blocks_portada" ADD CONSTRAINT "sitios_blocks_portada_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_portada" ADD CONSTRAINT "_sitios_v_blocks_portada_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "sitios_blocks_portada_producto_idx" ON "sitios_blocks_portada" USING btree ("producto_id");
  CREATE INDEX "_sitios_v_blocks_portada_producto_idx" ON "_sitios_v_blocks_portada" USING btree ("producto_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await soltarLosDatosDelGiro(db)
}
