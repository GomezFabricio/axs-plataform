import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Las tablas del molde de marca personal (tarea 1 del proyecto 4): los seis bloques de catálogo nuevos (portada,
 * galería, enlaces, cifras, propuestas y contenidos), con sus listas y sus versiones; sus tipos enumerados propios (la
 * variante de cada uno y la red de una pieza de contenidos); y las columnas nuevas de `sitios` y `_sitios_v`: el logo de
 * la cabecera, los textos de los precios y el grupo `generacion`. Todo nullable, como las demás columnas de `sitios`
 * (un borrador puede quedar a medias).
 *
 * Generada con `payload migrate:create marca_personal_bloques` (Payload 3.93.0), contra una base `axs_verif_*` propia
 * con todas las migraciones anteriores aplicadas. Cambios a mano: los tipos se importan con `import type` y se quitaron
 * los parámetros sin uso; y el CLI generó una sola migración que además sumaba valores a tipos enumerados que ya
 * existían (íconos, destinos de una acción, molde y paleta). Esos `ALTER TYPE ... ADD VALUE`, y en `down()` el rearmado
 * de esos tipos, se pasaron a `20261218_072932_marca_personal_valores`, que corre antes: Postgres no deja usar un valor
 * recién agregado en la misma transacción que lo agrega (restricciones globales del plan). Esta migración no usa
 * ninguno de esos valores. Sin identificadores de 64 caracteres o más.
 *
 * `down()` empieza comprobando que ninguna fila use un valor que agregó la de valores (agregado a mano, D55): esta baja
 * primero, en su propia transacción, y si soltara sus tablas y después la de valores no pudiera bajar, la tanda quedaría a
 * medio revertir y lo de los bloques ya perdido. Con un valor nuevo en uso lanza antes de tocar nada.
 *
 * Desde D91 la comprobación es la de toda la tanda (`comprobarQueLaTandaPuedeBajar`), que además se niega si alguno de los seis
 * bloques tiene una sección guardada (`comprobarQueNoHaySeccionesDeMarcaPersonal`): desde la tarea 15 el molde de Sabrina ofrece
 * la galería, los contenidos, las cifras y los enlaces, y soltar esas tablas borraría sus secciones.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sitios_blocks_portada_variante" AS ENUM('retratoAlCostado', 'fotoCompleta');
  CREATE TYPE "public"."enum_sitios_blocks_galeria_variante" AS ENUM('mosaico', 'tira');
  CREATE TYPE "public"."enum_sitios_blocks_enlaces_variante" AS ENUM('lista', 'columnas');
  CREATE TYPE "public"."enum_sitios_blocks_cifras_variante" AS ENUM('franja', 'destacada');
  CREATE TYPE "public"."enum_sitios_blocks_propuestas_variante" AS ENUM('destacadaYLista', 'filas');
  CREATE TYPE "public"."enum_sitios_blocks_contenidos_piezas_red" AS ENUM('instagram', 'tiktok', 'youtube', 'otra');
  CREATE TYPE "public"."enum_sitios_blocks_contenidos_variante" AS ENUM('tira', 'cuadricula');
  CREATE TYPE "public"."enum__sitios_v_blocks_portada_variante" AS ENUM('retratoAlCostado', 'fotoCompleta');
  CREATE TYPE "public"."enum__sitios_v_blocks_galeria_variante" AS ENUM('mosaico', 'tira');
  CREATE TYPE "public"."enum__sitios_v_blocks_enlaces_variante" AS ENUM('lista', 'columnas');
  CREATE TYPE "public"."enum__sitios_v_blocks_cifras_variante" AS ENUM('franja', 'destacada');
  CREATE TYPE "public"."enum__sitios_v_blocks_propuestas_variante" AS ENUM('destacadaYLista', 'filas');
  CREATE TYPE "public"."enum__sitios_v_blocks_contenidos_piezas_red" AS ENUM('instagram', 'tiktok', 'youtube', 'otra');
  CREATE TYPE "public"."enum__sitios_v_blocks_contenidos_variante" AS ENUM('tira', 'cuadricula');
  CREATE TABLE "sitios_blocks_portada" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_portada_variante" DEFAULT 'retratoAlCostado',
  	"visible" boolean DEFAULT true,
  	"copete" varchar,
  	"titulo" varchar,
  	"bajada" varchar,
  	"boton_principal_texto" varchar,
  	"boton_principal_accion_tipo" "enum_accion_tipo",
  	"boton_principal_accion_mensaje" varchar,
  	"boton_principal_accion_url" varchar,
  	"boton_principal_accion_destino" "enum_accion_destino",
  	"boton_secundario_texto" varchar,
  	"boton_secundario_accion_tipo" "enum_accion_tipo",
  	"boton_secundario_accion_mensaje" varchar,
  	"boton_secundario_accion_url" varchar,
  	"boton_secundario_accion_destino" "enum_accion_destino",
  	"imagen_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_galeria_fotos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"imagen_id" integer,
  	"leyenda" varchar
  );
  
  CREATE TABLE "sitios_blocks_galeria" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_galeria_variante" DEFAULT 'mosaico',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_enlaces_enlaces" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"icono" "enum_icono",
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"destacado" boolean DEFAULT false
  );
  
  CREATE TABLE "sitios_blocks_enlaces" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_enlaces_variante" DEFAULT 'lista',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_cifras_cifras" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"valor" varchar,
  	"etiqueta" varchar,
  	"icono" "enum_icono"
  );
  
  CREATE TABLE "sitios_blocks_cifras" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_cifras_variante" DEFAULT 'franja',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"nota" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_propuestas_propuestas_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_blocks_propuestas_propuestas" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nombre" varchar,
  	"descripcion" varchar,
  	"precio_monto" numeric,
  	"precio_desde" boolean DEFAULT false,
  	"destacada" boolean DEFAULT false,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino"
  );
  
  CREATE TABLE "sitios_blocks_propuestas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_propuestas_variante" DEFAULT 'destacadaYLista',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_contenidos_piezas" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"portada_id" integer,
  	"titulo" varchar,
  	"red" "enum_sitios_blocks_contenidos_piezas_red",
  	"accion_tipo" "enum_accion_tipo_enlace" DEFAULT 'enlace',
  	"accion_url" varchar
  );
  
  CREATE TABLE "sitios_blocks_contenidos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_contenidos_variante" DEFAULT 'tira',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_portada" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_portada_variante" DEFAULT 'retratoAlCostado',
  	"visible" boolean DEFAULT true,
  	"copete" varchar,
  	"titulo" varchar,
  	"bajada" varchar,
  	"boton_principal_texto" varchar,
  	"boton_principal_accion_tipo" "enum_accion_tipo",
  	"boton_principal_accion_mensaje" varchar,
  	"boton_principal_accion_url" varchar,
  	"boton_principal_accion_destino" "enum_accion_destino",
  	"boton_secundario_texto" varchar,
  	"boton_secundario_accion_tipo" "enum_accion_tipo",
  	"boton_secundario_accion_mensaje" varchar,
  	"boton_secundario_accion_url" varchar,
  	"boton_secundario_accion_destino" "enum_accion_destino",
  	"imagen_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_galeria_fotos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"imagen_id" integer,
  	"leyenda" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_galeria" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_galeria_variante" DEFAULT 'mosaico',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_enlaces_enlaces" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"icono" "enum_icono",
  	"accion_tipo" "enum_accion_tipo",
  	"accion_mensaje" varchar,
  	"accion_url" varchar,
  	"accion_destino" "enum_accion_destino",
  	"destacado" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_enlaces" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_enlaces_variante" DEFAULT 'lista',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_cifras_cifras" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"valor" varchar,
  	"etiqueta" varchar,
  	"icono" "enum_icono",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_cifras" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_cifras_variante" DEFAULT 'franja',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"nota" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_propuestas_propuestas_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_propuestas_propuestas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar,
  	"descripcion" varchar,
  	"precio_monto" numeric,
  	"precio_desde" boolean DEFAULT false,
  	"destacada" boolean DEFAULT false,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_propuestas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_propuestas_variante" DEFAULT 'destacadaYLista',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_contenidos_piezas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"portada_id" integer,
  	"titulo" varchar,
  	"red" "enum__sitios_v_blocks_contenidos_piezas_red",
  	"accion_tipo" "enum_accion_tipo_enlace" DEFAULT 'enlace',
  	"accion_url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_contenidos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_contenidos_variante" DEFAULT 'tira',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"bajada" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "sitios" ADD COLUMN "textos_de_precios_desde" varchar;
  ALTER TABLE "sitios" ADD COLUMN "textos_de_precios_a_consultar" varchar;
  ALTER TABLE "sitios" ADD COLUMN "cabecera_logo_id" integer;
  ALTER TABLE "sitios" ADD COLUMN "generacion_nombre" varchar;
  ALTER TABLE "sitios" ADD COLUMN "generacion_marca" varchar;
  ALTER TABLE "_sitios_v" ADD COLUMN "version_textos_de_precios_desde" varchar;
  ALTER TABLE "_sitios_v" ADD COLUMN "version_textos_de_precios_a_consultar" varchar;
  ALTER TABLE "_sitios_v" ADD COLUMN "version_cabecera_logo_id" integer;
  ALTER TABLE "_sitios_v" ADD COLUMN "version_generacion_nombre" varchar;
  ALTER TABLE "_sitios_v" ADD COLUMN "version_generacion_marca" varchar;
  ALTER TABLE "sitios_blocks_portada" ADD CONSTRAINT "sitios_blocks_portada_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_portada" ADD CONSTRAINT "sitios_blocks_portada_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_galeria_fotos" ADD CONSTRAINT "sitios_blocks_galeria_fotos_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_galeria_fotos" ADD CONSTRAINT "sitios_blocks_galeria_fotos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_galeria"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_galeria" ADD CONSTRAINT "sitios_blocks_galeria_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_enlaces_enlaces" ADD CONSTRAINT "sitios_blocks_enlaces_enlaces_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_enlaces"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_enlaces" ADD CONSTRAINT "sitios_blocks_enlaces_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_cifras_cifras" ADD CONSTRAINT "sitios_blocks_cifras_cifras_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_cifras"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_cifras" ADD CONSTRAINT "sitios_blocks_cifras_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_propuestas_propuestas_incluye" ADD CONSTRAINT "sitios_blocks_propuestas_propuestas_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_propuestas_propuestas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_propuestas_propuestas" ADD CONSTRAINT "sitios_blocks_propuestas_propuestas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_propuestas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_propuestas" ADD CONSTRAINT "sitios_blocks_propuestas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_contenidos_piezas" ADD CONSTRAINT "sitios_blocks_contenidos_piezas_portada_id_medios_id_fk" FOREIGN KEY ("portada_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_contenidos_piezas" ADD CONSTRAINT "sitios_blocks_contenidos_piezas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_contenidos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_contenidos" ADD CONSTRAINT "sitios_blocks_contenidos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_portada" ADD CONSTRAINT "_sitios_v_blocks_portada_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_portada" ADD CONSTRAINT "_sitios_v_blocks_portada_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_galeria_fotos" ADD CONSTRAINT "_sitios_v_blocks_galeria_fotos_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_galeria_fotos" ADD CONSTRAINT "_sitios_v_blocks_galeria_fotos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_galeria"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_galeria" ADD CONSTRAINT "_sitios_v_blocks_galeria_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_enlaces_enlaces" ADD CONSTRAINT "_sitios_v_blocks_enlaces_enlaces_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_enlaces"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_enlaces" ADD CONSTRAINT "_sitios_v_blocks_enlaces_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_cifras_cifras" ADD CONSTRAINT "_sitios_v_blocks_cifras_cifras_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_cifras"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_cifras" ADD CONSTRAINT "_sitios_v_blocks_cifras_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas_incluye" ADD CONSTRAINT "_sitios_v_blocks_propuestas_propuestas_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_propuestas_propuestas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" ADD CONSTRAINT "_sitios_v_blocks_propuestas_propuestas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_propuestas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_propuestas" ADD CONSTRAINT "_sitios_v_blocks_propuestas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_contenidos_piezas" ADD CONSTRAINT "_sitios_v_blocks_contenidos_piezas_portada_id_medios_id_fk" FOREIGN KEY ("portada_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_contenidos_piezas" ADD CONSTRAINT "_sitios_v_blocks_contenidos_piezas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_contenidos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_contenidos" ADD CONSTRAINT "_sitios_v_blocks_contenidos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sitios_blocks_portada_order_idx" ON "sitios_blocks_portada" USING btree ("_order");
  CREATE INDEX "sitios_blocks_portada_parent_id_idx" ON "sitios_blocks_portada" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_portada_path_idx" ON "sitios_blocks_portada" USING btree ("_path");
  CREATE INDEX "sitios_blocks_portada_imagen_idx" ON "sitios_blocks_portada" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_galeria_fotos_order_idx" ON "sitios_blocks_galeria_fotos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_galeria_fotos_parent_id_idx" ON "sitios_blocks_galeria_fotos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_galeria_fotos_imagen_idx" ON "sitios_blocks_galeria_fotos" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_galeria_order_idx" ON "sitios_blocks_galeria" USING btree ("_order");
  CREATE INDEX "sitios_blocks_galeria_parent_id_idx" ON "sitios_blocks_galeria" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_galeria_path_idx" ON "sitios_blocks_galeria" USING btree ("_path");
  CREATE INDEX "sitios_blocks_enlaces_enlaces_order_idx" ON "sitios_blocks_enlaces_enlaces" USING btree ("_order");
  CREATE INDEX "sitios_blocks_enlaces_enlaces_parent_id_idx" ON "sitios_blocks_enlaces_enlaces" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_enlaces_order_idx" ON "sitios_blocks_enlaces" USING btree ("_order");
  CREATE INDEX "sitios_blocks_enlaces_parent_id_idx" ON "sitios_blocks_enlaces" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_enlaces_path_idx" ON "sitios_blocks_enlaces" USING btree ("_path");
  CREATE INDEX "sitios_blocks_cifras_cifras_order_idx" ON "sitios_blocks_cifras_cifras" USING btree ("_order");
  CREATE INDEX "sitios_blocks_cifras_cifras_parent_id_idx" ON "sitios_blocks_cifras_cifras" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_cifras_order_idx" ON "sitios_blocks_cifras" USING btree ("_order");
  CREATE INDEX "sitios_blocks_cifras_parent_id_idx" ON "sitios_blocks_cifras" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_cifras_path_idx" ON "sitios_blocks_cifras" USING btree ("_path");
  CREATE INDEX "sitios_blocks_propuestas_propuestas_incluye_order_idx" ON "sitios_blocks_propuestas_propuestas_incluye" USING btree ("_order");
  CREATE INDEX "sitios_blocks_propuestas_propuestas_incluye_parent_id_idx" ON "sitios_blocks_propuestas_propuestas_incluye" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_propuestas_propuestas_order_idx" ON "sitios_blocks_propuestas_propuestas" USING btree ("_order");
  CREATE INDEX "sitios_blocks_propuestas_propuestas_parent_id_idx" ON "sitios_blocks_propuestas_propuestas" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_propuestas_order_idx" ON "sitios_blocks_propuestas" USING btree ("_order");
  CREATE INDEX "sitios_blocks_propuestas_parent_id_idx" ON "sitios_blocks_propuestas" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_propuestas_path_idx" ON "sitios_blocks_propuestas" USING btree ("_path");
  CREATE INDEX "sitios_blocks_contenidos_piezas_order_idx" ON "sitios_blocks_contenidos_piezas" USING btree ("_order");
  CREATE INDEX "sitios_blocks_contenidos_piezas_parent_id_idx" ON "sitios_blocks_contenidos_piezas" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_contenidos_piezas_portada_idx" ON "sitios_blocks_contenidos_piezas" USING btree ("portada_id");
  CREATE INDEX "sitios_blocks_contenidos_order_idx" ON "sitios_blocks_contenidos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_contenidos_parent_id_idx" ON "sitios_blocks_contenidos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_contenidos_path_idx" ON "sitios_blocks_contenidos" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_portada_order_idx" ON "_sitios_v_blocks_portada" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_portada_parent_id_idx" ON "_sitios_v_blocks_portada" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_portada_path_idx" ON "_sitios_v_blocks_portada" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_portada_imagen_idx" ON "_sitios_v_blocks_portada" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_galeria_fotos_order_idx" ON "_sitios_v_blocks_galeria_fotos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_galeria_fotos_parent_id_idx" ON "_sitios_v_blocks_galeria_fotos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_galeria_fotos_imagen_idx" ON "_sitios_v_blocks_galeria_fotos" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_galeria_order_idx" ON "_sitios_v_blocks_galeria" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_galeria_parent_id_idx" ON "_sitios_v_blocks_galeria" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_galeria_path_idx" ON "_sitios_v_blocks_galeria" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_enlaces_enlaces_order_idx" ON "_sitios_v_blocks_enlaces_enlaces" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_enlaces_enlaces_parent_id_idx" ON "_sitios_v_blocks_enlaces_enlaces" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_enlaces_order_idx" ON "_sitios_v_blocks_enlaces" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_enlaces_parent_id_idx" ON "_sitios_v_blocks_enlaces" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_enlaces_path_idx" ON "_sitios_v_blocks_enlaces" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_cifras_cifras_order_idx" ON "_sitios_v_blocks_cifras_cifras" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_cifras_cifras_parent_id_idx" ON "_sitios_v_blocks_cifras_cifras" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_cifras_order_idx" ON "_sitios_v_blocks_cifras" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_cifras_parent_id_idx" ON "_sitios_v_blocks_cifras" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_cifras_path_idx" ON "_sitios_v_blocks_cifras" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_propuestas_propuestas_incluye_order_idx" ON "_sitios_v_blocks_propuestas_propuestas_incluye" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_propuestas_propuestas_incluye_parent_id_idx" ON "_sitios_v_blocks_propuestas_propuestas_incluye" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_propuestas_propuestas_order_idx" ON "_sitios_v_blocks_propuestas_propuestas" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_propuestas_propuestas_parent_id_idx" ON "_sitios_v_blocks_propuestas_propuestas" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_propuestas_order_idx" ON "_sitios_v_blocks_propuestas" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_propuestas_parent_id_idx" ON "_sitios_v_blocks_propuestas" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_propuestas_path_idx" ON "_sitios_v_blocks_propuestas" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_contenidos_piezas_order_idx" ON "_sitios_v_blocks_contenidos_piezas" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_contenidos_piezas_parent_id_idx" ON "_sitios_v_blocks_contenidos_piezas" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_contenidos_piezas_portada_idx" ON "_sitios_v_blocks_contenidos_piezas" USING btree ("portada_id");
  CREATE INDEX "_sitios_v_blocks_contenidos_order_idx" ON "_sitios_v_blocks_contenidos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_contenidos_parent_id_idx" ON "_sitios_v_blocks_contenidos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_contenidos_path_idx" ON "_sitios_v_blocks_contenidos" USING btree ("_path");
  ALTER TABLE "sitios" ADD CONSTRAINT "sitios_cabecera_logo_id_medios_id_fk" FOREIGN KEY ("cabecera_logo_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v" ADD CONSTRAINT "_sitios_v_version_cabecera_logo_id_medios_id_fk" FOREIGN KEY ("version_cabecera_logo_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "sitios_cabecera_cabecera_logo_idx" ON "sitios" USING btree ("cabecera_logo_id");
  CREATE INDEX "_sitios_v_version_cabecera_version_cabecera_logo_idx" ON "_sitios_v" USING btree ("version_cabecera_logo_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
   ALTER TABLE "sitios_blocks_portada" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_galeria_fotos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_galeria" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_enlaces_enlaces" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_enlaces" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_cifras_cifras" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_cifras" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_propuestas_propuestas_incluye" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_propuestas_propuestas" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_propuestas" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_contenidos_piezas" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sitios_blocks_contenidos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_portada" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_galeria_fotos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_galeria" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_enlaces_enlaces" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_enlaces" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_cifras_cifras" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_cifras" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas_incluye" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_propuestas_propuestas" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_propuestas" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_contenidos_piezas" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_sitios_v_blocks_contenidos" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "sitios_blocks_portada" CASCADE;
  DROP TABLE "sitios_blocks_galeria_fotos" CASCADE;
  DROP TABLE "sitios_blocks_galeria" CASCADE;
  DROP TABLE "sitios_blocks_enlaces_enlaces" CASCADE;
  DROP TABLE "sitios_blocks_enlaces" CASCADE;
  DROP TABLE "sitios_blocks_cifras_cifras" CASCADE;
  DROP TABLE "sitios_blocks_cifras" CASCADE;
  DROP TABLE "sitios_blocks_propuestas_propuestas_incluye" CASCADE;
  DROP TABLE "sitios_blocks_propuestas_propuestas" CASCADE;
  DROP TABLE "sitios_blocks_propuestas" CASCADE;
  DROP TABLE "sitios_blocks_contenidos_piezas" CASCADE;
  DROP TABLE "sitios_blocks_contenidos" CASCADE;
  DROP TABLE "_sitios_v_blocks_portada" CASCADE;
  DROP TABLE "_sitios_v_blocks_galeria_fotos" CASCADE;
  DROP TABLE "_sitios_v_blocks_galeria" CASCADE;
  DROP TABLE "_sitios_v_blocks_enlaces_enlaces" CASCADE;
  DROP TABLE "_sitios_v_blocks_enlaces" CASCADE;
  DROP TABLE "_sitios_v_blocks_cifras_cifras" CASCADE;
  DROP TABLE "_sitios_v_blocks_cifras" CASCADE;
  DROP TABLE "_sitios_v_blocks_propuestas_propuestas_incluye" CASCADE;
  DROP TABLE "_sitios_v_blocks_propuestas_propuestas" CASCADE;
  DROP TABLE "_sitios_v_blocks_propuestas" CASCADE;
  DROP TABLE "_sitios_v_blocks_contenidos_piezas" CASCADE;
  DROP TABLE "_sitios_v_blocks_contenidos" CASCADE;
  ALTER TABLE "sitios" DROP CONSTRAINT "sitios_cabecera_logo_id_medios_id_fk";
  ALTER TABLE "_sitios_v" DROP CONSTRAINT "_sitios_v_version_cabecera_logo_id_medios_id_fk";

  DROP INDEX "sitios_cabecera_cabecera_logo_idx";
  DROP INDEX "_sitios_v_version_cabecera_version_cabecera_logo_idx";
  ALTER TABLE "sitios" DROP COLUMN "textos_de_precios_desde";
  ALTER TABLE "sitios" DROP COLUMN "textos_de_precios_a_consultar";
  ALTER TABLE "sitios" DROP COLUMN "cabecera_logo_id";
  ALTER TABLE "sitios" DROP COLUMN "generacion_nombre";
  ALTER TABLE "sitios" DROP COLUMN "generacion_marca";
  ALTER TABLE "_sitios_v" DROP COLUMN "version_textos_de_precios_desde";
  ALTER TABLE "_sitios_v" DROP COLUMN "version_textos_de_precios_a_consultar";
  ALTER TABLE "_sitios_v" DROP COLUMN "version_cabecera_logo_id";
  ALTER TABLE "_sitios_v" DROP COLUMN "version_generacion_nombre";
  ALTER TABLE "_sitios_v" DROP COLUMN "version_generacion_marca";
  DROP TYPE "public"."enum_sitios_blocks_portada_variante";
  DROP TYPE "public"."enum_sitios_blocks_galeria_variante";
  DROP TYPE "public"."enum_sitios_blocks_enlaces_variante";
  DROP TYPE "public"."enum_sitios_blocks_cifras_variante";
  DROP TYPE "public"."enum_sitios_blocks_propuestas_variante";
  DROP TYPE "public"."enum_sitios_blocks_contenidos_piezas_red";
  DROP TYPE "public"."enum_sitios_blocks_contenidos_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_portada_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_galeria_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_enlaces_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_cifras_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_propuestas_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_contenidos_piezas_red";
  DROP TYPE "public"."enum__sitios_v_blocks_contenidos_variante";`)
}
