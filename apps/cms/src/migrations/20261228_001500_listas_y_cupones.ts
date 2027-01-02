import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Las listas de precios y los cupones (tarea 4 del proyecto de suscripciones y cobros, sección 5 del diseño): las tablas de
 * `listas-de-precios` y de `cupones` (con las de las listas de planes y de periodicidades de cada cupón), sus tipos enumerados, y la
 * lista inicial de diciembre de 2026. Los valores de esa lista son los del modelo de negocio (secciones 2 y 5): el plan genérico en
 * 29900, el a medida en 49900 con su diseño en 300000 en tres cuotas, el descuento anual del 20 por ciento (el anual da 287040 y
 * 479040) y los cinco extras, con los nombres y las descripciones que muestra el sitio de Axs. Rige desde el 1 de diciembre de 2026,
 * guardada a las 12:00 UTC como la guarda el selector de fecha del panel (el día de una fecha es su fecha UTC).
 *
 * Generada con `payload migrate:create listas_y_cupones` (Payload 3.93.0), contra una base `axs_verif_*` con todas las anteriores
 * aplicadas. Cambios a mano: los tipos se importan con `import type` y se quitaron los parámetros sin uso; el `INSERT` de la lista
 * inicial; la comprobación de `down()`; y el nombre, que va después de `20261227_231500_cobros_permisos_valores` (el CLI le puso
 * la fecha de la corrida). Su `.json` es el que generó el CLI. Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta las cuatro tablas, pero antes se niega, sin tocar nada, si alguna tiene una fila que no cargó esta migración
 * (D52): una lista que no es la inicial o cualquier cupón. La lista inicial no cuenta: se puede quitar con la migración, y sin ella
 * ninguna base con la tanda de cobros podría bajar. Es una migración de la tanda de D91 del molde de marca personal: `down()`
 * empieza por las negativas de toda la tanda (`comprobarQueLaTandaPuedeBajar`), que incluye esta en primer lugar. Como las
 * tablas no tienen relaciones con otras, no hace falta que baje antes ni después de ninguna otra de cobros.
 */

/** El día de la lista inicial, `AAAA-MM-DD`: la única fila que esta migración carga y que `down()` quita sin preguntar. */
const DIA_DE_LA_LISTA_INICIAL = '2026-12-01'

/**
 * Lanza, sin cambiar nada, si `listas_de_precios` tiene una lista que no es la inicial o `cupones` tiene algún cupón: revertir las
 * soltaría con sus precios y sus descuentos. El mensaje dice la tabla.
 */
export async function comprobarQueNoHayListasNiCuponesDePersonas(db: MigrateDownArgs['db']): Promise<void> {
  const filas = {
    listas_de_precios: sql`SELECT count(*)::int AS total FROM "listas_de_precios" WHERE (("vigente_desde" AT TIME ZONE 'UTC')::date) <> ${DIA_DE_LA_LISTA_INICIAL}::date`,
    cupones: sql`SELECT count(*)::int AS total FROM "cupones"`,
  }
  for (const [tabla, consulta] of Object.entries(filas)) {
    const { rows } = await db.execute(consulta)
    if (Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0) > 0) {
      throw new Error(
        `No se pueden revertir las listas de precios y los cupones: la tabla «${tabla}» tiene datos. Revertir borraría cobros o registros.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cupones_planes" AS ENUM('generico', 'aMedida');
  CREATE TYPE "public"."enum_cupones_periodicidades" AS ENUM('mensual', 'anual');
  CREATE TYPE "public"."enum_cupones_tipo" AS ENUM('porcentaje', 'monto');
  CREATE TYPE "public"."enum_cupones_duracion" AS ENUM('unPeriodo', 'periodos', 'siempre');
  CREATE TABLE "listas_de_precios" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"vigente_desde" timestamp(3) with time zone NOT NULL,
  	"primer_aviso_en" timestamp(3) with time zone,
  	"generico_nombre" varchar NOT NULL,
  	"generico_descripcion" varchar NOT NULL,
  	"generico_mensual" numeric NOT NULL,
  	"a_medida_nombre" varchar NOT NULL,
  	"a_medida_descripcion" varchar NOT NULL,
  	"a_medida_mensual" numeric NOT NULL,
  	"a_medida_diseno" numeric NOT NULL,
  	"a_medida_cuotas_del_diseno" numeric NOT NULL,
  	"descuento_anual" numeric NOT NULL,
  	"extras_seccion_adicional_nombre" varchar NOT NULL,
  	"extras_seccion_adicional_descripcion" varchar NOT NULL,
  	"extras_seccion_adicional_monto" numeric NOT NULL,
  	"extras_seccion_adicional_desde" boolean DEFAULT false,
  	"extras_seccion_nueva_nombre" varchar NOT NULL,
  	"extras_seccion_nueva_descripcion" varchar NOT NULL,
  	"extras_seccion_nueva_monto" numeric NOT NULL,
  	"extras_seccion_nueva_desde" boolean DEFAULT false,
  	"extras_carga_de_contenido_nombre" varchar NOT NULL,
  	"extras_carga_de_contenido_descripcion" varchar NOT NULL,
  	"extras_carga_de_contenido_monto" numeric NOT NULL,
  	"extras_carga_de_contenido_desde" boolean DEFAULT false,
  	"extras_dominio_nombre" varchar NOT NULL,
  	"extras_dominio_descripcion" varchar NOT NULL,
  	"extras_dominio_monto" numeric NOT NULL,
  	"extras_dominio_desde" boolean DEFAULT false,
  	"extras_producto_de_lujo_nombre" varchar NOT NULL,
  	"extras_producto_de_lujo_descripcion" varchar NOT NULL,
  	"extras_producto_de_lujo_monto" numeric NOT NULL,
  	"extras_producto_de_lujo_desde" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cupones_planes" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_cupones_planes",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "cupones_periodicidades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_cupones_periodicidades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "cupones" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"codigo" varchar NOT NULL,
  	"tipo" "enum_cupones_tipo" NOT NULL,
  	"valor" numeric NOT NULL,
  	"duracion" "enum_cupones_duracion" NOT NULL,
  	"cantidad_de_periodos" numeric,
  	"vence_el" timestamp(3) with time zone,
  	"usos_maximos" numeric,
  	"activo" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "cupones_planes" ADD CONSTRAINT "cupones_planes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cupones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cupones_periodicidades" ADD CONSTRAINT "cupones_periodicidades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cupones"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "listas_de_precios_vigente_desde_idx" ON "listas_de_precios" USING btree ("vigente_desde");
  CREATE INDEX "listas_de_precios_updated_at_idx" ON "listas_de_precios" USING btree ("updated_at");
  CREATE INDEX "listas_de_precios_created_at_idx" ON "listas_de_precios" USING btree ("created_at");
  CREATE INDEX "cupones_planes_order_idx" ON "cupones_planes" USING btree ("order");
  CREATE INDEX "cupones_planes_parent_idx" ON "cupones_planes" USING btree ("parent_id");
  CREATE INDEX "cupones_periodicidades_order_idx" ON "cupones_periodicidades" USING btree ("order");
  CREATE INDEX "cupones_periodicidades_parent_idx" ON "cupones_periodicidades" USING btree ("parent_id");
  CREATE UNIQUE INDEX "cupones_codigo_idx" ON "cupones" USING btree ("codigo");
  CREATE INDEX "cupones_updated_at_idx" ON "cupones" USING btree ("updated_at");
  CREATE INDEX "cupones_created_at_idx" ON "cupones" USING btree ("created_at");
  INSERT INTO "listas_de_precios" (
  	"vigente_desde", "generico_nombre", "generico_descripcion", "generico_mensual",
  	"a_medida_nombre", "a_medida_descripcion", "a_medida_mensual", "a_medida_diseno", "a_medida_cuotas_del_diseno",
  	"descuento_anual",
  	"extras_seccion_adicional_nombre", "extras_seccion_adicional_descripcion", "extras_seccion_adicional_monto", "extras_seccion_adicional_desde",
  	"extras_seccion_nueva_nombre", "extras_seccion_nueva_descripcion", "extras_seccion_nueva_monto", "extras_seccion_nueva_desde",
  	"extras_carga_de_contenido_nombre", "extras_carga_de_contenido_descripcion", "extras_carga_de_contenido_monto", "extras_carga_de_contenido_desde",
  	"extras_dominio_nombre", "extras_dominio_descripcion", "extras_dominio_monto", "extras_dominio_desde",
  	"extras_producto_de_lujo_nombre", "extras_producto_de_lujo_descripcion", "extras_producto_de_lujo_monto", "extras_producto_de_lujo_desde"
  ) VALUES (
  	'2026-12-01T12:00:00.000Z', 'Plan genérico', 'Tu sitio se arma sobre el molde de tu rubro, con entre 4 y 6 secciones. Editás los textos, las fotos y el orden desde el panel.', 29900,
  	'Plan a medida', 'Axs diseña tu sitio con secciones y detalles propios, y con muchas más secciones que el plan genérico. Lo editás desde el panel con las mismas herramientas.', 49900, 300000, 3,
  	20,
  	'Sección adicional', 'Un lugar más en la página para una sección que ya existe en el catálogo. No requiere trabajo de diseño.', 25000, false,
  	'Sección nueva a medida', 'Una sección que no existe en el catálogo. Es trabajo de diseño y se cobra distinto.', 80000, true,
  	'Carga del contenido', 'Axs carga tus textos, fotos y logo por vos.', 40000, false,
  	'Configuración del dominio', 'Axs conecta tu dominio propio a tu sitio.', 15000, false,
  	'Producto nuevo en una sección de lujo', 'Producir el clip o la secuencia de un producto más. Solo en el plan a medida.', 40000, true
  );`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNoHayListasNiCuponesDePersonas(db)
  await db.execute(sql`
   DROP TABLE "listas_de_precios" CASCADE;
  DROP TABLE "cupones_planes" CASCADE;
  DROP TABLE "cupones_periodicidades" CASCADE;
  DROP TABLE "cupones" CASCADE;
  DROP TYPE "public"."enum_cupones_planes";
  DROP TYPE "public"."enum_cupones_periodicidades";
  DROP TYPE "public"."enum_cupones_tipo";
  DROP TYPE "public"."enum_cupones_duracion";`)
}
