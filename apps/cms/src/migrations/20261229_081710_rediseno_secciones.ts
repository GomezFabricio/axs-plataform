import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los textos, las medidas y la foto de las secciones del rediseño (tarea 4 del rediseño de los sitios de muestra y de decants,
 * DP13): en el catálogo, once textos de la vitrina (`textos_ver_la_ficha` y siguientes) y la ayuda (`ayuda_titulo`, `ayuda_texto`
 * y `ayuda_boton`); en la pasarela de productos, la bajada y los cinco textos de la pasarela de giros; en «Qué es un decant», la
 * lista de medidas (una tabla por cada una de las dos del bloque, la publicada y la de las versiones); y en los enlaces, la foto
 * de la variante «Con foto» (`imagen_id`, con su clave foránea a `medios`, `ON DELETE set null`, y su índice). Cada cambio vive en
 * la tabla publicada y en la de sus versiones. No hay texto de leyenda de imagen ilustrativa: decants no la muestra (D8).
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra una base `axs_verif_*` con todas las anteriores
 * aplicadas, y se pasaron acá tal cual; su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import
 * type`, se quitaron los parámetros sin uso y `down()` empieza con la comprobación de la tanda. Sin identificadores de 64
 * caracteres o más.
 *
 * **La fecha** se fijó al juntar el rediseño con cobros y el alta (nota a D12 y D30 del rediseño): se llamaba
 * `20261228_071710_rediseno_secciones`, y va después de `20261229_045858_coleccion_de_altas`, la última de aquellas, en el mismo
 * orden. Las sentencias no cambiaron; el `.json` se rearmó sobre el de la colección de altas con lo que suma esta migración, y es
 * el que el CLI genera con ese esquema.
 *
 * **Lo que ya existe no cambia:** los textos nacen con el texto de partida (el valor por defecto de la columna, que Postgres le pone
 * a las filas que ya estaban), y la ayuda, la bajada, las medidas y la foto de los enlaces nacen vacías. El contrato entrega a todo
 * catálogo los once textos y una ayuda nula, a toda pasarela la bajada nula y sus textos, a «Qué es» una lista de medidas vacía y a
 * todo enlace una foto nula: Rocío, Acosta y Sabrina no los dibujan.
 *
 * `down()` suelta las columnas y las dos tablas, y con ellas lo que tengan: se niega, antes de tocar nada, si alguna medida está
 * cargada, algún enlace tiene foto, algún catálogo tiene ayuda o un texto distinto del de la migración, o alguna pasarela tiene
 * bajada o un texto distinto del de la migración (`comprobarQueNingunaSeccionTengaDatosDelRediseno`), y dice cuántos y de qué
 * tabla. No borra nada: hay que dejarlos como estaban a mano (el patrón de D53 y D55 del molde de perfumerías). Los textos de
 * partida no cuentan, porque Postgres los pone en toda fila; vacío y nulo tampoco. La comprobación corre primera en la tanda de los
 * moldes (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal), así la primera que baja se niega antes de tocar nada y un
 * lote con todo el molde no queda a medio revertir. Es la última registrada, la primera que baja. Toda migración posterior suma sus
 * negativas a esa tanda.
 *
 * Las columnas viven en las tablas que crean `20261218_072933_marca_personal_bloques` (enlaces), `20261219_214627_perfumes_secciones_bloques`
 * (catálogo), `20261220_014227_lujo_bloques` (pasarela) y `20261226_185038_decants_secciones_bloques` (la lista de medidas cuelga de
 * «Qué es»); la clave foránea apunta a `medios`. Por eso esta baja antes y sube después en todo test que baje y suba aquellas.
 */

const NOMBRE = '20261229_081710_rediseno_secciones'

/** Los textos con que nacen los once de la vitrina, tal como los escribe `up()` (la colección los declara con estos valores). */
const TEXTOS_DEL_CATALOGO = [
  { columna: 'textos_ver_la_ficha', texto: 'Ver la ficha' },
  { columna: 'textos_presentacion', texto: 'Presentación' },
  { columna: 'textos_piramide', texto: 'Pirámide olfativa' },
  { columna: 'textos_botella_en_uso', texto: 'Botella en uso' },
  { columna: 'textos_salida_cuando', texto: 'lo primero que olés' },
  { columna: 'textos_corazon_cuando', texto: 'cuando se asienta' },
  { columna: 'textos_fondo_cuando', texto: 'lo que queda en la piel' },
  { columna: 'textos_fuente_de_la_piramide', texto: 'Pirámide según Fragrantica.' },
  { columna: 'textos_botella_ayuda', texto: 'Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió.' },
  { columna: 'textos_mensaje_que_se_abre', texto: 'Se abre WhatsApp con este mensaje:' },
  { columna: 'textos_etiqueta_leyenda', texto: 'Así va el número en la etiqueta de tu decant.' },
] as const

/** Los textos con que nacen los cinco de la pasarela de giros. */
const TEXTOS_DE_LA_PASARELA = [
  { columna: 'textos_pausar', texto: 'Pausar el giro' },
  { columna: 'textos_seguir', texto: 'Seguir el giro' },
  { columna: 'textos_ver_el_giro', texto: 'Ver el giro' },
  { columna: 'textos_ver_la_ficha', texto: 'Ver la ficha' },
  { columna: 'textos_indice', texto: 'Perfumes de esta sección' },
] as const

type Db = MigrateDownArgs['db']

/** Las dos tablas de cada bloque: la publicada y la de las versiones (la de la pasarela lleva su `dbName`). */
const TABLAS_DEL_CATALOGO = ['sitios_blocks_catalogo', '_sitios_v_blocks_catalogo'] as const
const TABLAS_DE_LA_PASARELA = ['sitios_pasarela', '_sitios_pasarela_v'] as const
const TABLAS_DE_LOS_ENLACES = ['sitios_blocks_enlaces', '_sitios_v_blocks_enlaces'] as const
const TABLAS_DE_LAS_MEDIDAS = ['sitios_blocks_decants_que_es_medidas', '_sitios_v_blocks_decants_que_es_medidas'] as const

/** Cuántas filas devuelve la consulta, que cuenta con `count(*)`. */
async function contar(db: Db, consulta: ReturnType<typeof sql>): Promise<number> {
  const { rows } = await db.execute(consulta)
  return Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
}

/** Una condición de SQL: la columna tiene un texto que no es el de partida (vacío y nulo no cuentan). */
function distintoDelDePartida(textos: ReadonlyArray<{ columna: string; texto: string }>): ReturnType<typeof sql> {
  return sql.join(
    textos.map(({ columna, texto }) => sql`(COALESCE(${sql.identifier(columna)}, '') <> '' AND ${sql.identifier(columna)} <> ${texto})`),
    sql` OR `,
  )
}

/**
 * Lanza, sin cambiar nada, si alguna sección tiene lo que sueltan las tablas y las columnas: una medida, la foto de un enlace, la
 * ayuda o un texto del catálogo distinto del de la migración, o la bajada o un texto de la pasarela distinto del de la migración.
 * Una tabla o columna que ya no está (la migración de sus bloques bajó antes) no tiene nada que mirar. El mensaje dice cuántos, de
 * qué tabla.
 */
export async function comprobarQueNingunaSeccionTengaDatosDelRediseno(db: Db): Promise<void> {
  const conDatos: string[] = []
  let total = 0
  const sumar = (cuantos: number, que: readonly [string, string], tabla: string): void => {
    if (cuantos === 0) return
    total += cuantos
    conDatos.push(`${cuantos} ${cuantos === 1 ? que[0] : que[1]} de la tabla «${tabla}»`)
  }
  for (const tabla of TABLAS_DE_LAS_MEDIDAS) {
    if (!(await existeLaTabla(db, tabla))) continue
    sumar(await contar(db, sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`), ['medida', 'medidas'], tabla)
  }
  for (const tabla of TABLAS_DE_LOS_ENLACES) {
    if (!(await existeLaColumna(db, tabla, 'imagen_id'))) continue
    sumar(await contar(db, sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE "imagen_id" IS NOT NULL`), ['enlace con foto', 'enlaces con foto'], tabla)
  }
  for (const tabla of TABLAS_DEL_CATALOGO) {
    if (!(await existeLaColumna(db, tabla, 'ayuda_titulo'))) continue
    const ayuda = sql`COALESCE("ayuda_titulo", '') <> '' OR COALESCE("ayuda_texto", '') <> '' OR COALESCE("ayuda_boton", '') <> ''`
    const consulta = sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE ${ayuda} OR ${distintoDelDePartida(TEXTOS_DEL_CATALOGO)}`
    sumar(await contar(db, consulta), ['catálogo con ayuda o con un texto de la vitrina cambiado', 'catálogos con ayuda o con un texto de la vitrina cambiado'], tabla)
  }
  for (const tabla of TABLAS_DE_LA_PASARELA) {
    if (!(await existeLaColumna(db, tabla, 'bajada'))) continue
    const consulta = sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE COALESCE("bajada", '') <> '' OR ${distintoDelDePartida(TEXTOS_DE_LA_PASARELA)}`
    sumar(await contar(db, consulta), ['pasarela con bajada o con un texto de los giros cambiado', 'pasarelas con bajada o con un texto de los giros cambiado'], tabla)
  }
  if (total === 0) return
  throw new Error(
    `No se puede revertir «${NOMBRE}»: ${conDatos.join(' y ')} ${total === 1 ? 'tiene' : 'tienen'} datos que se perderían (las medidas de «Qué es un decant», la foto de los enlaces, la ayuda o un texto de la vitrina del catálogo, la bajada o un texto de la pasarela de giros). Cambialos a mano antes de revertir: la migración no borra nada.`,
  )
}

/** Suelta las tablas y las columnas, sin comprobar nada: lo que hace `down()` después de sus negativas y lo que usan los tests de «lo que ya existe no cambia». */
export async function soltarLosDatosDelRediseno(db: Db): Promise<void> {
  await db.execute(sql`

   ALTER TABLE "sitios_blocks_decants_que_es_medidas" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_decants_que_es_medidas" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "sitios_blocks_decants_que_es_medidas" CASCADE;
  DROP TABLE "_sitios_v_blocks_decants_que_es_medidas" CASCADE;
  ALTER TABLE "sitios_blocks_enlaces" DROP CONSTRAINT "sitios_blocks_enlaces_imagen_id_medios_id_fk";
  
  ALTER TABLE "_sitios_v_blocks_enlaces" DROP CONSTRAINT "_sitios_v_blocks_enlaces_imagen_id_medios_id_fk";
  
  DROP INDEX "sitios_blocks_enlaces_imagen_idx";
  DROP INDEX "_sitios_v_blocks_enlaces_imagen_idx";
  ALTER TABLE "sitios_blocks_enlaces" DROP COLUMN "imagen_id";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_ver_la_ficha";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_presentacion";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_piramide";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_botella_en_uso";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_salida_cuando";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_corazon_cuando";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_fondo_cuando";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_fuente_de_la_piramide";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_botella_ayuda";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_mensaje_que_se_abre";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "textos_etiqueta_leyenda";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "ayuda_titulo";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "ayuda_texto";
  ALTER TABLE "sitios_blocks_catalogo" DROP COLUMN "ayuda_boton";
  ALTER TABLE "sitios_pasarela" DROP COLUMN "bajada";
  ALTER TABLE "sitios_pasarela" DROP COLUMN "textos_pausar";
  ALTER TABLE "sitios_pasarela" DROP COLUMN "textos_seguir";
  ALTER TABLE "sitios_pasarela" DROP COLUMN "textos_ver_el_giro";
  ALTER TABLE "sitios_pasarela" DROP COLUMN "textos_ver_la_ficha";
  ALTER TABLE "sitios_pasarela" DROP COLUMN "textos_indice";
  ALTER TABLE "_sitios_v_blocks_enlaces" DROP COLUMN "imagen_id";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_ver_la_ficha";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_presentacion";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_piramide";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_botella_en_uso";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_salida_cuando";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_corazon_cuando";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_fondo_cuando";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_fuente_de_la_piramide";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_botella_ayuda";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_mensaje_que_se_abre";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "textos_etiqueta_leyenda";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "ayuda_titulo";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "ayuda_texto";
  ALTER TABLE "_sitios_v_blocks_catalogo" DROP COLUMN "ayuda_boton";
  ALTER TABLE "_sitios_pasarela_v" DROP COLUMN "bajada";
  ALTER TABLE "_sitios_pasarela_v" DROP COLUMN "textos_pausar";
  ALTER TABLE "_sitios_pasarela_v" DROP COLUMN "textos_seguir";
  ALTER TABLE "_sitios_pasarela_v" DROP COLUMN "textos_ver_el_giro";
  ALTER TABLE "_sitios_pasarela_v" DROP COLUMN "textos_ver_la_ficha";
  ALTER TABLE "_sitios_pasarela_v" DROP COLUMN "textos_indice";`)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`

   CREATE TABLE "sitios_blocks_decants_que_es_medidas" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"cifra" varchar,
  	"rotulo" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_decants_que_es_medidas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"cifra" varchar,
  	"rotulo" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "sitios_blocks_enlaces" ADD COLUMN "imagen_id" integer;
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_ver_la_ficha" varchar DEFAULT 'Ver la ficha';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_presentacion" varchar DEFAULT 'Presentación';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_piramide" varchar DEFAULT 'Pirámide olfativa';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_botella_en_uso" varchar DEFAULT 'Botella en uso';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_salida_cuando" varchar DEFAULT 'lo primero que olés';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_corazon_cuando" varchar DEFAULT 'cuando se asienta';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_fondo_cuando" varchar DEFAULT 'lo que queda en la piel';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_fuente_de_la_piramide" varchar DEFAULT 'Pirámide según Fragrantica.';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_botella_ayuda" varchar DEFAULT 'Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió.';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_mensaje_que_se_abre" varchar DEFAULT 'Se abre WhatsApp con este mensaje:';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "textos_etiqueta_leyenda" varchar DEFAULT 'Así va el número en la etiqueta de tu decant.';
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "ayuda_titulo" varchar;
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "ayuda_texto" varchar;
  ALTER TABLE "sitios_blocks_catalogo" ADD COLUMN "ayuda_boton" varchar;
  ALTER TABLE "sitios_pasarela" ADD COLUMN "bajada" varchar;
  ALTER TABLE "sitios_pasarela" ADD COLUMN "textos_pausar" varchar DEFAULT 'Pausar el giro';
  ALTER TABLE "sitios_pasarela" ADD COLUMN "textos_seguir" varchar DEFAULT 'Seguir el giro';
  ALTER TABLE "sitios_pasarela" ADD COLUMN "textos_ver_el_giro" varchar DEFAULT 'Ver el giro';
  ALTER TABLE "sitios_pasarela" ADD COLUMN "textos_ver_la_ficha" varchar DEFAULT 'Ver la ficha';
  ALTER TABLE "sitios_pasarela" ADD COLUMN "textos_indice" varchar DEFAULT 'Perfumes de esta sección';
  ALTER TABLE "_sitios_v_blocks_enlaces" ADD COLUMN "imagen_id" integer;
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_ver_la_ficha" varchar DEFAULT 'Ver la ficha';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_presentacion" varchar DEFAULT 'Presentación';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_piramide" varchar DEFAULT 'Pirámide olfativa';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_botella_en_uso" varchar DEFAULT 'Botella en uso';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_salida_cuando" varchar DEFAULT 'lo primero que olés';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_corazon_cuando" varchar DEFAULT 'cuando se asienta';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_fondo_cuando" varchar DEFAULT 'lo que queda en la piel';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_fuente_de_la_piramide" varchar DEFAULT 'Pirámide según Fragrantica.';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_botella_ayuda" varchar DEFAULT 'Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió.';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_mensaje_que_se_abre" varchar DEFAULT 'Se abre WhatsApp con este mensaje:';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "textos_etiqueta_leyenda" varchar DEFAULT 'Así va el número en la etiqueta de tu decant.';
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "ayuda_titulo" varchar;
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "ayuda_texto" varchar;
  ALTER TABLE "_sitios_v_blocks_catalogo" ADD COLUMN "ayuda_boton" varchar;
  ALTER TABLE "_sitios_pasarela_v" ADD COLUMN "bajada" varchar;
  ALTER TABLE "_sitios_pasarela_v" ADD COLUMN "textos_pausar" varchar DEFAULT 'Pausar el giro';
  ALTER TABLE "_sitios_pasarela_v" ADD COLUMN "textos_seguir" varchar DEFAULT 'Seguir el giro';
  ALTER TABLE "_sitios_pasarela_v" ADD COLUMN "textos_ver_el_giro" varchar DEFAULT 'Ver el giro';
  ALTER TABLE "_sitios_pasarela_v" ADD COLUMN "textos_ver_la_ficha" varchar DEFAULT 'Ver la ficha';
  ALTER TABLE "_sitios_pasarela_v" ADD COLUMN "textos_indice" varchar DEFAULT 'Perfumes de esta sección';
  ALTER TABLE "sitios_blocks_decants_que_es_medidas" ADD CONSTRAINT "sitios_blocks_decants_que_es_medidas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_decants_que_es"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_decants_que_es_medidas" ADD CONSTRAINT "_sitios_v_blocks_decants_que_es_medidas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_decants_que_es"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sitios_blocks_decants_que_es_medidas_order_idx" ON "sitios_blocks_decants_que_es_medidas" USING btree ("_order");
  CREATE INDEX "sitios_blocks_decants_que_es_medidas_parent_id_idx" ON "sitios_blocks_decants_que_es_medidas" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_decants_que_es_medidas_order_idx" ON "_sitios_v_blocks_decants_que_es_medidas" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_decants_que_es_medidas_parent_id_idx" ON "_sitios_v_blocks_decants_que_es_medidas" USING btree ("_parent_id");
  ALTER TABLE "sitios_blocks_enlaces" ADD CONSTRAINT "sitios_blocks_enlaces_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_enlaces" ADD CONSTRAINT "_sitios_v_blocks_enlaces_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "sitios_blocks_enlaces_imagen_idx" ON "sitios_blocks_enlaces" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_enlaces_imagen_idx" ON "_sitios_v_blocks_enlaces" USING btree ("imagen_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await soltarLosDatosDelRediseno(db)
}
