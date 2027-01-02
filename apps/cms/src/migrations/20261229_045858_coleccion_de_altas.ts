import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * La colección de altas (tarea 5 del proyecto del alta con vista previa, sección 6 del diseño, D59, D64 y D71): la tabla `altas` con
 * sus dos hijas (`altas_colores`, que guarda los colores que marcó la persona, y `altas_historial`, la lista de solo agregar), sus
 * tipos enumerados, los índices únicos de `referencia`, `huella_de_la_clave` y `huella_del_desafio` (un desafío vale una vez), el
 * índice del límite diario (`huella_de_la_direccion` junto con `created_at`) y la columna `clientas.en_alta`, que el sistema fija
 * desde que `crearAlta` crea el cliente hasta que se entregan los accesos.
 *
 * Generada con `payload migrate:create coleccion_de_altas` (Payload 3.93.0), contra una base `axs_verif_*` con todas las anteriores
 * aplicadas. Cambios a mano: los tipos se importan con `import type`, se quitaron los parámetros sin uso, y `down()` empieza con las
 * comprobaciones. Su `.json` es el que generó el CLI. El nombre del índice del límite diario lo arma Payload con los nombres de los
 * campos (`huellaDeLaDireccion_createdAt_idx`) y no se puede elegir: si se lo cambiara a mano, el CLI vería un cambio de esquema.
 * Va después de `20261229_042435_parametros_de_altas`. Sin identificadores de 64 caracteres o más.
 *
 * `down()` se niega, antes de tocar nada (D55 del proyecto 4):
 * - si hay alguna fila en `altas` o algún cliente con `en_alta` en verdadero (`comprobarQueNoHayAltasNiClientesEnAlta`): soltar la
 *   tabla perdería las altas, las consultas y el embudo, y soltar la columna dejaría a un cliente a medio dar de alta sin que nadie
 *   lo sepa; ninguna de las dos cosas vuelve al subir de nuevo.
 * Es una migración de la tanda (D66 del proyecto de cobros y D71): su negativa va primera en `NEGATIVAS` y `down()` empieza por las
 * de toda la tanda (`comprobarQueLaTandaPuedeBajar`). Va después de la de los parámetros del alta, así que baja antes que ella.
 */

export const MENSAJE_DE_LAS_ALTAS_GUARDADAS = 'Hay altas guardadas: esta migración no se revierte.'
export const MENSAJE_DE_LOS_CLIENTES_EN_ALTA = 'Hay clientes en alta: esta migración no se revierte.'

function totalDe(rows: unknown[]): number {
  return Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
}

/**
 * Lanza, sin cambiar nada, si hay alguna alta guardada o algún cliente en alta. Sin altas ni clientes en alta no hay nada que perder.
 * Las dos tablas existen mientras esta migración está aplicada: la tanda la corre solo si `altas` sigue en la base.
 */
export async function comprobarQueNoHayAltasNiClientesEnAlta(db: MigrateDownArgs['db']): Promise<void> {
  const { rows: altas } = await db.execute(sql`SELECT count(*)::int AS total FROM "altas"`)
  if (totalDe(altas) > 0) throw new Error(MENSAJE_DE_LAS_ALTAS_GUARDADAS)
  const { rows: clientes } = await db.execute(sql`SELECT count(*)::int AS total FROM "clientas" WHERE "en_alta" = true`)
  if (totalDe(clientes) > 0) throw new Error(MENSAJE_DE_LOS_CLIENTES_EN_ALTA)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_altas_colores" AS ENUM('rosa', 'rojo', 'naranja', 'amarillo', 'verde', 'celeste', 'azul', 'violeta', 'gris');
  CREATE TYPE "public"."enum_altas_historial_de" AS ENUM('vistaPrevia', 'pagando', 'pagada', 'vencida', 'descartada', 'consulta', 'contactada');
  CREATE TYPE "public"."enum_altas_historial_a" AS ENUM('vistaPrevia', 'pagando', 'pagada', 'vencida', 'descartada', 'consulta', 'contactada');
  CREATE TYPE "public"."enum_altas_origen" AS ENUM('sola', 'axs');
  CREATE TYPE "public"."enum_altas_plan" AS ENUM('generico', 'aMedida');
  CREATE TYPE "public"."enum_altas_estado" AS ENUM('vistaPrevia', 'pagando', 'pagada', 'vencida', 'descartada', 'consulta', 'contactada');
  CREATE TYPE "public"."enum_altas_rubro" AS ENUM('marcaPersonal', 'perfumes');
  CREATE TYPE "public"."enum_altas_accesos_envio" AS ENUM('pendiente', 'enviado', 'fallido', 'correoEnUso');
  CREATE TYPE "public"."enum_altas_saltada_porque" AS ENUM('pagoEnCurso', 'transferenciaInformada', 'tocadaPorAxs');
  CREATE TABLE "altas_colores" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_altas_colores",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "altas_historial" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"en" timestamp(3) with time zone NOT NULL,
  	"de" "enum_altas_historial_de",
  	"a" "enum_altas_historial_a" NOT NULL,
  	"porque" varchar,
  	"quien" varchar
  );
  
  CREATE TABLE "altas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"referencia" varchar NOT NULL,
  	"huella_de_la_clave" varchar,
  	"huella_del_desafio" varchar,
  	"origen" "enum_altas_origen" NOT NULL,
  	"plan" "enum_altas_plan" NOT NULL,
  	"estado" "enum_altas_estado" DEFAULT 'vistaPrevia' NOT NULL,
  	"rubro" "enum_altas_rubro",
  	"rubro_libre" varchar,
  	"nombre" varchar,
  	"marca" varchar,
  	"prefiere_oscuro" boolean,
  	"correo" varchar,
  	"whatsapp" varchar,
  	"mensaje" varchar,
  	"clienta_id" integer,
  	"sitio_id" integer,
  	"suscripcion_id" integer,
  	"vence_el" timestamp(3) with time zone,
  	"condiciones_aceptadas_en" timestamp(3) with time zone,
  	"condiciones_version" varchar,
  	"accesos_envio" "enum_altas_accesos_envio",
  	"accesos_entregados_en" timestamp(3) with time zone,
  	"accesos_persona_id" integer,
  	"accesos_intentos" numeric,
  	"huella_de_la_direccion" varchar,
  	"reabierta_en" timestamp(3) with time zone,
  	"intentos_de_pago" numeric DEFAULT 0,
  	"transferencia_rechazada_avisada_en" timestamp(3) with time zone,
  	"transferencia_rechazada_cobro_id" integer,
  	"creada_por_id" integer,
  	"saltada_porque" "enum_altas_saltada_porque",
  	"venciendo_desde" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "clientas" ADD COLUMN "en_alta" boolean DEFAULT false;
  ALTER TABLE "altas_colores" ADD CONSTRAINT "altas_colores_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."altas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "altas_historial" ADD CONSTRAINT "altas_historial_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."altas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "altas" ADD CONSTRAINT "altas_clienta_id_clientas_id_fk" FOREIGN KEY ("clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "altas" ADD CONSTRAINT "altas_sitio_id_sitios_id_fk" FOREIGN KEY ("sitio_id") REFERENCES "public"."sitios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "altas" ADD CONSTRAINT "altas_suscripcion_id_suscripciones_id_fk" FOREIGN KEY ("suscripcion_id") REFERENCES "public"."suscripciones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "altas" ADD CONSTRAINT "altas_accesos_persona_id_usuarios_id_fk" FOREIGN KEY ("accesos_persona_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "altas" ADD CONSTRAINT "altas_transferencia_rechazada_cobro_id_cobros_id_fk" FOREIGN KEY ("transferencia_rechazada_cobro_id") REFERENCES "public"."cobros"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "altas" ADD CONSTRAINT "altas_creada_por_id_usuarios_id_fk" FOREIGN KEY ("creada_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "altas_colores_order_idx" ON "altas_colores" USING btree ("order");
  CREATE INDEX "altas_colores_parent_idx" ON "altas_colores" USING btree ("parent_id");
  CREATE INDEX "altas_historial_order_idx" ON "altas_historial" USING btree ("_order");
  CREATE INDEX "altas_historial_parent_id_idx" ON "altas_historial" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "altas_referencia_idx" ON "altas" USING btree ("referencia");
  CREATE UNIQUE INDEX "altas_huella_de_la_clave_idx" ON "altas" USING btree ("huella_de_la_clave");
  CREATE UNIQUE INDEX "altas_huella_del_desafio_idx" ON "altas" USING btree ("huella_del_desafio");
  CREATE INDEX "altas_estado_idx" ON "altas" USING btree ("estado");
  CREATE INDEX "altas_clienta_idx" ON "altas" USING btree ("clienta_id");
  CREATE INDEX "altas_sitio_idx" ON "altas" USING btree ("sitio_id");
  CREATE INDEX "altas_suscripcion_idx" ON "altas" USING btree ("suscripcion_id");
  CREATE INDEX "altas_vence_el_idx" ON "altas" USING btree ("vence_el");
  CREATE INDEX "altas_accesos_accesos_persona_idx" ON "altas" USING btree ("accesos_persona_id");
  CREATE INDEX "altas_transferencia_rechazada_transferencia_rechazada_co_idx" ON "altas" USING btree ("transferencia_rechazada_cobro_id");
  CREATE INDEX "altas_creada_por_idx" ON "altas" USING btree ("creada_por_id");
  CREATE INDEX "altas_updated_at_idx" ON "altas" USING btree ("updated_at");
  CREATE INDEX "altas_created_at_idx" ON "altas" USING btree ("created_at");
  CREATE INDEX "huellaDeLaDireccion_createdAt_idx" ON "altas" USING btree ("huella_de_la_direccion","created_at");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNoHayAltasNiClientesEnAlta(db)
  await db.execute(sql`
   DROP TABLE "altas_colores" CASCADE;
  DROP TABLE "altas_historial" CASCADE;
  DROP TABLE "altas" CASCADE;
  ALTER TABLE "clientas" DROP COLUMN "en_alta";
  DROP TYPE "public"."enum_altas_colores";
  DROP TYPE "public"."enum_altas_historial_de";
  DROP TYPE "public"."enum_altas_historial_a";
  DROP TYPE "public"."enum_altas_origen";
  DROP TYPE "public"."enum_altas_plan";
  DROP TYPE "public"."enum_altas_estado";
  DROP TYPE "public"."enum_altas_rubro";
  DROP TYPE "public"."enum_altas_accesos_envio";
  DROP TYPE "public"."enum_altas_saltada_porque";`)
}
