import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Las tablas de las cinco secciones exclusivas del sitio de Axs que tienen bloque desde la tarea 3 (portada, panel, a medida, lujo y
 * cierre), con sus versiones y sus tipos enumerados propios (la variante de cada una y el destino del enlace secundario de la
 * portada), y los cinco valores nuevos del destino de una acción (`enum_accion_destino`: `axsPortada`, `axsPanel`, `axsAMedida`,
 * `axsLujo` y `axsCierre`, que salen de `TIPOS_DE_SECCION`). Las listas de adentro (las capturas del panel, los puntos y los ejemplos
 * de «A medida») cuelgan de sus secciones. Todo nullable, como las demás columnas de `sitios`: un borrador puede quedar a medias. Es
 * la primera de las dos migraciones de bloques de Axs; la tarea 4 suma las de rubros, planes y legales.
 *
 * Generada con `payload migrate:create` (Payload 3.93.0), contra una base `axs_verif_*` propia con todas las migraciones anteriores
 * aplicadas. Su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import type`, se quitaron los parámetros
 * sin uso y se agregaron las tres comprobaciones de `down()`. Sin identificadores de 64 caracteres o más.
 *
 * **Los valores del destino van en esta misma migración**, a diferencia de `20261226_185037_decants_secciones_valores`, que los
 * separó (D39 del molde de perfumerías): Postgres no deja usar un valor nuevo de un tipo enumerado en la misma transacción que lo
 * agrega, y acá ninguna tabla nueva lo usa. Los bloques de Axs no tienen acciones: sus botones guardan solo el texto y la dirección
 * al alta la arma el sitio (D6), y el destino del enlace secundario de la portada es un tipo propio con sus dos valores.
 *
 * `down()`, antes de tocar nada, corre tres comprobaciones (agregadas a mano, el patrón de D55 del proyecto 4 y D43 del sitio de
 * Axs). Primero las de la tanda (`comprobarQueLaTandaPuedeBajar`, D62 y D64): un lote con todo el molde no queda a medio revertir.
 * Después la propia: se niega si alguna de las cinco secciones está guardada, publicada o en una versión
 * (`comprobarQueNoHaySeccionesDeAxs`), porque soltar sus tablas borraría lo que Axs escribió en su vidriera, entre otras cosas los
 * textos legales revisados por el abogado; y si algún botón de otra sección lleva a una de ellas
 * (`comprobarQueNingunaFilaUsaLosValoresNuevos`), porque Postgres no quita un valor de un tipo enumerado: `down()` (también el del
 * CLI) pasa cada columna a texto, rearma el tipo con los valores de antes y la vuelve al tipo, y eso falla con un valor puesto. No
 * borra filas: hay que quitarlas o cambiarlas a mano. Cuando se escribió era la última registrada, la primera que baja.
 */

const NOMBRE = '20261229_214028_bloques_de_axs_1'

/** Las tablas de las cinco secciones, con sus versiones. Las de las listas de adentro cuelgan de ellas. */
export const TABLAS_DE_LAS_SECCIONES_DE_AXS = [
  'sitios_blocks_axs_portada',
  'sitios_blocks_axs_panel',
  'sitios_blocks_axs_a_medida',
  'sitios_blocks_axs_lujo',
  'sitios_blocks_axs_cierre',
  '_sitios_v_blocks_axs_portada',
  '_sitios_v_blocks_axs_panel',
  '_sitios_v_blocks_axs_a_medida',
  '_sitios_v_blocks_axs_lujo',
  '_sitios_v_blocks_axs_cierre',
]

/** Lanza, sin cambiar nada, si alguna de esas tablas tiene filas. El mensaje dice la tabla y cuántas. */
export async function comprobarQueNoHaySeccionesDeAxs(db: MigrateDownArgs['db']): Promise<void> {
  for (const tabla of TABLAS_DE_LAS_SECCIONES_DE_AXS) {
    if (!(await existeLaTabla(db, tabla))) continue
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`)
    const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (total > 0) {
      const cuantas = total === 1 ? 'tiene 1 sección guardada. Quitala' : `tiene ${total} secciones guardadas. Quitalas`
      throw new Error(
        `No se pueden revertir las secciones de Axs: la tabla «${tabla}» ${cuantas} a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.`,
      )
    }
  }
}

/** Los valores que agregó esta migración al destino de una acción. */
const DESTINOS_NUEVOS = ['axsPortada', 'axsPanel', 'axsAMedida', 'axsLujo', 'axsCierre']

/**
 * Las columnas de las tablas que ya existían que usan el destino de una acción. `down()` las vuelve al tipo de antes (son las que
 * rearma el `down()` que generó el CLI). Un test las compara con las columnas de la base que usan el tipo
 * (`migracion-bloques-de-axs-1.test.ts`).
 */
const COLUMNAS_DEL_DESTINO = [
  ['sitios_blocks_portada', 'boton_principal_accion_destino'],
  ['sitios_blocks_portada', 'boton_secundario_accion_destino'],
  ['sitios_blocks_enlaces_enlaces', 'accion_destino'],
  ['sitios_blocks_propuestas_propuestas', 'boton_accion_destino'],
  ['sitios_blocks_catalogo', 'accion_destino'],
  ['sitios_blocks_destacados', 'accion_destino'],
  ['sitios_blocks_promociones', 'accion_destino'],
  ['sitios_blocks_local', 'boton_accion_destino'],
  ['sitios_blocks_sabrina_hero', 'boton_principal_accion_destino'],
  ['sitios_blocks_sabrina_hero', 'boton_secundario_accion_destino'],
  ['sitios_blocks_sabrina_pack', 'boton_accion_destino'],
  ['sitios_blocks_decants_que_es', 'boton_accion_destino'],
  ['sitios_blocks_decants_como_pedir', 'boton_accion_destino'],
  ['sitios_blocks_decants_combos', 'accion_destino'],
  ['sitios_pasarela', 'accion_destino'],
  ['sitios_blocks_producto_estrella', 'boton_accion_destino'],
  ['sitios', 'cabecera_boton_accion_destino'],
  ['sitios', 'bandera_accion_destino'],
  ['_sitios_v_blocks_portada', 'boton_principal_accion_destino'],
  ['_sitios_v_blocks_portada', 'boton_secundario_accion_destino'],
  ['_sitios_v_blocks_enlaces_enlaces', 'accion_destino'],
  ['_sitios_v_blocks_propuestas_propuestas', 'boton_accion_destino'],
  ['_sitios_v_blocks_catalogo', 'accion_destino'],
  ['_sitios_v_blocks_destacados', 'accion_destino'],
  ['_sitios_v_blocks_promociones', 'accion_destino'],
  ['_sitios_v_blocks_local', 'boton_accion_destino'],
  ['_sitios_v_blocks_sabrina_hero', 'boton_principal_accion_destino'],
  ['_sitios_v_blocks_sabrina_hero', 'boton_secundario_accion_destino'],
  ['_sitios_v_blocks_sabrina_pack', 'boton_accion_destino'],
  ['_sitios_v_blocks_decants_que_es', 'boton_accion_destino'],
  ['_sitios_v_blocks_decants_como_pedir', 'boton_accion_destino'],
  ['_sitios_v_blocks_decants_combos', 'accion_destino'],
  ['_sitios_pasarela_v', 'accion_destino'],
  ['_sitios_v_blocks_producto_estrella', 'boton_accion_destino'],
  ['_sitios_v', 'version_cabecera_boton_accion_destino'],
  ['_sitios_v', 'version_bandera_accion_destino']
] as const

/**
 * Las columnas con los valores que agregó esta migración: las del destino de una acción, que son las únicas que usan el tipo.
 * Las tablas nuevas no tienen ninguna.
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = COLUMNAS_DEL_DESTINO.map(
  ([tabla, columna]) => ({ tabla, columna, valores: DESTINOS_NUEVOS }),
)

/**
 * Lanza, sin cambiar nada, si alguna fila de esas columnas usa un valor que agregó esta migración: con él puesto, volver el tipo al
 * de antes falla. El mensaje dice la tabla, la columna y el valor. La tabla de una migración que ya bajó no tiene filas que mirar
 * (D91 del molde de marca personal).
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
    if (typeof valor === 'string') {
      throw new Error(
        `No se puede revertir «${NOMBRE}»: la tabla «${tabla}» usa el valor «${valor}» en «${columna}». Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sitios_blocks_axs_portada_variante" AS ENUM('muestrario');
  CREATE TYPE "public"."enum_sitios_blocks_axs_portada_enlace_secundario_destino" AS ENUM('planes', 'aMedida');
  CREATE TYPE "public"."enum_sitios_blocks_axs_panel_variante" AS ENUM('celulares');
  CREATE TYPE "public"."enum_sitios_blocks_axs_a_medida_variante" AS ENUM('encargo');
  CREATE TYPE "public"."enum_sitios_blocks_axs_lujo_variante" AS ENUM('grabacion');
  CREATE TYPE "public"."enum_sitios_blocks_axs_cierre_variante" AS ENUM('llamado');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_portada_variante" AS ENUM('muestrario');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_portada_enlace_secundario_destino" AS ENUM('planes', 'aMedida');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_panel_variante" AS ENUM('celulares');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_a_medida_variante" AS ENUM('encargo');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_lujo_variante" AS ENUM('grabacion');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_cierre_variante" AS ENUM('llamado');
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'axsPortada' BEFORE 'pasarelaDeProductos';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'axsPanel' BEFORE 'pasarelaDeProductos';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'axsAMedida' BEFORE 'pasarelaDeProductos';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'axsLujo' BEFORE 'pasarelaDeProductos';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'axsCierre' BEFORE 'pasarelaDeProductos';
  CREATE TABLE "sitios_blocks_axs_portada" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_axs_portada_variante" DEFAULT 'muestrario',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"imagen_id" integer,
  	"imagen_celular_id" integer,
  	"leyenda" varchar,
  	"leyenda_celular" varchar,
  	"texto_del_boton" varchar,
  	"texto_del_boton_sin_alta" varchar,
  	"enlace_secundario_texto" varchar,
  	"enlace_secundario_destino" "enum_sitios_blocks_axs_portada_enlace_secundario_destino",
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_panel_capturas" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"imagen_id" integer,
  	"titulo" varchar,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_panel" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_axs_panel_variante" DEFAULT 'celulares',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_a_medida_puntos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_a_medida_ejemplos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nombre" varchar,
  	"imagen_id" integer,
  	"inventado" boolean DEFAULT true,
  	"aclaracion" varchar,
  	"enlace_texto" varchar,
  	"enlace_url" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_a_medida" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_axs_a_medida_variante" DEFAULT 'encargo',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"etiqueta_del_menu" varchar,
  	"imagen_id" integer,
  	"plazo" varchar,
  	"texto_del_boton" varchar,
  	"texto_del_enlace" varchar,
  	"seo_titulo" varchar,
  	"seo_descripcion" varchar,
  	"seo_imagen_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_lujo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_axs_lujo_variante" DEFAULT 'grabacion',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"video_id" integer,
  	"poster_id" integer,
  	"texto_del_precio" varchar,
  	"enlace_a_la_demo_texto" varchar,
  	"enlace_a_la_demo_url" varchar,
  	"nota" varchar,
  	"texto_del_boton" varchar,
  	"detalle_del_video" varchar,
  	"captura_imagen_id" integer,
  	"captura_leyenda" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_cierre" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_axs_cierre_variante" DEFAULT 'llamado',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"texto_del_boton" varchar,
  	"texto_del_secundario" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_portada" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_axs_portada_variante" DEFAULT 'muestrario',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"imagen_id" integer,
  	"imagen_celular_id" integer,
  	"leyenda" varchar,
  	"leyenda_celular" varchar,
  	"texto_del_boton" varchar,
  	"texto_del_boton_sin_alta" varchar,
  	"enlace_secundario_texto" varchar,
  	"enlace_secundario_destino" "enum__sitios_v_blocks_axs_portada_enlace_secundario_destino",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_panel_capturas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"imagen_id" integer,
  	"titulo" varchar,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_panel" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_axs_panel_variante" DEFAULT 'celulares',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_a_medida_puntos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_a_medida_ejemplos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar,
  	"imagen_id" integer,
  	"inventado" boolean DEFAULT true,
  	"aclaracion" varchar,
  	"enlace_texto" varchar,
  	"enlace_url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_a_medida" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_axs_a_medida_variante" DEFAULT 'encargo',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"etiqueta_del_menu" varchar,
  	"imagen_id" integer,
  	"plazo" varchar,
  	"texto_del_boton" varchar,
  	"texto_del_enlace" varchar,
  	"seo_titulo" varchar,
  	"seo_descripcion" varchar,
  	"seo_imagen_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_lujo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_axs_lujo_variante" DEFAULT 'grabacion',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"video_id" integer,
  	"poster_id" integer,
  	"texto_del_precio" varchar,
  	"enlace_a_la_demo_texto" varchar,
  	"enlace_a_la_demo_url" varchar,
  	"nota" varchar,
  	"texto_del_boton" varchar,
  	"detalle_del_video" varchar,
  	"captura_imagen_id" integer,
  	"captura_leyenda" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_cierre" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_axs_cierre_variante" DEFAULT 'llamado',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"texto_del_boton" varchar,
  	"texto_del_secundario" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "sitios_blocks_axs_portada" ADD CONSTRAINT "sitios_blocks_axs_portada_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_portada" ADD CONSTRAINT "sitios_blocks_axs_portada_imagen_celular_id_medios_id_fk" FOREIGN KEY ("imagen_celular_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_portada" ADD CONSTRAINT "sitios_blocks_axs_portada_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_panel_capturas" ADD CONSTRAINT "sitios_blocks_axs_panel_capturas_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_panel_capturas" ADD CONSTRAINT "sitios_blocks_axs_panel_capturas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_panel"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_panel" ADD CONSTRAINT "sitios_blocks_axs_panel_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_a_medida_puntos" ADD CONSTRAINT "sitios_blocks_axs_a_medida_puntos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_a_medida"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_a_medida_ejemplos" ADD CONSTRAINT "sitios_blocks_axs_a_medida_ejemplos_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_a_medida_ejemplos" ADD CONSTRAINT "sitios_blocks_axs_a_medida_ejemplos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_a_medida"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_a_medida" ADD CONSTRAINT "sitios_blocks_axs_a_medida_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_a_medida" ADD CONSTRAINT "sitios_blocks_axs_a_medida_seo_imagen_id_medios_id_fk" FOREIGN KEY ("seo_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_a_medida" ADD CONSTRAINT "sitios_blocks_axs_a_medida_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_lujo" ADD CONSTRAINT "sitios_blocks_axs_lujo_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_lujo" ADD CONSTRAINT "sitios_blocks_axs_lujo_poster_id_medios_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_lujo" ADD CONSTRAINT "sitios_blocks_axs_lujo_captura_imagen_id_medios_id_fk" FOREIGN KEY ("captura_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_lujo" ADD CONSTRAINT "sitios_blocks_axs_lujo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_cierre" ADD CONSTRAINT "sitios_blocks_axs_cierre_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_portada" ADD CONSTRAINT "_sitios_v_blocks_axs_portada_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_portada" ADD CONSTRAINT "_sitios_v_blocks_axs_portada_imagen_celular_id_medios_id_fk" FOREIGN KEY ("imagen_celular_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_portada" ADD CONSTRAINT "_sitios_v_blocks_axs_portada_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_panel_capturas" ADD CONSTRAINT "_sitios_v_blocks_axs_panel_capturas_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_panel_capturas" ADD CONSTRAINT "_sitios_v_blocks_axs_panel_capturas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_panel"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_panel" ADD CONSTRAINT "_sitios_v_blocks_axs_panel_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida_puntos" ADD CONSTRAINT "_sitios_v_blocks_axs_a_medida_puntos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_a_medida"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida_ejemplos" ADD CONSTRAINT "_sitios_v_blocks_axs_a_medida_ejemplos_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida_ejemplos" ADD CONSTRAINT "_sitios_v_blocks_axs_a_medida_ejemplos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_a_medida"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" ADD CONSTRAINT "_sitios_v_blocks_axs_a_medida_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" ADD CONSTRAINT "_sitios_v_blocks_axs_a_medida_seo_imagen_id_medios_id_fk" FOREIGN KEY ("seo_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_a_medida" ADD CONSTRAINT "_sitios_v_blocks_axs_a_medida_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_lujo" ADD CONSTRAINT "_sitios_v_blocks_axs_lujo_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_lujo" ADD CONSTRAINT "_sitios_v_blocks_axs_lujo_poster_id_medios_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_lujo" ADD CONSTRAINT "_sitios_v_blocks_axs_lujo_captura_imagen_id_medios_id_fk" FOREIGN KEY ("captura_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_lujo" ADD CONSTRAINT "_sitios_v_blocks_axs_lujo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_cierre" ADD CONSTRAINT "_sitios_v_blocks_axs_cierre_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sitios_blocks_axs_portada_order_idx" ON "sitios_blocks_axs_portada" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_portada_parent_id_idx" ON "sitios_blocks_axs_portada" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_portada_path_idx" ON "sitios_blocks_axs_portada" USING btree ("_path");
  CREATE INDEX "sitios_blocks_axs_portada_imagen_idx" ON "sitios_blocks_axs_portada" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_axs_portada_imagen_celular_idx" ON "sitios_blocks_axs_portada" USING btree ("imagen_celular_id");
  CREATE INDEX "sitios_blocks_axs_panel_capturas_order_idx" ON "sitios_blocks_axs_panel_capturas" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_panel_capturas_parent_id_idx" ON "sitios_blocks_axs_panel_capturas" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_panel_capturas_imagen_idx" ON "sitios_blocks_axs_panel_capturas" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_axs_panel_order_idx" ON "sitios_blocks_axs_panel" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_panel_parent_id_idx" ON "sitios_blocks_axs_panel" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_panel_path_idx" ON "sitios_blocks_axs_panel" USING btree ("_path");
  CREATE INDEX "sitios_blocks_axs_a_medida_puntos_order_idx" ON "sitios_blocks_axs_a_medida_puntos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_a_medida_puntos_parent_id_idx" ON "sitios_blocks_axs_a_medida_puntos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_a_medida_ejemplos_order_idx" ON "sitios_blocks_axs_a_medida_ejemplos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_a_medida_ejemplos_parent_id_idx" ON "sitios_blocks_axs_a_medida_ejemplos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_a_medida_ejemplos_imagen_idx" ON "sitios_blocks_axs_a_medida_ejemplos" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_axs_a_medida_order_idx" ON "sitios_blocks_axs_a_medida" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_a_medida_parent_id_idx" ON "sitios_blocks_axs_a_medida" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_a_medida_path_idx" ON "sitios_blocks_axs_a_medida" USING btree ("_path");
  CREATE INDEX "sitios_blocks_axs_a_medida_imagen_idx" ON "sitios_blocks_axs_a_medida" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_axs_a_medida_seo_seo_imagen_idx" ON "sitios_blocks_axs_a_medida" USING btree ("seo_imagen_id");
  CREATE INDEX "sitios_blocks_axs_lujo_order_idx" ON "sitios_blocks_axs_lujo" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_lujo_parent_id_idx" ON "sitios_blocks_axs_lujo" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_lujo_path_idx" ON "sitios_blocks_axs_lujo" USING btree ("_path");
  CREATE INDEX "sitios_blocks_axs_lujo_video_idx" ON "sitios_blocks_axs_lujo" USING btree ("video_id");
  CREATE INDEX "sitios_blocks_axs_lujo_poster_idx" ON "sitios_blocks_axs_lujo" USING btree ("poster_id");
  CREATE INDEX "sitios_blocks_axs_lujo_captura_captura_imagen_idx" ON "sitios_blocks_axs_lujo" USING btree ("captura_imagen_id");
  CREATE INDEX "sitios_blocks_axs_cierre_order_idx" ON "sitios_blocks_axs_cierre" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_cierre_parent_id_idx" ON "sitios_blocks_axs_cierre" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_cierre_path_idx" ON "sitios_blocks_axs_cierre" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_axs_portada_order_idx" ON "_sitios_v_blocks_axs_portada" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_portada_parent_id_idx" ON "_sitios_v_blocks_axs_portada" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_portada_path_idx" ON "_sitios_v_blocks_axs_portada" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_axs_portada_imagen_idx" ON "_sitios_v_blocks_axs_portada" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_axs_portada_imagen_celular_idx" ON "_sitios_v_blocks_axs_portada" USING btree ("imagen_celular_id");
  CREATE INDEX "_sitios_v_blocks_axs_panel_capturas_order_idx" ON "_sitios_v_blocks_axs_panel_capturas" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_panel_capturas_parent_id_idx" ON "_sitios_v_blocks_axs_panel_capturas" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_panel_capturas_imagen_idx" ON "_sitios_v_blocks_axs_panel_capturas" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_axs_panel_order_idx" ON "_sitios_v_blocks_axs_panel" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_panel_parent_id_idx" ON "_sitios_v_blocks_axs_panel" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_panel_path_idx" ON "_sitios_v_blocks_axs_panel" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_puntos_order_idx" ON "_sitios_v_blocks_axs_a_medida_puntos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_puntos_parent_id_idx" ON "_sitios_v_blocks_axs_a_medida_puntos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_ejemplos_order_idx" ON "_sitios_v_blocks_axs_a_medida_ejemplos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_ejemplos_parent_id_idx" ON "_sitios_v_blocks_axs_a_medida_ejemplos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_ejemplos_imagen_idx" ON "_sitios_v_blocks_axs_a_medida_ejemplos" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_order_idx" ON "_sitios_v_blocks_axs_a_medida" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_parent_id_idx" ON "_sitios_v_blocks_axs_a_medida" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_path_idx" ON "_sitios_v_blocks_axs_a_medida" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_imagen_idx" ON "_sitios_v_blocks_axs_a_medida" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_axs_a_medida_seo_seo_imagen_idx" ON "_sitios_v_blocks_axs_a_medida" USING btree ("seo_imagen_id");
  CREATE INDEX "_sitios_v_blocks_axs_lujo_order_idx" ON "_sitios_v_blocks_axs_lujo" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_lujo_parent_id_idx" ON "_sitios_v_blocks_axs_lujo" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_lujo_path_idx" ON "_sitios_v_blocks_axs_lujo" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_axs_lujo_video_idx" ON "_sitios_v_blocks_axs_lujo" USING btree ("video_id");
  CREATE INDEX "_sitios_v_blocks_axs_lujo_poster_idx" ON "_sitios_v_blocks_axs_lujo" USING btree ("poster_id");
  CREATE INDEX "_sitios_v_blocks_axs_lujo_captura_captura_imagen_idx" ON "_sitios_v_blocks_axs_lujo" USING btree ("captura_imagen_id");
  CREATE INDEX "_sitios_v_blocks_axs_cierre_order_idx" ON "_sitios_v_blocks_axs_cierre" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_cierre_parent_id_idx" ON "_sitios_v_blocks_axs_cierre" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_cierre_path_idx" ON "_sitios_v_blocks_axs_cierre" USING btree ("_path");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNoHaySeccionesDeAxs(db)
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await db.execute(sql`
   DROP TABLE "sitios_blocks_axs_portada" CASCADE;
  DROP TABLE "sitios_blocks_axs_panel_capturas" CASCADE;
  DROP TABLE "sitios_blocks_axs_panel" CASCADE;
  DROP TABLE "sitios_blocks_axs_a_medida_puntos" CASCADE;
  DROP TABLE "sitios_blocks_axs_a_medida_ejemplos" CASCADE;
  DROP TABLE "sitios_blocks_axs_a_medida" CASCADE;
  DROP TABLE "sitios_blocks_axs_lujo" CASCADE;
  DROP TABLE "sitios_blocks_axs_cierre" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_portada" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_panel_capturas" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_panel" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_a_medida_puntos" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_a_medida_ejemplos" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_a_medida" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_lujo" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_cierre" CASCADE;
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_catalogo" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_destacados" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_promociones" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_local" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_decants_que_es" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_decants_como_pedir" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_decants_combos" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_pasarela" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_producto_estrella" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios" ALTER COLUMN "cabecera_boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios" ALTER COLUMN "bandera_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_catalogo" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_destacados" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_promociones" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_local" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_decants_que_es" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_decants_como_pedir" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_decants_combos" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_pasarela_v" ALTER COLUMN "accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_producto_estrella" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_cabecera_boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_bandera_accion_destino" SET DATA TYPE text;
  DROP TYPE "public"."enum_accion_destino";
  CREATE TYPE "public"."enum_accion_destino" AS ENUM('faq', 'testimonios', 'sobreMi', 'contacto', 'marcas', 'comoTrabajo', 'proposito', 'portada', 'galeria', 'enlaces', 'cifras', 'propuestas', 'contenidos', 'catalogo', 'destacados', 'promociones', 'local', 'sabrinaHero', 'sabrinaPilares', 'sabrinaExperiencias', 'sabrinaPack', 'sabrinaReels', 'decantsQueEs', 'decantsComoPedir', 'decantsCombos', 'pasarelaDeProductos', 'productoEstrella');
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_catalogo" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_destacados" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_promociones" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_local" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_decants_que_es" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_decants_como_pedir" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_decants_combos" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_pasarela" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_producto_estrella" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios" ALTER COLUMN "cabecera_boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "cabecera_boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios" ALTER COLUMN "bandera_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "bandera_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_portada" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_enlaces_enlaces" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_catalogo" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_destacados" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_promociones" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_local" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_decants_que_es" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_decants_como_pedir" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_decants_combos" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_pasarela_v" ALTER COLUMN "accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_producto_estrella" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_cabecera_boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "version_cabecera_boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_bandera_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "version_bandera_accion_destino"::"public"."enum_accion_destino";
  DROP TYPE "public"."enum_sitios_blocks_axs_portada_variante";
  DROP TYPE "public"."enum_sitios_blocks_axs_portada_enlace_secundario_destino";
  DROP TYPE "public"."enum_sitios_blocks_axs_panel_variante";
  DROP TYPE "public"."enum_sitios_blocks_axs_a_medida_variante";
  DROP TYPE "public"."enum_sitios_blocks_axs_lujo_variante";
  DROP TYPE "public"."enum_sitios_blocks_axs_cierre_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_portada_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_portada_enlace_secundario_destino";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_panel_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_a_medida_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_lujo_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_cierre_variante";`)
}
