import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * La colección `sitios` con sus borradores y versiones (`_sitios_v`), sus doce tipos de sección
 * (una tabla por tipo y por lista de adentro, también en las versiones) y los ajustes del sitio.
 * Solo agrega: el global `sitio-sabrina` y todo lo que ya había quedan como están, y una base con
 * contenido no cambia. Los valores de las claves del catálogo (`abierta` de las preguntas, la paleta
 * `sabrinaAlternativa`, el estilo `sin-animacion`) entran desde acá aunque el molde de Sabrina todavía
 * no los ofrezca: así los tipos enumerados no se migran dos veces (DP2).
 *
 * Generada con `payload migrate:create sitios` (Payload 3.93.0, Node 26), contra una base
 * `axs_verif_*` propia. Las sentencias quedaron como las generó el CLI. Cambios a mano: los tipos
 * se importan con `import type` y se quitaron los parámetros sin uso de `up()` y `down()`. El `down()`
 * generado no necesitó reordenarse: borra las tablas con CASCADE y después los tipos. Se probó
 * aplicando, revirtiendo y volviendo a aplicar.
 *
 * Nombres de la base. Payload llama a la tabla de cada bloque `sitios_blocks_<tipo>` y a la de sus
 * versiones `_sitios_v_blocks_<tipo>`, igual con `blockReferences` que con los bloques escritos en el
 * campo (los bloques de `config.blocks` se comparten: una tabla por tipo, no una por uso). Dos
 * nombres pasaban los 63 caracteres de Postgres, que corta los identificadores en silencio y puede
 * hacer chocar dos (el generador lo avisa con una advertencia, y los tipos enumerados lo rechazan):
 * - `dbName: "sitios_experiencias"` en el bloque `sabrinaExperiencias`: sus tablas son
 *   `sitios_experiencias`, `sitios_experiencias_experiencias` y `sitios_experiencias_tambien_organizo`,
 *   y las de las versiones `_sitios_experiencias_v`, `_sitios_experiencias_v_experiencias` y
 *   `_sitios_experiencias_v_tambien_organizo`.
 * - un solo tipo enumerado por lista de opciones que se repite (`enumName`): `enum_icono`,
 *   `enum_accion_destino`, `enum_accion_tipo`, `enum_accion_tipo_enlace` y `enum_accion_tipo_whatsapp`,
 *   en lugar de uno por cada botón (`enum__sitios_v_blocks_sabrina_hero_boton_principal_accion_destino`
 *   mide 66 caracteres).
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_icono" AS ENUM('arrow-right', 'briefcase', 'calendar-check', 'camera', 'chalkboard-simple', 'chat-circle-text', 'check-circle', 'coffee', 'confetti', 'envelope-simple', 'facebook-logo', 'flower', 'flower-lotus', 'gift', 'globe', 'hand-heart', 'handshake', 'heart', 'heart-straight', 'house', 'image', 'instagram-logo', 'lightbulb', 'link', 'linkedin-logo', 'map-pin', 'megaphone', 'microphone', 'music-notes', 'palette', 'phone', 'pinterest-logo', 'presentation-chart', 'quotes', 'rocket', 'smiley', 'sparkle', 'spotify-logo', 'star', 'storefront', 'sun', 'target', 'tiktok-logo', 'users', 'users-three', 'video-camera', 'whatsapp-logo', 'x-logo', 'youtube-logo');
  CREATE TYPE "public"."enum_sitios_blocks_faq_variante" AS ENUM('acordeon', 'abierta');
  CREATE TYPE "public"."enum_sitios_blocks_testimonios_variante" AS ENUM('destacadoYLista');
  CREATE TYPE "public"."enum_sitios_blocks_sobre_mi_variante" AS ENUM('fotoAlCostado');
  CREATE TYPE "public"."enum_sitios_blocks_contacto_variante" AS ENUM('formulario');
  CREATE TYPE "public"."enum_sitios_blocks_marcas_variante" AS ENUM('franja');
  CREATE TYPE "public"."enum_sitios_blocks_como_trabajo_variante" AS ENUM('pasos');
  CREATE TYPE "public"."enum_sitios_blocks_proposito_variante" AS ENUM('frase');
  CREATE TYPE "public"."enum_sitios_blocks_sabrina_hero_variante" AS ENUM('escenas');
  CREATE TYPE "public"."enum_accion_tipo" AS ENUM('whatsapp', 'enlace', 'seccion');
  CREATE TYPE "public"."enum_accion_destino" AS ENUM('faq', 'testimonios', 'sobreMi', 'contacto', 'marcas', 'comoTrabajo', 'proposito', 'sabrinaHero', 'sabrinaPilares', 'sabrinaExperiencias', 'sabrinaPack', 'sabrinaReels');
  CREATE TYPE "public"."enum_sitios_blocks_sabrina_pilares_pilares_lugar" AS ENUM('grande', 'compacto', 'banda');
  CREATE TYPE "public"."enum_sitios_blocks_sabrina_pilares_variante" AS ENUM('mosaico');
  CREATE TYPE "public"."enum_sitios_experiencias_variante" AS ENUM('galeria');
  CREATE TYPE "public"."enum_sitios_blocks_sabrina_pack_variante" AS ENUM('destacado');
  CREATE TYPE "public"."enum_accion_tipo_enlace" AS ENUM('enlace');
  CREATE TYPE "public"."enum_sitios_blocks_sabrina_reels_variante" AS ENUM('pasarela');
  CREATE TYPE "public"."enum_sitios_molde" AS ENUM('sabrina');
  CREATE TYPE "public"."enum_sitios_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa');
  CREATE TYPE "public"."enum_sitios_estilo_de_animacion" AS ENUM('suave', 'sin-animacion');
  CREATE TYPE "public"."enum_accion_tipo_whatsapp" AS ENUM('whatsapp');
  CREATE TYPE "public"."enum_sitios_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__sitios_v_blocks_faq_variante" AS ENUM('acordeon', 'abierta');
  CREATE TYPE "public"."enum__sitios_v_blocks_testimonios_variante" AS ENUM('destacadoYLista');
  CREATE TYPE "public"."enum__sitios_v_blocks_sobre_mi_variante" AS ENUM('fotoAlCostado');
  CREATE TYPE "public"."enum__sitios_v_blocks_contacto_variante" AS ENUM('formulario');
  CREATE TYPE "public"."enum__sitios_v_blocks_marcas_variante" AS ENUM('franja');
  CREATE TYPE "public"."enum__sitios_v_blocks_como_trabajo_variante" AS ENUM('pasos');
  CREATE TYPE "public"."enum__sitios_v_blocks_proposito_variante" AS ENUM('frase');
  CREATE TYPE "public"."enum__sitios_v_blocks_sabrina_hero_variante" AS ENUM('escenas');
  CREATE TYPE "public"."enum__sitios_v_blocks_sabrina_pilares_pilares_lugar" AS ENUM('grande', 'compacto', 'banda');
  CREATE TYPE "public"."enum__sitios_v_blocks_sabrina_pilares_variante" AS ENUM('mosaico');
  CREATE TYPE "public"."enum__sitios_experiencias_v_variante" AS ENUM('galeria');
  CREATE TYPE "public"."enum__sitios_v_blocks_sabrina_pack_variante" AS ENUM('destacado');
  CREATE TYPE "public"."enum__sitios_v_blocks_sabrina_reels_variante" AS ENUM('pasarela');
  CREATE TYPE "public"."enum__sitios_v_version_molde" AS ENUM('sabrina');
  CREATE TYPE "public"."enum__sitios_v_version_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa');
  CREATE TYPE "public"."enum__sitios_v_version_estilo_de_animacion" AS ENUM('suave', 'sin-animacion');
  CREATE TYPE "public"."enum__sitios_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "sitios_pie_enlaces" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"icono" "enum_icono",
  	"url" varchar
  );
  
  CREATE TABLE "sitios_blocks_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"pregunta" varchar,
  	"respuesta" varchar
  );
  
  CREATE TABLE "sitios_blocks_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_faq_variante" DEFAULT 'acordeon',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_testimonios_testimonios" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"cita" varchar,
  	"nombre" varchar,
  	"rol" varchar,
  	"destacado" boolean DEFAULT false
  );
  
  CREATE TABLE "sitios_blocks_testimonios" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_testimonios_variante" DEFAULT 'destacadoYLista',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_sobre_mi_parrafos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_blocks_sobre_mi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_sobre_mi_variante" DEFAULT 'fotoAlCostado',
  	"visible" boolean DEFAULT true,
  	"copete" varchar,
  	"titulo" varchar,
  	"imagen_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_contacto" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_contacto_variante" DEFAULT 'formulario',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"descripcion" varchar,
  	"formulario_etiqueta_nombre" varchar,
  	"formulario_etiqueta_contacto" varchar,
  	"formulario_etiqueta_mensaje" varchar,
  	"formulario_texto_del_boton" varchar,
  	"confirmacion_titulo" varchar,
  	"confirmacion_texto" varchar,
  	"confirmacion_texto_del_enlace" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_marcas_marcas" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_blocks_marcas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_marcas_variante" DEFAULT 'franja',
  	"visible" boolean DEFAULT true,
  	"copete" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_como_trabajo_pasos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"numero" varchar,
  	"titulo" varchar,
  	"descripcion" varchar
  );
  
  CREATE TABLE "sitios_blocks_como_trabajo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_como_trabajo_variante" DEFAULT 'pasos',
  	"visible" boolean DEFAULT true,
  	"copete" varchar,
  	"titulo" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_proposito" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_proposito_variante" DEFAULT 'frase',
  	"visible" boolean DEFAULT true,
  	"icono" "enum_icono",
  	"texto" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_sabrina_hero_escenas" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"etiqueta" varchar,
  	"titulo" varchar,
  	"copete" varchar,
  	"imagen_id" integer
  );
  
  CREATE TABLE "sitios_blocks_sabrina_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_sabrina_hero_variante" DEFAULT 'escenas',
  	"visible" boolean DEFAULT true,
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
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_sabrina_pilares_pilares" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icono" "enum_icono",
  	"titulo" varchar,
  	"descripcion" varchar,
  	"nota" varchar,
  	"lugar" "enum_sitios_blocks_sabrina_pilares_pilares_lugar" DEFAULT 'compacto'
  );
  
  CREATE TABLE "sitios_blocks_sabrina_pilares" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_sabrina_pilares_variante" DEFAULT 'mosaico',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"copete" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_experiencias_experiencias" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"descripcion" varchar,
  	"imagen_id" integer
  );
  
  CREATE TABLE "sitios_experiencias_tambien_organizo" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icono" "enum_icono",
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_experiencias" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_experiencias_variante" DEFAULT 'galeria',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"copete" varchar,
  	"titulo_tambien_organizo" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_sabrina_pack_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texto" varchar
  );
  
  CREATE TABLE "sitios_blocks_sabrina_pack" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_sabrina_pack_variante" DEFAULT 'destacado',
  	"visible" boolean DEFAULT true,
  	"etiqueta" varchar,
  	"titulo" varchar,
  	"descripcion" varchar,
  	"cita" varchar,
  	"imagen_id" integer,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios_blocks_sabrina_reels_reels" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"descripcion" varchar,
  	"video_id" integer,
  	"imagen_id" integer,
  	"accion_tipo" "enum_accion_tipo_enlace",
  	"accion_url" varchar
  );
  
  CREATE TABLE "sitios_blocks_sabrina_reels" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"variante" "enum_sitios_blocks_sabrina_reels_variante" DEFAULT 'pasarela',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"copete" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "sitios" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"clienta_id" integer,
  	"molde" "enum_sitios_molde",
  	"nombre" varchar,
  	"paleta" "enum_sitios_paleta",
  	"estilo_de_animacion" "enum_sitios_estilo_de_animacion" DEFAULT 'suave',
  	"bandera_texto" varchar,
  	"bandera_accion_tipo" "enum_accion_tipo",
  	"bandera_accion_mensaje" varchar,
  	"bandera_accion_url" varchar,
  	"bandera_accion_destino" "enum_accion_destino",
  	"bandera_vence_el" timestamp(3) with time zone,
  	"seo_titulo" varchar,
  	"seo_descripcion" varchar,
  	"seo_descripcion_al_compartir" varchar,
  	"seo_imagen_id" integer,
  	"cabecera_boton_texto" varchar,
  	"cabecera_boton_accion_tipo" "enum_accion_tipo",
  	"cabecera_boton_accion_mensaje" varchar,
  	"cabecera_boton_accion_url" varchar,
  	"cabecera_boton_accion_destino" "enum_accion_destino",
  	"pie_nombre" varchar,
  	"pie_descripcion" varchar,
  	"pie_nota" varchar,
  	"datos_de_contacto_whatsapp" varchar,
  	"datos_de_contacto_ubicacion" varchar,
  	"datos_de_contacto_localidad" varchar,
  	"datos_de_contacto_codigo_de_pais" varchar,
  	"boton_flotante_accion_tipo" "enum_accion_tipo_whatsapp" DEFAULT 'whatsapp',
  	"boton_flotante_accion_mensaje" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_sitios_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_sitios_v_version_pie_enlaces" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"icono" "enum_icono",
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"pregunta" varchar,
  	"respuesta" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_faq_variante" DEFAULT 'acordeon',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_testimonios_testimonios" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"cita" varchar,
  	"nombre" varchar,
  	"rol" varchar,
  	"destacado" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_testimonios" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_testimonios_variante" DEFAULT 'destacadoYLista',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sobre_mi_parrafos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sobre_mi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_sobre_mi_variante" DEFAULT 'fotoAlCostado',
  	"visible" boolean DEFAULT true,
  	"copete" varchar,
  	"titulo" varchar,
  	"imagen_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_contacto" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_contacto_variante" DEFAULT 'formulario',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"descripcion" varchar,
  	"formulario_etiqueta_nombre" varchar,
  	"formulario_etiqueta_contacto" varchar,
  	"formulario_etiqueta_mensaje" varchar,
  	"formulario_texto_del_boton" varchar,
  	"confirmacion_titulo" varchar,
  	"confirmacion_texto" varchar,
  	"confirmacion_texto_del_enlace" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_marcas_marcas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_marcas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_marcas_variante" DEFAULT 'franja',
  	"visible" boolean DEFAULT true,
  	"copete" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_como_trabajo_pasos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"numero" varchar,
  	"titulo" varchar,
  	"descripcion" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_como_trabajo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_como_trabajo_variante" DEFAULT 'pasos',
  	"visible" boolean DEFAULT true,
  	"copete" varchar,
  	"titulo" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_proposito" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_proposito_variante" DEFAULT 'frase',
  	"visible" boolean DEFAULT true,
  	"icono" "enum_icono",
  	"texto" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sabrina_hero_escenas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"etiqueta" varchar,
  	"titulo" varchar,
  	"copete" varchar,
  	"imagen_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sabrina_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_sabrina_hero_variante" DEFAULT 'escenas',
  	"visible" boolean DEFAULT true,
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
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sabrina_pilares_pilares" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icono" "enum_icono",
  	"titulo" varchar,
  	"descripcion" varchar,
  	"nota" varchar,
  	"lugar" "enum__sitios_v_blocks_sabrina_pilares_pilares_lugar" DEFAULT 'compacto',
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sabrina_pilares" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_sabrina_pilares_variante" DEFAULT 'mosaico',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"copete" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_experiencias_v_experiencias" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"descripcion" varchar,
  	"imagen_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_experiencias_v_tambien_organizo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icono" "enum_icono",
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_experiencias_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_experiencias_v_variante" DEFAULT 'galeria',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"copete" varchar,
  	"titulo_tambien_organizo" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sabrina_pack_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texto" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sabrina_pack" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_sabrina_pack_variante" DEFAULT 'destacado',
  	"visible" boolean DEFAULT true,
  	"etiqueta" varchar,
  	"titulo" varchar,
  	"descripcion" varchar,
  	"cita" varchar,
  	"imagen_id" integer,
  	"boton_texto" varchar,
  	"boton_accion_tipo" "enum_accion_tipo",
  	"boton_accion_mensaje" varchar,
  	"boton_accion_url" varchar,
  	"boton_accion_destino" "enum_accion_destino",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sabrina_reels_reels" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"descripcion" varchar,
  	"video_id" integer,
  	"imagen_id" integer,
  	"accion_tipo" "enum_accion_tipo_enlace",
  	"accion_url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sitios_v_blocks_sabrina_reels" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"variante" "enum__sitios_v_blocks_sabrina_reels_variante" DEFAULT 'pasarela',
  	"visible" boolean DEFAULT true,
  	"titulo" varchar,
  	"copete" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_sitios_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_clienta_id" integer,
  	"version_molde" "enum__sitios_v_version_molde",
  	"version_nombre" varchar,
  	"version_paleta" "enum__sitios_v_version_paleta",
  	"version_estilo_de_animacion" "enum__sitios_v_version_estilo_de_animacion" DEFAULT 'suave',
  	"version_bandera_texto" varchar,
  	"version_bandera_accion_tipo" "enum_accion_tipo",
  	"version_bandera_accion_mensaje" varchar,
  	"version_bandera_accion_url" varchar,
  	"version_bandera_accion_destino" "enum_accion_destino",
  	"version_bandera_vence_el" timestamp(3) with time zone,
  	"version_seo_titulo" varchar,
  	"version_seo_descripcion" varchar,
  	"version_seo_descripcion_al_compartir" varchar,
  	"version_seo_imagen_id" integer,
  	"version_cabecera_boton_texto" varchar,
  	"version_cabecera_boton_accion_tipo" "enum_accion_tipo",
  	"version_cabecera_boton_accion_mensaje" varchar,
  	"version_cabecera_boton_accion_url" varchar,
  	"version_cabecera_boton_accion_destino" "enum_accion_destino",
  	"version_pie_nombre" varchar,
  	"version_pie_descripcion" varchar,
  	"version_pie_nota" varchar,
  	"version_datos_de_contacto_whatsapp" varchar,
  	"version_datos_de_contacto_ubicacion" varchar,
  	"version_datos_de_contacto_localidad" varchar,
  	"version_datos_de_contacto_codigo_de_pais" varchar,
  	"version_boton_flotante_accion_tipo" "enum_accion_tipo_whatsapp" DEFAULT 'whatsapp',
  	"version_boton_flotante_accion_mensaje" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__sitios_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "sitios_pie_enlaces" ADD CONSTRAINT "sitios_pie_enlaces_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_faq_items" ADD CONSTRAINT "sitios_blocks_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_faq" ADD CONSTRAINT "sitios_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_testimonios_testimonios" ADD CONSTRAINT "sitios_blocks_testimonios_testimonios_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_testimonios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_testimonios" ADD CONSTRAINT "sitios_blocks_testimonios_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sobre_mi_parrafos" ADD CONSTRAINT "sitios_blocks_sobre_mi_parrafos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_sobre_mi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sobre_mi" ADD CONSTRAINT "sitios_blocks_sobre_mi_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sobre_mi" ADD CONSTRAINT "sitios_blocks_sobre_mi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_contacto" ADD CONSTRAINT "sitios_blocks_contacto_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_marcas_marcas" ADD CONSTRAINT "sitios_blocks_marcas_marcas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_marcas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_marcas" ADD CONSTRAINT "sitios_blocks_marcas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_como_trabajo_pasos" ADD CONSTRAINT "sitios_blocks_como_trabajo_pasos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_como_trabajo"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_como_trabajo" ADD CONSTRAINT "sitios_blocks_como_trabajo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_proposito" ADD CONSTRAINT "sitios_blocks_proposito_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_hero_escenas" ADD CONSTRAINT "sitios_blocks_sabrina_hero_escenas_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_hero_escenas" ADD CONSTRAINT "sitios_blocks_sabrina_hero_escenas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_sabrina_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_hero" ADD CONSTRAINT "sitios_blocks_sabrina_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_pilares_pilares" ADD CONSTRAINT "sitios_blocks_sabrina_pilares_pilares_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_sabrina_pilares"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_pilares" ADD CONSTRAINT "sitios_blocks_sabrina_pilares_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_experiencias_experiencias" ADD CONSTRAINT "sitios_experiencias_experiencias_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_experiencias_experiencias" ADD CONSTRAINT "sitios_experiencias_experiencias_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_experiencias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_experiencias_tambien_organizo" ADD CONSTRAINT "sitios_experiencias_tambien_organizo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_experiencias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_experiencias" ADD CONSTRAINT "sitios_experiencias_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_pack_incluye" ADD CONSTRAINT "sitios_blocks_sabrina_pack_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_sabrina_pack"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_pack" ADD CONSTRAINT "sitios_blocks_sabrina_pack_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_pack" ADD CONSTRAINT "sitios_blocks_sabrina_pack_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_reels_reels" ADD CONSTRAINT "sitios_blocks_sabrina_reels_reels_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_reels_reels" ADD CONSTRAINT "sitios_blocks_sabrina_reels_reels_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_reels_reels" ADD CONSTRAINT "sitios_blocks_sabrina_reels_reels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios_blocks_sabrina_reels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios_blocks_sabrina_reels" ADD CONSTRAINT "sitios_blocks_sabrina_reels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sitios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sitios" ADD CONSTRAINT "sitios_clienta_id_clientas_id_fk" FOREIGN KEY ("clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sitios" ADD CONSTRAINT "sitios_seo_imagen_id_medios_id_fk" FOREIGN KEY ("seo_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_version_pie_enlaces" ADD CONSTRAINT "_sitios_v_version_pie_enlaces_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_faq_items" ADD CONSTRAINT "_sitios_v_blocks_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_faq" ADD CONSTRAINT "_sitios_v_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_testimonios_testimonios" ADD CONSTRAINT "_sitios_v_blocks_testimonios_testimonios_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_testimonios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_testimonios" ADD CONSTRAINT "_sitios_v_blocks_testimonios_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sobre_mi_parrafos" ADD CONSTRAINT "_sitios_v_blocks_sobre_mi_parrafos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_sobre_mi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sobre_mi" ADD CONSTRAINT "_sitios_v_blocks_sobre_mi_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sobre_mi" ADD CONSTRAINT "_sitios_v_blocks_sobre_mi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_contacto" ADD CONSTRAINT "_sitios_v_blocks_contacto_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_marcas_marcas" ADD CONSTRAINT "_sitios_v_blocks_marcas_marcas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_marcas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_marcas" ADD CONSTRAINT "_sitios_v_blocks_marcas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_como_trabajo_pasos" ADD CONSTRAINT "_sitios_v_blocks_como_trabajo_pasos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_como_trabajo"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_como_trabajo" ADD CONSTRAINT "_sitios_v_blocks_como_trabajo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_proposito" ADD CONSTRAINT "_sitios_v_blocks_proposito_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero_escenas" ADD CONSTRAINT "_sitios_v_blocks_sabrina_hero_escenas_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero_escenas" ADD CONSTRAINT "_sitios_v_blocks_sabrina_hero_escenas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_sabrina_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ADD CONSTRAINT "_sitios_v_blocks_sabrina_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_pilares_pilares" ADD CONSTRAINT "_sitios_v_blocks_sabrina_pilares_pilares_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_sabrina_pilares"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_pilares" ADD CONSTRAINT "_sitios_v_blocks_sabrina_pilares_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_experiencias_v_experiencias" ADD CONSTRAINT "_sitios_experiencias_v_experiencias_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_experiencias_v_experiencias" ADD CONSTRAINT "_sitios_experiencias_v_experiencias_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_experiencias_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_experiencias_v_tambien_organizo" ADD CONSTRAINT "_sitios_experiencias_v_tambien_organizo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_experiencias_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_experiencias_v" ADD CONSTRAINT "_sitios_experiencias_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_pack_incluye" ADD CONSTRAINT "_sitios_v_blocks_sabrina_pack_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_sabrina_pack"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ADD CONSTRAINT "_sitios_v_blocks_sabrina_pack_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ADD CONSTRAINT "_sitios_v_blocks_sabrina_pack_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_reels_reels" ADD CONSTRAINT "_sitios_v_blocks_sabrina_reels_reels_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_reels_reels" ADD CONSTRAINT "_sitios_v_blocks_sabrina_reels_reels_imagen_id_medios_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_reels_reels" ADD CONSTRAINT "_sitios_v_blocks_sabrina_reels_reels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v_blocks_sabrina_reels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v_blocks_sabrina_reels" ADD CONSTRAINT "_sitios_v_blocks_sabrina_reels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sitios_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sitios_v" ADD CONSTRAINT "_sitios_v_parent_id_sitios_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."sitios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v" ADD CONSTRAINT "_sitios_v_version_clienta_id_clientas_id_fk" FOREIGN KEY ("version_clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sitios_v" ADD CONSTRAINT "_sitios_v_version_seo_imagen_id_medios_id_fk" FOREIGN KEY ("version_seo_imagen_id") REFERENCES "public"."medios"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "sitios_pie_enlaces_order_idx" ON "sitios_pie_enlaces" USING btree ("_order");
  CREATE INDEX "sitios_pie_enlaces_parent_id_idx" ON "sitios_pie_enlaces" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_faq_items_order_idx" ON "sitios_blocks_faq_items" USING btree ("_order");
  CREATE INDEX "sitios_blocks_faq_items_parent_id_idx" ON "sitios_blocks_faq_items" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_faq_order_idx" ON "sitios_blocks_faq" USING btree ("_order");
  CREATE INDEX "sitios_blocks_faq_parent_id_idx" ON "sitios_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_faq_path_idx" ON "sitios_blocks_faq" USING btree ("_path");
  CREATE INDEX "sitios_blocks_testimonios_testimonios_order_idx" ON "sitios_blocks_testimonios_testimonios" USING btree ("_order");
  CREATE INDEX "sitios_blocks_testimonios_testimonios_parent_id_idx" ON "sitios_blocks_testimonios_testimonios" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_testimonios_order_idx" ON "sitios_blocks_testimonios" USING btree ("_order");
  CREATE INDEX "sitios_blocks_testimonios_parent_id_idx" ON "sitios_blocks_testimonios" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_testimonios_path_idx" ON "sitios_blocks_testimonios" USING btree ("_path");
  CREATE INDEX "sitios_blocks_sobre_mi_parrafos_order_idx" ON "sitios_blocks_sobre_mi_parrafos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sobre_mi_parrafos_parent_id_idx" ON "sitios_blocks_sobre_mi_parrafos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sobre_mi_order_idx" ON "sitios_blocks_sobre_mi" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sobre_mi_parent_id_idx" ON "sitios_blocks_sobre_mi" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sobre_mi_path_idx" ON "sitios_blocks_sobre_mi" USING btree ("_path");
  CREATE INDEX "sitios_blocks_sobre_mi_imagen_idx" ON "sitios_blocks_sobre_mi" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_contacto_order_idx" ON "sitios_blocks_contacto" USING btree ("_order");
  CREATE INDEX "sitios_blocks_contacto_parent_id_idx" ON "sitios_blocks_contacto" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_contacto_path_idx" ON "sitios_blocks_contacto" USING btree ("_path");
  CREATE INDEX "sitios_blocks_marcas_marcas_order_idx" ON "sitios_blocks_marcas_marcas" USING btree ("_order");
  CREATE INDEX "sitios_blocks_marcas_marcas_parent_id_idx" ON "sitios_blocks_marcas_marcas" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_marcas_order_idx" ON "sitios_blocks_marcas" USING btree ("_order");
  CREATE INDEX "sitios_blocks_marcas_parent_id_idx" ON "sitios_blocks_marcas" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_marcas_path_idx" ON "sitios_blocks_marcas" USING btree ("_path");
  CREATE INDEX "sitios_blocks_como_trabajo_pasos_order_idx" ON "sitios_blocks_como_trabajo_pasos" USING btree ("_order");
  CREATE INDEX "sitios_blocks_como_trabajo_pasos_parent_id_idx" ON "sitios_blocks_como_trabajo_pasos" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_como_trabajo_order_idx" ON "sitios_blocks_como_trabajo" USING btree ("_order");
  CREATE INDEX "sitios_blocks_como_trabajo_parent_id_idx" ON "sitios_blocks_como_trabajo" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_como_trabajo_path_idx" ON "sitios_blocks_como_trabajo" USING btree ("_path");
  CREATE INDEX "sitios_blocks_proposito_order_idx" ON "sitios_blocks_proposito" USING btree ("_order");
  CREATE INDEX "sitios_blocks_proposito_parent_id_idx" ON "sitios_blocks_proposito" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_proposito_path_idx" ON "sitios_blocks_proposito" USING btree ("_path");
  CREATE INDEX "sitios_blocks_sabrina_hero_escenas_order_idx" ON "sitios_blocks_sabrina_hero_escenas" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sabrina_hero_escenas_parent_id_idx" ON "sitios_blocks_sabrina_hero_escenas" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sabrina_hero_escenas_imagen_idx" ON "sitios_blocks_sabrina_hero_escenas" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_sabrina_hero_order_idx" ON "sitios_blocks_sabrina_hero" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sabrina_hero_parent_id_idx" ON "sitios_blocks_sabrina_hero" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sabrina_hero_path_idx" ON "sitios_blocks_sabrina_hero" USING btree ("_path");
  CREATE INDEX "sitios_blocks_sabrina_pilares_pilares_order_idx" ON "sitios_blocks_sabrina_pilares_pilares" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sabrina_pilares_pilares_parent_id_idx" ON "sitios_blocks_sabrina_pilares_pilares" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sabrina_pilares_order_idx" ON "sitios_blocks_sabrina_pilares" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sabrina_pilares_parent_id_idx" ON "sitios_blocks_sabrina_pilares" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sabrina_pilares_path_idx" ON "sitios_blocks_sabrina_pilares" USING btree ("_path");
  CREATE INDEX "sitios_experiencias_experiencias_order_idx" ON "sitios_experiencias_experiencias" USING btree ("_order");
  CREATE INDEX "sitios_experiencias_experiencias_parent_id_idx" ON "sitios_experiencias_experiencias" USING btree ("_parent_id");
  CREATE INDEX "sitios_experiencias_experiencias_imagen_idx" ON "sitios_experiencias_experiencias" USING btree ("imagen_id");
  CREATE INDEX "sitios_experiencias_tambien_organizo_order_idx" ON "sitios_experiencias_tambien_organizo" USING btree ("_order");
  CREATE INDEX "sitios_experiencias_tambien_organizo_parent_id_idx" ON "sitios_experiencias_tambien_organizo" USING btree ("_parent_id");
  CREATE INDEX "sitios_experiencias_order_idx" ON "sitios_experiencias" USING btree ("_order");
  CREATE INDEX "sitios_experiencias_parent_id_idx" ON "sitios_experiencias" USING btree ("_parent_id");
  CREATE INDEX "sitios_experiencias_path_idx" ON "sitios_experiencias" USING btree ("_path");
  CREATE INDEX "sitios_blocks_sabrina_pack_incluye_order_idx" ON "sitios_blocks_sabrina_pack_incluye" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sabrina_pack_incluye_parent_id_idx" ON "sitios_blocks_sabrina_pack_incluye" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sabrina_pack_order_idx" ON "sitios_blocks_sabrina_pack" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sabrina_pack_parent_id_idx" ON "sitios_blocks_sabrina_pack" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sabrina_pack_path_idx" ON "sitios_blocks_sabrina_pack" USING btree ("_path");
  CREATE INDEX "sitios_blocks_sabrina_pack_imagen_idx" ON "sitios_blocks_sabrina_pack" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_sabrina_reels_reels_order_idx" ON "sitios_blocks_sabrina_reels_reels" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sabrina_reels_reels_parent_id_idx" ON "sitios_blocks_sabrina_reels_reels" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sabrina_reels_reels_video_idx" ON "sitios_blocks_sabrina_reels_reels" USING btree ("video_id");
  CREATE INDEX "sitios_blocks_sabrina_reels_reels_imagen_idx" ON "sitios_blocks_sabrina_reels_reels" USING btree ("imagen_id");
  CREATE INDEX "sitios_blocks_sabrina_reels_order_idx" ON "sitios_blocks_sabrina_reels" USING btree ("_order");
  CREATE INDEX "sitios_blocks_sabrina_reels_parent_id_idx" ON "sitios_blocks_sabrina_reels" USING btree ("_parent_id");
  CREATE INDEX "sitios_blocks_sabrina_reels_path_idx" ON "sitios_blocks_sabrina_reels" USING btree ("_path");
  CREATE UNIQUE INDEX "sitios_clienta_idx" ON "sitios" USING btree ("clienta_id");
  CREATE INDEX "sitios_seo_seo_imagen_idx" ON "sitios" USING btree ("seo_imagen_id");
  CREATE INDEX "sitios_updated_at_idx" ON "sitios" USING btree ("updated_at");
  CREATE INDEX "sitios_created_at_idx" ON "sitios" USING btree ("created_at");
  CREATE INDEX "sitios__status_idx" ON "sitios" USING btree ("_status");
  CREATE INDEX "_sitios_v_version_pie_enlaces_order_idx" ON "_sitios_v_version_pie_enlaces" USING btree ("_order");
  CREATE INDEX "_sitios_v_version_pie_enlaces_parent_id_idx" ON "_sitios_v_version_pie_enlaces" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_faq_items_order_idx" ON "_sitios_v_blocks_faq_items" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_faq_items_parent_id_idx" ON "_sitios_v_blocks_faq_items" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_faq_order_idx" ON "_sitios_v_blocks_faq" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_faq_parent_id_idx" ON "_sitios_v_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_faq_path_idx" ON "_sitios_v_blocks_faq" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_testimonios_testimonios_order_idx" ON "_sitios_v_blocks_testimonios_testimonios" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_testimonios_testimonios_parent_id_idx" ON "_sitios_v_blocks_testimonios_testimonios" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_testimonios_order_idx" ON "_sitios_v_blocks_testimonios" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_testimonios_parent_id_idx" ON "_sitios_v_blocks_testimonios" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_testimonios_path_idx" ON "_sitios_v_blocks_testimonios" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_sobre_mi_parrafos_order_idx" ON "_sitios_v_blocks_sobre_mi_parrafos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sobre_mi_parrafos_parent_id_idx" ON "_sitios_v_blocks_sobre_mi_parrafos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sobre_mi_order_idx" ON "_sitios_v_blocks_sobre_mi" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sobre_mi_parent_id_idx" ON "_sitios_v_blocks_sobre_mi" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sobre_mi_path_idx" ON "_sitios_v_blocks_sobre_mi" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_sobre_mi_imagen_idx" ON "_sitios_v_blocks_sobre_mi" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_contacto_order_idx" ON "_sitios_v_blocks_contacto" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_contacto_parent_id_idx" ON "_sitios_v_blocks_contacto" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_contacto_path_idx" ON "_sitios_v_blocks_contacto" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_marcas_marcas_order_idx" ON "_sitios_v_blocks_marcas_marcas" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_marcas_marcas_parent_id_idx" ON "_sitios_v_blocks_marcas_marcas" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_marcas_order_idx" ON "_sitios_v_blocks_marcas" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_marcas_parent_id_idx" ON "_sitios_v_blocks_marcas" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_marcas_path_idx" ON "_sitios_v_blocks_marcas" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_como_trabajo_pasos_order_idx" ON "_sitios_v_blocks_como_trabajo_pasos" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_como_trabajo_pasos_parent_id_idx" ON "_sitios_v_blocks_como_trabajo_pasos" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_como_trabajo_order_idx" ON "_sitios_v_blocks_como_trabajo" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_como_trabajo_parent_id_idx" ON "_sitios_v_blocks_como_trabajo" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_como_trabajo_path_idx" ON "_sitios_v_blocks_como_trabajo" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_proposito_order_idx" ON "_sitios_v_blocks_proposito" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_proposito_parent_id_idx" ON "_sitios_v_blocks_proposito" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_proposito_path_idx" ON "_sitios_v_blocks_proposito" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_sabrina_hero_escenas_order_idx" ON "_sitios_v_blocks_sabrina_hero_escenas" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sabrina_hero_escenas_parent_id_idx" ON "_sitios_v_blocks_sabrina_hero_escenas" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_hero_escenas_imagen_idx" ON "_sitios_v_blocks_sabrina_hero_escenas" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_hero_order_idx" ON "_sitios_v_blocks_sabrina_hero" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sabrina_hero_parent_id_idx" ON "_sitios_v_blocks_sabrina_hero" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_hero_path_idx" ON "_sitios_v_blocks_sabrina_hero" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_sabrina_pilares_pilares_order_idx" ON "_sitios_v_blocks_sabrina_pilares_pilares" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sabrina_pilares_pilares_parent_id_idx" ON "_sitios_v_blocks_sabrina_pilares_pilares" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_pilares_order_idx" ON "_sitios_v_blocks_sabrina_pilares" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sabrina_pilares_parent_id_idx" ON "_sitios_v_blocks_sabrina_pilares" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_pilares_path_idx" ON "_sitios_v_blocks_sabrina_pilares" USING btree ("_path");
  CREATE INDEX "_sitios_experiencias_v_experiencias_order_idx" ON "_sitios_experiencias_v_experiencias" USING btree ("_order");
  CREATE INDEX "_sitios_experiencias_v_experiencias_parent_id_idx" ON "_sitios_experiencias_v_experiencias" USING btree ("_parent_id");
  CREATE INDEX "_sitios_experiencias_v_experiencias_imagen_idx" ON "_sitios_experiencias_v_experiencias" USING btree ("imagen_id");
  CREATE INDEX "_sitios_experiencias_v_tambien_organizo_order_idx" ON "_sitios_experiencias_v_tambien_organizo" USING btree ("_order");
  CREATE INDEX "_sitios_experiencias_v_tambien_organizo_parent_id_idx" ON "_sitios_experiencias_v_tambien_organizo" USING btree ("_parent_id");
  CREATE INDEX "_sitios_experiencias_v_order_idx" ON "_sitios_experiencias_v" USING btree ("_order");
  CREATE INDEX "_sitios_experiencias_v_parent_id_idx" ON "_sitios_experiencias_v" USING btree ("_parent_id");
  CREATE INDEX "_sitios_experiencias_v_path_idx" ON "_sitios_experiencias_v" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_sabrina_pack_incluye_order_idx" ON "_sitios_v_blocks_sabrina_pack_incluye" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sabrina_pack_incluye_parent_id_idx" ON "_sitios_v_blocks_sabrina_pack_incluye" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_pack_order_idx" ON "_sitios_v_blocks_sabrina_pack" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sabrina_pack_parent_id_idx" ON "_sitios_v_blocks_sabrina_pack" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_pack_path_idx" ON "_sitios_v_blocks_sabrina_pack" USING btree ("_path");
  CREATE INDEX "_sitios_v_blocks_sabrina_pack_imagen_idx" ON "_sitios_v_blocks_sabrina_pack" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_reels_reels_order_idx" ON "_sitios_v_blocks_sabrina_reels_reels" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sabrina_reels_reels_parent_id_idx" ON "_sitios_v_blocks_sabrina_reels_reels" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_reels_reels_video_idx" ON "_sitios_v_blocks_sabrina_reels_reels" USING btree ("video_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_reels_reels_imagen_idx" ON "_sitios_v_blocks_sabrina_reels_reels" USING btree ("imagen_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_reels_order_idx" ON "_sitios_v_blocks_sabrina_reels" USING btree ("_order");
  CREATE INDEX "_sitios_v_blocks_sabrina_reels_parent_id_idx" ON "_sitios_v_blocks_sabrina_reels" USING btree ("_parent_id");
  CREATE INDEX "_sitios_v_blocks_sabrina_reels_path_idx" ON "_sitios_v_blocks_sabrina_reels" USING btree ("_path");
  CREATE INDEX "_sitios_v_parent_idx" ON "_sitios_v" USING btree ("parent_id");
  CREATE INDEX "_sitios_v_version_version_clienta_idx" ON "_sitios_v" USING btree ("version_clienta_id");
  CREATE INDEX "_sitios_v_version_seo_version_seo_imagen_idx" ON "_sitios_v" USING btree ("version_seo_imagen_id");
  CREATE INDEX "_sitios_v_version_version_updated_at_idx" ON "_sitios_v" USING btree ("version_updated_at");
  CREATE INDEX "_sitios_v_version_version_created_at_idx" ON "_sitios_v" USING btree ("version_created_at");
  CREATE INDEX "_sitios_v_version_version__status_idx" ON "_sitios_v" USING btree ("version__status");
  CREATE INDEX "_sitios_v_created_at_idx" ON "_sitios_v" USING btree ("created_at");
  CREATE INDEX "_sitios_v_updated_at_idx" ON "_sitios_v" USING btree ("updated_at");
  CREATE INDEX "_sitios_v_latest_idx" ON "_sitios_v" USING btree ("latest");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "sitios_pie_enlaces" CASCADE;
  DROP TABLE "sitios_blocks_faq_items" CASCADE;
  DROP TABLE "sitios_blocks_faq" CASCADE;
  DROP TABLE "sitios_blocks_testimonios_testimonios" CASCADE;
  DROP TABLE "sitios_blocks_testimonios" CASCADE;
  DROP TABLE "sitios_blocks_sobre_mi_parrafos" CASCADE;
  DROP TABLE "sitios_blocks_sobre_mi" CASCADE;
  DROP TABLE "sitios_blocks_contacto" CASCADE;
  DROP TABLE "sitios_blocks_marcas_marcas" CASCADE;
  DROP TABLE "sitios_blocks_marcas" CASCADE;
  DROP TABLE "sitios_blocks_como_trabajo_pasos" CASCADE;
  DROP TABLE "sitios_blocks_como_trabajo" CASCADE;
  DROP TABLE "sitios_blocks_proposito" CASCADE;
  DROP TABLE "sitios_blocks_sabrina_hero_escenas" CASCADE;
  DROP TABLE "sitios_blocks_sabrina_hero" CASCADE;
  DROP TABLE "sitios_blocks_sabrina_pilares_pilares" CASCADE;
  DROP TABLE "sitios_blocks_sabrina_pilares" CASCADE;
  DROP TABLE "sitios_experiencias_experiencias" CASCADE;
  DROP TABLE "sitios_experiencias_tambien_organizo" CASCADE;
  DROP TABLE "sitios_experiencias" CASCADE;
  DROP TABLE "sitios_blocks_sabrina_pack_incluye" CASCADE;
  DROP TABLE "sitios_blocks_sabrina_pack" CASCADE;
  DROP TABLE "sitios_blocks_sabrina_reels_reels" CASCADE;
  DROP TABLE "sitios_blocks_sabrina_reels" CASCADE;
  DROP TABLE "sitios" CASCADE;
  DROP TABLE "_sitios_v_version_pie_enlaces" CASCADE;
  DROP TABLE "_sitios_v_blocks_faq_items" CASCADE;
  DROP TABLE "_sitios_v_blocks_faq" CASCADE;
  DROP TABLE "_sitios_v_blocks_testimonios_testimonios" CASCADE;
  DROP TABLE "_sitios_v_blocks_testimonios" CASCADE;
  DROP TABLE "_sitios_v_blocks_sobre_mi_parrafos" CASCADE;
  DROP TABLE "_sitios_v_blocks_sobre_mi" CASCADE;
  DROP TABLE "_sitios_v_blocks_contacto" CASCADE;
  DROP TABLE "_sitios_v_blocks_marcas_marcas" CASCADE;
  DROP TABLE "_sitios_v_blocks_marcas" CASCADE;
  DROP TABLE "_sitios_v_blocks_como_trabajo_pasos" CASCADE;
  DROP TABLE "_sitios_v_blocks_como_trabajo" CASCADE;
  DROP TABLE "_sitios_v_blocks_proposito" CASCADE;
  DROP TABLE "_sitios_v_blocks_sabrina_hero_escenas" CASCADE;
  DROP TABLE "_sitios_v_blocks_sabrina_hero" CASCADE;
  DROP TABLE "_sitios_v_blocks_sabrina_pilares_pilares" CASCADE;
  DROP TABLE "_sitios_v_blocks_sabrina_pilares" CASCADE;
  DROP TABLE "_sitios_experiencias_v_experiencias" CASCADE;
  DROP TABLE "_sitios_experiencias_v_tambien_organizo" CASCADE;
  DROP TABLE "_sitios_experiencias_v" CASCADE;
  DROP TABLE "_sitios_v_blocks_sabrina_pack_incluye" CASCADE;
  DROP TABLE "_sitios_v_blocks_sabrina_pack" CASCADE;
  DROP TABLE "_sitios_v_blocks_sabrina_reels_reels" CASCADE;
  DROP TABLE "_sitios_v_blocks_sabrina_reels" CASCADE;
  DROP TABLE "_sitios_v" CASCADE;
  DROP TYPE "public"."enum_icono";
  DROP TYPE "public"."enum_sitios_blocks_faq_variante";
  DROP TYPE "public"."enum_sitios_blocks_testimonios_variante";
  DROP TYPE "public"."enum_sitios_blocks_sobre_mi_variante";
  DROP TYPE "public"."enum_sitios_blocks_contacto_variante";
  DROP TYPE "public"."enum_sitios_blocks_marcas_variante";
  DROP TYPE "public"."enum_sitios_blocks_como_trabajo_variante";
  DROP TYPE "public"."enum_sitios_blocks_proposito_variante";
  DROP TYPE "public"."enum_sitios_blocks_sabrina_hero_variante";
  DROP TYPE "public"."enum_accion_tipo";
  DROP TYPE "public"."enum_accion_destino";
  DROP TYPE "public"."enum_sitios_blocks_sabrina_pilares_pilares_lugar";
  DROP TYPE "public"."enum_sitios_blocks_sabrina_pilares_variante";
  DROP TYPE "public"."enum_sitios_experiencias_variante";
  DROP TYPE "public"."enum_sitios_blocks_sabrina_pack_variante";
  DROP TYPE "public"."enum_accion_tipo_enlace";
  DROP TYPE "public"."enum_sitios_blocks_sabrina_reels_variante";
  DROP TYPE "public"."enum_sitios_molde";
  DROP TYPE "public"."enum_sitios_paleta";
  DROP TYPE "public"."enum_sitios_estilo_de_animacion";
  DROP TYPE "public"."enum_accion_tipo_whatsapp";
  DROP TYPE "public"."enum_sitios_status";
  DROP TYPE "public"."enum__sitios_v_blocks_faq_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_testimonios_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_sobre_mi_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_contacto_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_marcas_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_como_trabajo_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_proposito_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_sabrina_hero_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_sabrina_pilares_pilares_lugar";
  DROP TYPE "public"."enum__sitios_v_blocks_sabrina_pilares_variante";
  DROP TYPE "public"."enum__sitios_experiencias_v_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_sabrina_pack_variante";
  DROP TYPE "public"."enum__sitios_v_blocks_sabrina_reels_variante";
  DROP TYPE "public"."enum__sitios_v_version_molde";
  DROP TYPE "public"."enum__sitios_v_version_paleta";
  DROP TYPE "public"."enum__sitios_v_version_estilo_de_animacion";
  DROP TYPE "public"."enum__sitios_v_version_status";`)
}
