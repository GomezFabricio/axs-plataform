import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'
import { COLUMNAS_CON_VALORES_NUEVOS as COLUMNAS_DEL_DESTINO } from './20261229_214028_bloques_de_axs_1'

/**
 * Las tablas de las tres secciones exclusivas del sitio de Axs que faltaban (tarea 4 del sitio de Axs): los rubros, los planes y los
 * textos legales, con sus versiones, sus listas (las muestras de un rubro, lo que trae, sus ejemplos, lo que incluye un plan, los
 * documentos legales y sus apartados) y sus tipos enumerados propios (la variante de cada una, el rubro y la paleta de una muestra, el
 * plan y el documento), y los tres valores nuevos del destino de una acción (`enum_accion_destino`: `axsRubros`, `axsPlanes` y
 * `axsLegales`, que salen de `TIPOS_DE_SECCION`). Todo nullable, como las demás columnas de `sitios`: un borrador puede quedar a medias.
 * Es la segunda de las dos migraciones de bloques de Axs; la primera (`20261229_214028_bloques_de_axs_1`) trajo las otras cinco.
 *
 * Generada con `payload migrate:create` (Payload 3.93.0), contra una base `axs_verif_*` propia con todas las migraciones anteriores
 * aplicadas. Su `.json` es el que generó el CLI. Cambios a mano: los tipos se importan con `import type`, se quitaron los parámetros
 * sin uso, cada valor del destino se agrega `AFTER` el que le precede en `TIPOS_DE_AXS` (el CLI los puso `BEFORE` el siguiente: da el
 * mismo orden) y se agregaron las tres comprobaciones de `down()`. Las tablas de las muestras y de los ejemplos de un rubro llevan
 * `dbName` (`sitios_axs_rubros_muestras` y `sitios_axs_rubros_ejemplos`): con el nombre de toda la ruta, las claves foráneas de sus fotos
 * pasaban de los 63 caracteres de Postgres. Sin identificadores de 64 caracteres o más.
 *
 * **El orden del tipo del destino es el de DP2.** Con los de la tarea 3 queda `axsPortada`, `axsRubros`, `axsPanel`, `axsPlanes`,
 * `axsAMedida`, `axsLujo`, `axsCierre`, `axsLegales`, antes de `pasarelaDeProductos`, como `TIPOS_DE_SECCION`: así `migrate:create` no
 * genera una reconstrucción del tipo (una migración posterior que rearme este tipo en su `down()` tiene que listar los tres).
 *
 * **Los valores del destino van en esta misma migración**, como en la primera (D69): Postgres no deja usar un valor nuevo de un tipo
 * enumerado en la misma transacción que lo agrega, y acá ninguna tabla nueva lo usa. Los bloques de Axs no tienen acciones: sus botones
 * guardan solo el texto y la dirección al alta la arma el sitio (D6).
 *
 * `down()`, antes de tocar nada, corre tres comprobaciones (agregadas a mano, el patrón de D55 del proyecto 4 y D43 del sitio de Axs).
 * Primero las de la tanda (`comprobarQueLaTandaPuedeBajar`, D62 y D64): un lote con todo el molde no queda a medio revertir. Después la
 * propia: se niega si alguna de las tres secciones está guardada, publicada o en una versión (`comprobarQueNoHayRubrosPlanesNiLegales`),
 * porque soltar sus tablas borraría lo que Axs escribió en su vidriera, entre otras cosas los textos legales revisados por el abogado; y
 * si algún botón de otra sección lleva a una de ellas (`comprobarQueNingunaFilaUsaLosValoresNuevos`), porque Postgres no quita un valor de
 * un tipo enumerado: `down()` (también el del CLI) pasa cada columna a texto, rearma el tipo con los valores de antes y la vuelve al
 * tipo, y eso falla con un valor puesto. No borra filas: hay que quitarlas o cambiarlas a mano. Cuando se escribió era la última
 * registrada, la primera que baja.
 */

const NOMBRE = '20261229_223201_bloques_de_axs_2'

/** Las tablas de las tres secciones, con sus versiones. Las de las listas de adentro cuelgan de ellas. */
export const TABLAS_DE_LAS_SECCIONES_DE_AXS_2 = [
  'sitios_blocks_axs_rubros',
  'sitios_blocks_axs_planes',
  'sitios_blocks_axs_legales',
  '_sitios_v_blocks_axs_rubros',
  '_sitios_v_blocks_axs_planes',
  '_sitios_v_blocks_axs_legales',
]

/** Lanza, sin cambiar nada, si alguna de esas tablas tiene filas. El mensaje dice la tabla y cuántas. */
export async function comprobarQueNoHayRubrosPlanesNiLegales(db: MigrateDownArgs['db']): Promise<void> {
  for (const tabla of TABLAS_DE_LAS_SECCIONES_DE_AXS_2) {
    if (!(await existeLaTabla(db, tabla))) continue
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`)
    const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
    if (total > 0) {
      const cuantas = total === 1 ? 'tiene 1 sección guardada. Quitala' : `tiene ${total} secciones guardadas. Quitalas`
      throw new Error(
        `No se pueden revertir los rubros, los planes y los legales de Axs: la tabla «${tabla}» ${cuantas} a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.`,
      )
    }
  }
}

/** Los valores que agregó esta migración al destino de una acción. */
const DESTINOS_NUEVOS = ['axsRubros', 'axsPlanes', 'axsLegales']

/**
 * Las columnas con los valores que agregó esta migración: las mismas del destino de una acción que usa la primera
 * (`COLUMNAS_CON_VALORES_NUEVOS` de `20261229_214028_bloques_de_axs_1`), que son las únicas que usan el tipo. Un test las compara con
 * las columnas de la base (`migracion-bloques-de-axs-2.test.ts`). Las tablas nuevas no tienen ninguna.
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = COLUMNAS_DEL_DESTINO.map(
  ({ tabla, columna }) => ({ tabla, columna, valores: DESTINOS_NUEVOS }),
)

/**
 * Lanza, sin cambiar nada, si alguna fila de esas columnas usa un valor que agregó esta migración: con él puesto, volver el tipo al de
 * antes falla. El mensaje dice la tabla, la columna y el valor. La tabla de una migración que ya bajó no tiene filas que mirar (D91 del
 * molde de marca personal).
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
   CREATE TYPE "public"."enum_sitios_axs_rubros_muestras_paleta" AS ENUM('lapacho', 'banado', 'laguna', 'noche', 'azahar', 'iris', 'oud');
  CREATE TYPE "public"."enum_sitios_blocks_axs_rubros_rubros_rubro" AS ENUM('marcaPersonal', 'perfumes');
  CREATE TYPE "public"."enum_sitios_blocks_axs_rubros_variante" AS ENUM('filas');
  CREATE TYPE "public"."enum_sitios_blocks_axs_planes_planes_plan" AS ENUM('generico', 'aMedida');
  CREATE TYPE "public"."enum_sitios_blocks_axs_planes_variante" AS ENUM('dosPlanes');
  CREATE TYPE "public"."enum_sitios_blocks_axs_legales_documentos_documento" AS ENUM('privacidad', 'arrepentimiento');
  CREATE TYPE "public"."enum_sitios_blocks_axs_legales_variante" AS ENUM('documento');
  CREATE TYPE "public"."enum__sitios_axs_rubros_muestras_v_paleta" AS ENUM('lapacho', 'banado', 'laguna', 'noche', 'azahar', 'iris', 'oud');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_rubros_rubros_rubro" AS ENUM('marcaPersonal', 'perfumes');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_rubros_variante" AS ENUM('filas');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_planes_planes_plan" AS ENUM('generico', 'aMedida');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_planes_variante" AS ENUM('dosPlanes');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_legales_documentos_documento" AS ENUM('privacidad', 'arrepentimiento');
  CREATE TYPE "public"."enum__sitios_v_blocks_axs_legales_variante" AS ENUM('documento');
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'axsRubros' AFTER 'axsPortada';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'axsPlanes' AFTER 'axsPanel';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'axsLegales' AFTER 'axsCierre';
  CREATE TABLE "sitios_axs_rubros_muestras" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"paleta" "enum_sitios_axs_rubros_muestras_paleta",
  	"imagen_id" integer,
  	"imagen_celular_id" integer
  );
  
  CREATE TABLE "sitios_blocks_axs_rubros_rubros_lo_que_trae" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_axs_rubros_ejemplos" (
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
  
  CREATE TABLE "sitios_blocks_axs_rubros_rubros" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"rubro" "enum_sitios_blocks_axs_rubros_rubros_rubro",
  	"nombre" varchar,
  	"frase" varchar,
  	"texto_de_lugares" varchar,
  	"texto_del_boton" varchar,
  	"texto_del_boton_a_medida" varchar,
  	"texto_del_enlace" varchar,
  	"seo_titulo" varchar,
  	"seo_descripcion" varchar,
  	"seo_imagen_id" integer
  );
  
  CREATE TABLE "sitios_blocks_axs_rubros" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_axs_rubros_variante" DEFAULT 'filas',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"etiqueta_del_menu" varchar,
  	"texto_de_las_paletas" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_planes_planes_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_planes_planes" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"plan" "enum_sitios_blocks_axs_planes_planes_plan",
  	"texto_del_boton" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_planes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_axs_planes_variante" DEFAULT 'dosPlanes',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"etiqueta_del_menu" varchar,
  	"extras_titulo" varchar,
  	"extras_texto" varchar,
  	"textos_por_mes" varchar,
  	"textos_por_ano" varchar,
  	"textos_desde" varchar,
  	"textos_ahorro_anual" varchar,
  	"textos_con_pago_inicial" varchar,
  	"textos_pago_inicial_de_contado" varchar,
  	"textos_sin_pago_inicial" varchar,
  	"textos_cambio_de_precios" varchar,
  	"textos_sin_precios" varchar,
  	"texto_del_enlace" varchar,
  	"seo_titulo" varchar,
  	"seo_descripcion" varchar,
  	"seo_imagen_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_legales_documentos_apartados" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_blocks_axs_legales_documentos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"documento" "enum_sitios_blocks_axs_legales_documentos_documento",
  	"titulo" varchar,
  	"actualizado_el" timestamp(3) with time zone
  );
  
  CREATE TABLE "sitios_blocks_axs_legales" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_axs_legales_variante" DEFAULT 'documento',
  	"visible" boolean DEFAULT true,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_axs_rubros_muestras_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"paleta" "enum__sitios_axs_rubros_muestras_v_paleta",
  	"imagen_id" integer,
  	"imagen_celular_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_rubros_rubros_lo_que_trae" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_axs_rubros_ejemplos_v" (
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
  
  CREATE TABLE "_sitios_v_blocks_axs_rubros_rubros" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"rubro" "enum__sitios_v_blocks_axs_rubros_rubros_rubro",
  	"nombre" varchar,
  	"frase" varchar,
  	"texto_de_lugares" varchar,
  	"texto_del_boton" varchar,
  	"texto_del_boton_a_medida" varchar,
  	"texto_del_enlace" varchar,
  	"seo_titulo" varchar,
  	"seo_descripcion" varchar,
  	"seo_imagen_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_rubros" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_axs_rubros_variante" DEFAULT 'filas',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"etiqueta_del_menu" varchar,
  	"texto_de_las_paletas" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_planes_planes_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_planes_planes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"plan" "enum__sitios_v_blocks_axs_planes_planes_plan",
  	"texto_del_boton" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_planes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_axs_planes_variante" DEFAULT 'dosPlanes',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"texto" varchar,
  	"etiqueta_del_menu" varchar,
  	"extras_titulo" varchar,
  	"extras_texto" varchar,
  	"textos_por_mes" varchar,
  	"textos_por_ano" varchar,
  	"textos_desde" varchar,
  	"textos_ahorro_anual" varchar,
  	"textos_con_pago_inicial" varchar,
  	"textos_pago_inicial_de_contado" varchar,
  	"textos_sin_pago_inicial" varchar,
  	"textos_cambio_de_precios" varchar,
  	"textos_sin_precios" varchar,
  	"texto_del_enlace" varchar,
  	"seo_titulo" varchar,
  	"seo_descripcion" varchar,
  	"seo_imagen_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_legales_documentos_apartados" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_legales_documentos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"documento" "enum__sitios_v_blocks_axs_legales_documentos_documento",
  	"titulo" varchar,
  	"actualizado_el" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_axs_legales" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_axs_legales_variante" DEFAULT 'documento',
  	"visible" boolean DEFAULT true,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "sitios_axs_rubros_muestras" ADD CONSTRAINT "sitios_axs_rubros_muestras_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_axs_rubros_muestras" ADD CONSTRAINT "sitios_axs_rubros_muestras_imagen_celular_id_medios_id_fk" FOREIGN KEY ("imagen_celular_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_axs_rubros_muestras" ADD CONSTRAINT "sitios_axs_rubros_muestras_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_rubros_rubros"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_rubros_rubros_lo_que_trae" ADD CONSTRAINT "sitios_blocks_axs_rubros_rubros_lo_que_trae_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_rubros_rubros"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_axs_rubros_ejemplos" ADD CONSTRAINT "sitios_axs_rubros_ejemplos_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_axs_rubros_ejemplos" ADD CONSTRAINT "sitios_axs_rubros_ejemplos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_rubros_rubros"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_rubros_rubros" ADD CONSTRAINT "sitios_blocks_axs_rubros_rubros_seo_imagen_id_medios_id_fk" FOREIGN KEY ("seo_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_rubros_rubros" ADD CONSTRAINT "sitios_blocks_axs_rubros_rubros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_rubros"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_rubros" ADD CONSTRAINT "sitios_blocks_axs_rubros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_planes_planes_incluye" ADD CONSTRAINT "sitios_blocks_axs_planes_planes_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_planes_planes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_planes_planes" ADD CONSTRAINT "sitios_blocks_axs_planes_planes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_planes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_planes" ADD CONSTRAINT "sitios_blocks_axs_planes_seo_imagen_id_medios_id_fk" FOREIGN KEY ("seo_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_planes" ADD CONSTRAINT "sitios_blocks_axs_planes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_legales_documentos_apartados" ADD CONSTRAINT "sitios_blocks_axs_legales_documentos_apartados_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_legales_documentos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_legales_documentos" ADD CONSTRAINT "sitios_blocks_axs_legales_documentos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_axs_legales"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_axs_legales" ADD CONSTRAINT "sitios_blocks_axs_legales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_axs_rubros_muestras_v" ADD CONSTRAINT "_sitios_axs_rubros_muestras_v_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_axs_rubros_muestras_v" ADD CONSTRAINT "_sitios_axs_rubros_muestras_v_imagen_celular_id_medios_id_fk" FOREIGN KEY ("imagen_celular_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_axs_rubros_muestras_v" ADD CONSTRAINT "_sitios_axs_rubros_muestras_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_rubros_rubros"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_rubros_rubros_lo_que_trae" ADD CONSTRAINT "_sitios_v_blocks_axs_rubros_rubros_lo_que_trae_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_rubros_rubros"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_axs_rubros_ejemplos_v" ADD CONSTRAINT "_sitios_axs_rubros_ejemplos_v_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_axs_rubros_ejemplos_v" ADD CONSTRAINT "_sitios_axs_rubros_ejemplos_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_rubros_rubros"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_rubros_rubros" ADD CONSTRAINT "_sitios_v_blocks_axs_rubros_rubros_seo_imagen_id_medios_id_fk" FOREIGN KEY ("seo_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_rubros_rubros" ADD CONSTRAINT "_sitios_v_blocks_axs_rubros_rubros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_rubros"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_rubros" ADD CONSTRAINT "_sitios_v_blocks_axs_rubros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_planes_planes_incluye" ADD CONSTRAINT "_sitios_v_blocks_axs_planes_planes_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_planes_planes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_planes_planes" ADD CONSTRAINT "_sitios_v_blocks_axs_planes_planes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_planes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_planes" ADD CONSTRAINT "_sitios_v_blocks_axs_planes_seo_imagen_id_medios_id_fk" FOREIGN KEY ("seo_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_planes" ADD CONSTRAINT "_sitios_v_blocks_axs_planes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_legales_documentos_apartados" ADD CONSTRAINT "_sitios_v_blocks_axs_legales_documentos_apartados_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_legales_documentos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_legales_documentos" ADD CONSTRAINT "_sitios_v_blocks_axs_legales_documentos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_axs_legales"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_axs_legales" ADD CONSTRAINT "_sitios_v_blocks_axs_legales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sitios_axs_rubros_muestras_order_idx" ON "sitios_axs_rubros_muestras" USING btree ("_order");
  CREATE INDEX "sitios_axs_rubros_muestras_parent_id_idx" ON "sitios_axs_rubros_muestras" USING btree ("_parent_id");
  CREATE INDEX "sitios_axs_rubros_muestras_imagen_idx" ON "sitios_axs_rubros_muestras" USING btree ("imagen_id");
  CREATE INDEX "sitios_axs_rubros_muestras_imagen_celular_idx" ON "sitios_axs_rubros_muestras" USING btree ("imagen_celular_id");
  CREATE INDEX "sitios_blocks_axs_rubros_rubros_lo_que_trae_order_idx" ON "sitios_blocks_axs_rubros_rubros_lo_que_trae" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_rubros_rubros_lo_que_trae_parent_id_idx" ON "sitios_blocks_axs_rubros_rubros_lo_que_trae" USING btree ("_parent_id");
  CREATE INDEX "sitios_axs_rubros_ejemplos_order_idx" ON "sitios_axs_rubros_ejemplos" USING btree ("_order");
  CREATE INDEX "sitios_axs_rubros_ejemplos_parent_id_idx" ON "sitios_axs_rubros_ejemplos" USING btree ("_parent_id");
  CREATE INDEX "sitios_axs_rubros_ejemplos_imagen_idx" ON "sitios_axs_rubros_ejemplos" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_axs_rubros_rubros_order_idx" ON "sitios_blocks_axs_rubros_rubros" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_rubros_rubros_parent_id_idx" ON "sitios_blocks_axs_rubros_rubros" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_rubros_rubros_seo_seo_imagen_idx" ON "sitios_blocks_axs_rubros_rubros" USING btree ("seo_imagen_id");
  CREATE INDEX "sitios_blocks_axs_rubros_order_idx" ON "sitios_blocks_axs_rubros" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_rubros_parent_id_idx" ON "sitios_blocks_axs_rubros" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_rubros_path_idx" ON "sitios_blocks_axs_rubros" USING btree ("_path");
  CREATE INDEX "sitios_blocks_axs_planes_planes_incluye_order_idx" ON "sitios_blocks_axs_planes_planes_incluye" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_planes_planes_incluye_parent_id_idx" ON "sitios_blocks_axs_planes_planes_incluye" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_planes_planes_order_idx" ON "sitios_blocks_axs_planes_planes" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_planes_planes_parent_id_idx" ON "sitios_blocks_axs_planes_planes" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_planes_order_idx" ON "sitios_blocks_axs_planes" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_planes_parent_id_idx" ON "sitios_blocks_axs_planes" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_planes_path_idx" ON "sitios_blocks_axs_planes" USING btree ("_path");
  CREATE INDEX "sitios_blocks_axs_planes_seo_seo_imagen_idx" ON "sitios_blocks_axs_planes" USING btree ("seo_imagen_id");
  CREATE INDEX "sitios_blocks_axs_legales_documentos_apartados_order_idx" ON "sitios_blocks_axs_legales_documentos_apartados" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_legales_documentos_apartados_parent_id_idx" ON "sitios_blocks_axs_legales_documentos_apartados" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_legales_documentos_order_idx" ON "sitios_blocks_axs_legales_documentos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_legales_documentos_parent_id_idx" ON "sitios_blocks_axs_legales_documentos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_legales_order_idx" ON "sitios_blocks_axs_legales" USING btree ("_order");
  CREATE INDEX "sitios_blocks_axs_legales_parent_id_idx" ON "sitios_blocks_axs_legales" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_axs_legales_path_idx" ON "sitios_blocks_axs_legales" USING btree ("_path");
  CREATE INDEX "_sitios_axs_rubros_muestras_v_order_idx" ON "_sitios_axs_rubros_muestras_v" USING btree ("_order");
  CREATE INDEX "_sitios_axs_rubros_muestras_v_parent_id_idx" ON "_sitios_axs_rubros_muestras_v" USING btree ("_parent_id");
  CREATE INDEX "_sitios_axs_rubros_muestras_v_imagen_idx" ON "_sitios_axs_rubros_muestras_v" USING btree ("imagen_id");
  CREATE INDEX "_sitios_axs_rubros_muestras_v_imagen_celular_idx" ON "_sitios_axs_rubros_muestras_v" USING btree ("imagen_celular_id");
  CREATE INDEX "_sitios_v_blocks_axs_rubros_rubros_lo_que_trae_order_idx" ON "_sitios_v_blocks_axs_rubros_rubros_lo_que_trae" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_rubros_rubros_lo_que_trae_parent_id_idx" ON "_sitios_v_blocks_axs_rubros_rubros_lo_que_trae" USING btree ("_parent_id");
  CREATE INDEX "_sitios_axs_rubros_ejemplos_v_order_idx" ON "_sitios_axs_rubros_ejemplos_v" USING btree ("_order");
  CREATE INDEX "_sitios_axs_rubros_ejemplos_v_parent_id_idx" ON "_sitios_axs_rubros_ejemplos_v" USING btree ("_parent_id");
  CREATE INDEX "_sitios_axs_rubros_ejemplos_v_imagen_idx" ON "_sitios_axs_rubros_ejemplos_v" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_axs_rubros_rubros_order_idx" ON "_sitios_v_blocks_axs_rubros_rubros" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_rubros_rubros_parent_id_idx" ON "_sitios_v_blocks_axs_rubros_rubros" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_rubros_rubros_seo_seo_imagen_idx" ON "_sitios_v_blocks_axs_rubros_rubros" USING btree ("seo_imagen_id");
  CREATE INDEX "_sitios_v_blocks_axs_rubros_order_idx" ON "_sitios_v_blocks_axs_rubros" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_rubros_parent_id_idx" ON "_sitios_v_blocks_axs_rubros" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_rubros_path_idx" ON "_sitios_v_blocks_axs_rubros" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_axs_planes_planes_incluye_order_idx" ON "_sitios_v_blocks_axs_planes_planes_incluye" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_planes_planes_incluye_parent_id_idx" ON "_sitios_v_blocks_axs_planes_planes_incluye" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_planes_planes_order_idx" ON "_sitios_v_blocks_axs_planes_planes" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_planes_planes_parent_id_idx" ON "_sitios_v_blocks_axs_planes_planes" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_planes_order_idx" ON "_sitios_v_blocks_axs_planes" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_planes_parent_id_idx" ON "_sitios_v_blocks_axs_planes" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_planes_path_idx" ON "_sitios_v_blocks_axs_planes" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_axs_planes_seo_seo_imagen_idx" ON "_sitios_v_blocks_axs_planes" USING btree ("seo_imagen_id");
  CREATE INDEX "_sitios_v_blocks_axs_legales_documentos_apartados_order_idx" ON "_sitios_v_blocks_axs_legales_documentos_apartados" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_legales_documentos_apartados_parent_id_idx" ON "_sitios_v_blocks_axs_legales_documentos_apartados" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_legales_documentos_order_idx" ON "_sitios_v_blocks_axs_legales_documentos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_legales_documentos_parent_id_idx" ON "_sitios_v_blocks_axs_legales_documentos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_legales_order_idx" ON "_sitios_v_blocks_axs_legales" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_axs_legales_parent_id_idx" ON "_sitios_v_blocks_axs_legales" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_axs_legales_path_idx" ON "_sitios_v_blocks_axs_legales" USING btree ("_path");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNoHayRubrosPlanesNiLegales(db)
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await db.execute(sql`
   DROP TABLE "sitios_axs_rubros_muestras" CASCADE;
  DROP TABLE "sitios_blocks_axs_rubros_rubros_lo_que_trae" CASCADE;
  DROP TABLE "sitios_axs_rubros_ejemplos" CASCADE;
  DROP TABLE "sitios_blocks_axs_rubros_rubros" CASCADE;
  DROP TABLE "sitios_blocks_axs_rubros" CASCADE;
  DROP TABLE "sitios_blocks_axs_planes_planes_incluye" CASCADE;
  DROP TABLE "sitios_blocks_axs_planes_planes" CASCADE;
  DROP TABLE "sitios_blocks_axs_planes" CASCADE;
  DROP TABLE "sitios_blocks_axs_legales_documentos_apartados" CASCADE;
  DROP TABLE "sitios_blocks_axs_legales_documentos" CASCADE;
  DROP TABLE "sitios_blocks_axs_legales" CASCADE;
  DROP TABLE "_sitios_axs_rubros_muestras_v" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_rubros_rubros_lo_que_trae" CASCADE;
  DROP TABLE "_sitios_axs_rubros_ejemplos_v" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_rubros_rubros" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_rubros" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_planes_planes_incluye" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_planes_planes" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_planes" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_legales_documentos_apartados" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_legales_documentos" CASCADE;
  DROP TABLE "_sitios_v_blocks_axs_legales" CASCADE;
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
  CREATE TYPE "public"."enum_accion_destino" AS ENUM('faq', 'testimonios', 'sobreMi', 'contacto', 'marcas', 'comoTrabajo', 'proposito', 'portada', 'galeria', 'enlaces', 'cifras', 'propuestas', 'contenidos', 'catalogo', 'destacados', 'promociones', 'local', 'sabrinaHero', 'sabrinaPilares', 'sabrinaExperiencias', 'sabrinaPack', 'sabrinaReels', 'decantsQueEs', 'decantsComoPedir', 'decantsCombos', 'axsPortada', 'axsPanel', 'axsAMedida', 'axsLujo', 'axsCierre', 'pasarelaDeProductos', 'productoEstrella');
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
  DROP TYPE "public"."enum_sitios_axs_rubros_muestras_paleta";
  DROP TYPE "public"."enum_sitios_blocks_axs_rubros_rubros_rubro";
  DROP TYPE "public"."enum_sitios_blocks_axs_rubros_variante";
  DROP TYPE "public"."enum_sitios_blocks_axs_planes_planes_plan";
  DROP TYPE "public"."enum_sitios_blocks_axs_planes_variante";
  DROP TYPE "public"."enum_sitios_blocks_axs_legales_documentos_documento";
  DROP TYPE "public"."enum_sitios_blocks_axs_legales_variante";
  DROP TYPE "public"."enum__sitios_axs_rubros_muestras_v_paleta";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_rubros_rubros_rubro";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_rubros_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_planes_planes_plan";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_planes_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_legales_documentos_documento";
  DROP TYPE "public"."enum__sitios_v_blocks_axs_legales_variante";`)
}
