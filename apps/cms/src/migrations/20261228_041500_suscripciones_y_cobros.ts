import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Las suscripciones y los cobros (tarea 6 del proyecto de suscripciones y cobros, secciones 6 y 14 del diseño): las tablas de
 * `suscripciones` (con las de sus débitos y su historial), `cobros` (con su historial), `avisos-de-pago`, `revisiones-de-cobros`,
 * `avisos-enviados` y `sucesos-pendientes`, sus tipos enumerados, y la columna `clientas.anonimizada_en` del borrado del contenido.
 * Las claves únicas de `referencia`, `id_del_cobro_del_debito`, `id_del_pago`, `id_de_la_peticion`, `id_del_debito` y la de los avisos
 * enviados (`tipo`, `objeto`, `momento`) las generó el CLI; los dos índices únicos parciales (una suscripción viva por cliente y un
 * solo débito vigente por suscripción) los agregué a mano al final de `up()`, porque Payload no los sabe expresar.
 *
 * Generada con `payload migrate:create suscripciones_y_cobros` (Payload 3.93.0), contra una base `axs_verif_*` con todas las
 * anteriores aplicadas. Cambios a mano: los tipos se importan con `import type` y se quitaron los parámetros sin uso; los dos
 * índices parciales; la comprobación de `down()`; y el nombre, que va después de `20261228_021500_parametros_de_cobros` (el CLI le
 * puso la fecha de la corrida). Su `.json` es el que generó el CLI. Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta las tablas, pero antes se niega, sin tocar nada, si alguna tiene una fila real (D52): una suscripción, un cobro, un
 * aviso, una revisión, un suceso o un cliente anonimizado. Revertir se llevaría el libro del dinero. **No cuentan** las suscripciones
 * que la migración de cortesía (tarea 7) va a quitar por su cuenta: `medio = cortesia` con el motivo «Clienta anterior a los
 * cobros» (G2 del preflight, D66). Sin esa salvedad ninguna base con clientes podría bajar la tanda. Una cortesía con un cobro sí
 * cuenta, pero la frena la tabla `cobros`, que se mira antes. La comparación del motivo no da nulo con un motivo vacío
 * (`IS NOT DISTINCT FROM`): una cortesía sin motivo es una fila real y frena. Es una migración de la tanda de D91 del molde de marca
 * personal: `down()` empieza por las negativas de toda la tanda (`comprobarQueLaTandaPuedeBajar`), que incluye esta en primer lugar.
 */

/** El motivo con que la migración de cortesía (tarea 7) da una cortesía a cada cliente que ya existía. */
export const MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION = 'Clienta anterior a los cobros'

/**
 * Lanza, sin cambiar nada, si alguna de las tablas de cobros tiene una fila real: revertir se llevaría el libro del dinero, los
 * avisos de Mercado Pago, las revisiones y los sucesos, o dejaría un cliente anonimizado sin su marca. El mensaje dice la tabla. Los
 * cobros se miran primero: con ellos vacíos, una cortesía de la migración no tiene ninguno.
 */
export async function comprobarQueNoHayDatosDeCobros(db: MigrateDownArgs['db']): Promise<void> {
  const filas = {
    cobros: sql`SELECT count(*)::int AS total FROM "cobros"`,
    avisos_de_pago: sql`SELECT count(*)::int AS total FROM "avisos_de_pago"`,
    suscripciones: sql`
      SELECT count(*)::int AS total FROM "suscripciones"
      WHERE NOT ("medio" = 'cortesia' AND "motivo_de_cortesia" IS NOT DISTINCT FROM ${MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION}::text)`,
    revisiones_de_cobros: sql`SELECT count(*)::int AS total FROM "revisiones_de_cobros"`,
    avisos_enviados: sql`SELECT count(*)::int AS total FROM "avisos_enviados"`,
    sucesos_pendientes: sql`SELECT count(*)::int AS total FROM "sucesos_pendientes"`,
    clientas: sql`SELECT count(*)::int AS total FROM "clientas" WHERE "anonimizada_en" IS NOT NULL`,
  }
  for (const [tabla, consulta] of Object.entries(filas)) {
    const { rows } = await db.execute(consulta)
    if (Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0) > 0) {
      throw new Error(
        `No se puede revertir las suscripciones y los cobros: la tabla «${tabla}» tiene datos. Revertir borraría cobros o registros.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_suscripciones_debitos_estado" AS ENUM('pedido', 'pendiente', 'autorizado', 'pausado', 'cancelando', 'cancelado');
  CREATE TYPE "public"."enum_suscripciones_historial_de" AS ENUM('pendiente', 'activa', 'enGracia', 'pausada', 'vencida', 'dadaDeBaja', 'borrada');
  CREATE TYPE "public"."enum_suscripciones_historial_a" AS ENUM('pendiente', 'activa', 'enGracia', 'pausada', 'vencida', 'dadaDeBaja', 'borrada');
  CREATE TYPE "public"."enum_suscripciones_plan" AS ENUM('generico', 'aMedida');
  CREATE TYPE "public"."enum_suscripciones_periodicidad" AS ENUM('mensual', 'anual');
  CREATE TYPE "public"."enum_suscripciones_medio" AS ENUM('automatico', 'transferencia', 'cortesia');
  CREATE TYPE "public"."enum_suscripciones_estado" AS ENUM('pendiente', 'activa', 'enGracia', 'pausada', 'vencida', 'dadaDeBaja', 'borrada');
  CREATE TYPE "public"."enum_suscripciones_cambio_pendiente_plan" AS ENUM('generico', 'aMedida');
  CREATE TYPE "public"."enum_suscripciones_cambio_pendiente_periodicidad" AS ENUM('mensual', 'anual');
  CREATE TYPE "public"."enum_cobros_historial_de" AS ENUM('pendiente', 'aprobado', 'rechazado', 'reembolsado', 'contracargo', 'enDisputa', 'anulado');
  CREATE TYPE "public"."enum_cobros_historial_a" AS ENUM('pendiente', 'aprobado', 'rechazado', 'reembolsado', 'contracargo', 'enDisputa', 'anulado');
  CREATE TYPE "public"."enum_cobros_historial_fuente" AS ENUM('aviso', 'conciliacion', 'panel');
  CREATE TYPE "public"."enum_cobros_concepto" AS ENUM('periodo', 'diseno', 'mitadDelDiseno', 'extra');
  CREATE TYPE "public"."enum_cobros_extra" AS ENUM('seccionAdicional', 'seccionNueva', 'cargaDeContenido', 'dominio', 'productoDeLujo');
  CREATE TYPE "public"."enum_cobros_medio" AS ENUM('mercadoPago', 'transferencia');
  CREATE TYPE "public"."enum_cobros_estado" AS ENUM('pendiente', 'aprobado', 'rechazado', 'reembolsado', 'contracargo', 'enDisputa', 'anulado');
  CREATE TYPE "public"."enum_avisos_de_pago_estado" AS ENUM('recibido', 'procesado', 'ignorado', 'fallido');
  CREATE TYPE "public"."enum_revisiones_de_cobros_tipo" AS ENUM('cobroDuplicado', 'montoDistinto', 'contracargo', 'reembolsoPedido', 'debitoCanceladoPorMercadoPago', 'avisoQueFalla', 'contenidoParaBorrar', 'pagoSinCobro', 'extraPagado', 'cancelacionQueNoEntra');
  CREATE TABLE "suscripciones_debitos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"id_del_debito" varchar,
  	"intento" numeric NOT NULL,
  	"estado" "enum_suscripciones_debitos_estado" NOT NULL,
  	"vigente" boolean DEFAULT false,
  	"url_de_pago" varchar,
  	"inicio" timestamp(3) with time zone,
  	"cancelado_en" timestamp(3) with time zone
  );
  
  CREATE TABLE "suscripciones_historial" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"en" timestamp(3) with time zone NOT NULL,
  	"de" "enum_suscripciones_historial_de",
  	"a" "enum_suscripciones_historial_a" NOT NULL,
  	"porque" varchar,
  	"quien" varchar
  );
  
  CREATE TABLE "suscripciones" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"clienta_id" integer NOT NULL,
  	"plan" "enum_suscripciones_plan" NOT NULL,
  	"periodicidad" "enum_suscripciones_periodicidad" NOT NULL,
  	"medio" "enum_suscripciones_medio" NOT NULL,
  	"estado" "enum_suscripciones_estado" DEFAULT 'pendiente' NOT NULL,
  	"monto" numeric NOT NULL,
  	"monto_sin_cupon" numeric NOT NULL,
  	"cupon_id" integer,
  	"descuento" numeric,
  	"periodos_con_descuento" numeric,
  	"pagado_hasta" timestamp(3) with time zone,
  	"inicio_del_servicio" timestamp(3) with time zone,
  	"referencia" varchar NOT NULL,
  	"baja_pedida_en" timestamp(3) with time zone,
  	"motivo_de_baja" varchar,
  	"terminada_en" timestamp(3) with time zone,
  	"motivo_de_cortesia" varchar,
  	"se_borra_desde" timestamp(3) with time zone,
  	"cambio_pendiente_plan" "enum_suscripciones_cambio_pendiente_plan",
  	"cambio_pendiente_periodicidad" "enum_suscripciones_cambio_pendiente_periodicidad",
  	"cambio_pendiente_pedido_en" timestamp(3) with time zone,
  	"cambio_pendiente_pedido_por_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cobros_historial" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"en" timestamp(3) with time zone NOT NULL,
  	"de" "enum_cobros_historial_de",
  	"a" "enum_cobros_historial_a" NOT NULL,
  	"fuente" "enum_cobros_historial_fuente",
  	"quien" varchar
  );
  
  CREATE TABLE "cobros" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"clienta_id" integer NOT NULL,
  	"suscripcion_id" integer,
  	"concepto" "enum_cobros_concepto" NOT NULL,
  	"extra" "enum_cobros_extra",
  	"monto" numeric NOT NULL,
  	"periodo_desde" timestamp(3) with time zone,
  	"periodo_hasta" timestamp(3) with time zone,
  	"medio" "enum_cobros_medio" NOT NULL,
  	"estado" "enum_cobros_estado" DEFAULT 'pendiente' NOT NULL,
  	"id_del_cobro_del_debito" varchar,
  	"id_del_debito" varchar,
  	"id_del_pago" varchar,
  	"referencia" varchar NOT NULL,
  	"aprobado_en" timestamp(3) with time zone,
  	"dias_adelantados" numeric,
  	"vence_el" timestamp(3) with time zone,
  	"transferencia_informada_en" timestamp(3) with time zone,
  	"transferencia_datos_que_informo" varchar,
  	"transferencia_confirmada_por_id" integer,
  	"transferencia_confirmada_en" timestamp(3) with time zone,
  	"factura" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "avisos_de_pago" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"topico" varchar NOT NULL,
  	"id_del_recurso" varchar,
  	"id_de_la_peticion" varchar NOT NULL,
  	"recibido_en" timestamp(3) with time zone NOT NULL,
  	"procesado_en" timestamp(3) with time zone,
  	"estado" "enum_avisos_de_pago_estado" DEFAULT 'recibido' NOT NULL,
  	"intentos" numeric DEFAULT 0,
  	"ultimo_error" varchar,
  	"cuerpo" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "revisiones_de_cobros" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tipo" "enum_revisiones_de_cobros_tipo" NOT NULL,
  	"clienta_id" integer,
  	"detalle" varchar,
  	"cobro_id" integer,
  	"suscripcion_id" integer,
  	"resuelta_en" timestamp(3) with time zone,
  	"resuelta_por_id" integer,
  	"nota" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "avisos_enviados" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tipo" varchar NOT NULL,
  	"objeto" varchar NOT NULL,
  	"momento" varchar NOT NULL,
  	"enviado_en" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sucesos_pendientes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tipo" varchar NOT NULL,
  	"clienta_id" integer,
  	"suscripcion_id" integer,
  	"datos" jsonb,
  	"creado_en" timestamp(3) with time zone NOT NULL,
  	"entregado_en" timestamp(3) with time zone,
  	"intentos" numeric DEFAULT 0,
  	"ultimo_error" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "clientas" ADD COLUMN "anonimizada_en" timestamp(3) with time zone;
  ALTER TABLE "suscripciones_debitos" ADD CONSTRAINT "suscripciones_debitos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."suscripciones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "suscripciones_historial" ADD CONSTRAINT "suscripciones_historial_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."suscripciones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_clienta_id_clientas_id_fk" FOREIGN KEY ("clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_cupon_id_cupones_id_fk" FOREIGN KEY ("cupon_id") REFERENCES "public"."cupones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_cambio_pendiente_pedido_por_id_usuarios_id_fk" FOREIGN KEY ("cambio_pendiente_pedido_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cobros_historial" ADD CONSTRAINT "cobros_historial_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cobros"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cobros" ADD CONSTRAINT "cobros_clienta_id_clientas_id_fk" FOREIGN KEY ("clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cobros" ADD CONSTRAINT "cobros_suscripcion_id_suscripciones_id_fk" FOREIGN KEY ("suscripcion_id") REFERENCES "public"."suscripciones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cobros" ADD CONSTRAINT "cobros_transferencia_confirmada_por_id_usuarios_id_fk" FOREIGN KEY ("transferencia_confirmada_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "revisiones_de_cobros" ADD CONSTRAINT "revisiones_de_cobros_clienta_id_clientas_id_fk" FOREIGN KEY ("clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "revisiones_de_cobros" ADD CONSTRAINT "revisiones_de_cobros_cobro_id_cobros_id_fk" FOREIGN KEY ("cobro_id") REFERENCES "public"."cobros"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "revisiones_de_cobros" ADD CONSTRAINT "revisiones_de_cobros_suscripcion_id_suscripciones_id_fk" FOREIGN KEY ("suscripcion_id") REFERENCES "public"."suscripciones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "revisiones_de_cobros" ADD CONSTRAINT "revisiones_de_cobros_resuelta_por_id_usuarios_id_fk" FOREIGN KEY ("resuelta_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sucesos_pendientes" ADD CONSTRAINT "sucesos_pendientes_clienta_id_clientas_id_fk" FOREIGN KEY ("clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sucesos_pendientes" ADD CONSTRAINT "sucesos_pendientes_suscripcion_id_suscripciones_id_fk" FOREIGN KEY ("suscripcion_id") REFERENCES "public"."suscripciones"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "suscripciones_debitos_order_idx" ON "suscripciones_debitos" USING btree ("_order");
  CREATE INDEX "suscripciones_debitos_parent_id_idx" ON "suscripciones_debitos" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "suscripciones_debitos_id_del_debito_idx" ON "suscripciones_debitos" USING btree ("id_del_debito");
  CREATE INDEX "suscripciones_historial_order_idx" ON "suscripciones_historial" USING btree ("_order");
  CREATE INDEX "suscripciones_historial_parent_id_idx" ON "suscripciones_historial" USING btree ("_parent_id");
  CREATE INDEX "suscripciones_clienta_idx" ON "suscripciones" USING btree ("clienta_id");
  CREATE INDEX "suscripciones_estado_idx" ON "suscripciones" USING btree ("estado");
  CREATE INDEX "suscripciones_cupon_idx" ON "suscripciones" USING btree ("cupon_id");
  CREATE INDEX "suscripciones_pagado_hasta_idx" ON "suscripciones" USING btree ("pagado_hasta");
  CREATE UNIQUE INDEX "suscripciones_referencia_idx" ON "suscripciones" USING btree ("referencia");
  CREATE INDEX "suscripciones_cambio_pendiente_cambio_pendiente_pedido_p_idx" ON "suscripciones" USING btree ("cambio_pendiente_pedido_por_id");
  CREATE INDEX "suscripciones_updated_at_idx" ON "suscripciones" USING btree ("updated_at");
  CREATE INDEX "suscripciones_created_at_idx" ON "suscripciones" USING btree ("created_at");
  CREATE INDEX "cobros_historial_order_idx" ON "cobros_historial" USING btree ("_order");
  CREATE INDEX "cobros_historial_parent_id_idx" ON "cobros_historial" USING btree ("_parent_id");
  CREATE INDEX "cobros_clienta_idx" ON "cobros" USING btree ("clienta_id");
  CREATE INDEX "cobros_suscripcion_idx" ON "cobros" USING btree ("suscripcion_id");
  CREATE INDEX "cobros_estado_idx" ON "cobros" USING btree ("estado");
  CREATE UNIQUE INDEX "cobros_id_del_cobro_del_debito_idx" ON "cobros" USING btree ("id_del_cobro_del_debito");
  CREATE UNIQUE INDEX "cobros_id_del_pago_idx" ON "cobros" USING btree ("id_del_pago");
  CREATE UNIQUE INDEX "cobros_referencia_idx" ON "cobros" USING btree ("referencia");
  CREATE INDEX "cobros_transferencia_transferencia_confirmada_por_idx" ON "cobros" USING btree ("transferencia_confirmada_por_id");
  CREATE INDEX "cobros_updated_at_idx" ON "cobros" USING btree ("updated_at");
  CREATE INDEX "cobros_created_at_idx" ON "cobros" USING btree ("created_at");
  CREATE INDEX "avisos_de_pago_id_del_recurso_idx" ON "avisos_de_pago" USING btree ("id_del_recurso");
  CREATE UNIQUE INDEX "avisos_de_pago_id_de_la_peticion_idx" ON "avisos_de_pago" USING btree ("id_de_la_peticion");
  CREATE INDEX "avisos_de_pago_estado_idx" ON "avisos_de_pago" USING btree ("estado");
  CREATE INDEX "avisos_de_pago_updated_at_idx" ON "avisos_de_pago" USING btree ("updated_at");
  CREATE INDEX "avisos_de_pago_created_at_idx" ON "avisos_de_pago" USING btree ("created_at");
  CREATE INDEX "revisiones_de_cobros_tipo_idx" ON "revisiones_de_cobros" USING btree ("tipo");
  CREATE INDEX "revisiones_de_cobros_clienta_idx" ON "revisiones_de_cobros" USING btree ("clienta_id");
  CREATE INDEX "revisiones_de_cobros_cobro_idx" ON "revisiones_de_cobros" USING btree ("cobro_id");
  CREATE INDEX "revisiones_de_cobros_suscripcion_idx" ON "revisiones_de_cobros" USING btree ("suscripcion_id");
  CREATE INDEX "revisiones_de_cobros_resuelta_en_idx" ON "revisiones_de_cobros" USING btree ("resuelta_en");
  CREATE INDEX "revisiones_de_cobros_resuelta_por_idx" ON "revisiones_de_cobros" USING btree ("resuelta_por_id");
  CREATE INDEX "revisiones_de_cobros_updated_at_idx" ON "revisiones_de_cobros" USING btree ("updated_at");
  CREATE INDEX "revisiones_de_cobros_created_at_idx" ON "revisiones_de_cobros" USING btree ("created_at");
  CREATE INDEX "avisos_enviados_updated_at_idx" ON "avisos_enviados" USING btree ("updated_at");
  CREATE INDEX "avisos_enviados_created_at_idx" ON "avisos_enviados" USING btree ("created_at");
  CREATE UNIQUE INDEX "tipo_objeto_momento_idx" ON "avisos_enviados" USING btree ("tipo","objeto","momento");
  CREATE INDEX "sucesos_pendientes_clienta_idx" ON "sucesos_pendientes" USING btree ("clienta_id");
  CREATE INDEX "sucesos_pendientes_suscripcion_idx" ON "sucesos_pendientes" USING btree ("suscripcion_id");
  CREATE INDEX "sucesos_pendientes_entregado_en_idx" ON "sucesos_pendientes" USING btree ("entregado_en");
  CREATE INDEX "sucesos_pendientes_updated_at_idx" ON "sucesos_pendientes" USING btree ("updated_at");
  CREATE INDEX "sucesos_pendientes_created_at_idx" ON "sucesos_pendientes" USING btree ("created_at");
  CREATE UNIQUE INDEX "suscripciones_una_viva_por_clienta_idx" ON "suscripciones" USING btree ("clienta_id") WHERE "estado" NOT IN ('dadaDeBaja', 'borrada');
  CREATE UNIQUE INDEX "suscripciones_debitos_un_vigente_idx" ON "suscripciones_debitos" USING btree ("_parent_id") WHERE "vigente";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNoHayDatosDeCobros(db)
  await db.execute(sql`
   DROP TABLE "suscripciones_debitos" CASCADE;
  DROP TABLE "suscripciones_historial" CASCADE;
  DROP TABLE "suscripciones" CASCADE;
  DROP TABLE "cobros_historial" CASCADE;
  DROP TABLE "cobros" CASCADE;
  DROP TABLE "avisos_de_pago" CASCADE;
  DROP TABLE "revisiones_de_cobros" CASCADE;
  DROP TABLE "avisos_enviados" CASCADE;
  DROP TABLE "sucesos_pendientes" CASCADE;
  ALTER TABLE "clientas" DROP COLUMN "anonimizada_en";
  DROP TYPE "public"."enum_suscripciones_debitos_estado";
  DROP TYPE "public"."enum_suscripciones_historial_de";
  DROP TYPE "public"."enum_suscripciones_historial_a";
  DROP TYPE "public"."enum_suscripciones_plan";
  DROP TYPE "public"."enum_suscripciones_periodicidad";
  DROP TYPE "public"."enum_suscripciones_medio";
  DROP TYPE "public"."enum_suscripciones_estado";
  DROP TYPE "public"."enum_suscripciones_cambio_pendiente_plan";
  DROP TYPE "public"."enum_suscripciones_cambio_pendiente_periodicidad";
  DROP TYPE "public"."enum_cobros_historial_de";
  DROP TYPE "public"."enum_cobros_historial_a";
  DROP TYPE "public"."enum_cobros_historial_fuente";
  DROP TYPE "public"."enum_cobros_concepto";
  DROP TYPE "public"."enum_cobros_extra";
  DROP TYPE "public"."enum_cobros_medio";
  DROP TYPE "public"."enum_cobros_estado";
  DROP TYPE "public"."enum_avisos_de_pago_estado";
  DROP TYPE "public"."enum_revisiones_de_cobros_tipo";`)
}
