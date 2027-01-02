import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Los parámetros del alta con vista previa (tarea 4 del proyecto del alta con vista previa, sección 17 del diseño, D71 y D72): las
 * columnas del grupo `altas` del global `parametros` (la casilla del alta sola, los ocho números, las condiciones y el asunto y el
 * cuerpo de cada uno de los siete correos, todos con su valor inicial) y la tabla de los rubros abiertos, un `select` con `hasMany`.
 * Los valores por defecto de las columnas son los de `altas/textos.ts` y de `Parametros.ts`: la fila que ya existe los toma sin que
 * nadie los cargue, y un test compara las dos listas. Los rubros no tienen valor por defecto en la base: la fila que ya existe recibe
 * acá, uno por uno, todos los moldes genéricos (sin eso, el global la leería con la lista vacía y no la dejaría guardar).
 *
 * Generada con `payload migrate:create parametros_de_altas` (Payload 3.93.0), contra una base `axs_verif_*` con todas las anteriores
 * aplicadas. Cambios a mano: los tipos se importan con `import type` y se quitaron los parámetros sin uso; la carga de los rubros de
 * la fila que ya existe; y la comprobación de `down()`. Su `.json` es el que generó el CLI. Va después de
 * `20261229_034427_permisos_de_altas_valores`. Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta las columnas y la tabla, y con ellas lo que Axs eligió: antes se niega, sin tocar nada, si alguna columna del grupo
 * o la lista de rubros no tiene el valor inicial (D55 del proyecto 4). Un parámetro se deja como estaba a mano, desde el panel. Es una
 * migración de la tanda (D66 del proyecto de cobros y D71): su negativa va primera en `NEGATIVAS` y `down()` empieza por las de toda
 * la tanda (`comprobarQueLaTandaPuedeBajar`). Va después de la de los permisos de altas, así que baja antes que ella. El registro de
 * cambios de parámetros (`cambios-de-parametros`) no se toca: lo protege la migración de los parámetros de cobros.
 */

/**
 * Las columnas de `parametros` que agrega esta migración, con las que `down()` compara el valor inicial. Un test las compara con las
 * columnas `altas_*` de la base.
 */
export const COLUMNAS_DEL_GRUPO_ALTAS: readonly string[] = [
  'altas_alta_sola_abierta',
  'altas_dias_de_la_vista_previa',
  'altas_horas_de_una_vista_previa_no_reabierta',
  'altas_consultas_por_dia_sin_agrupar',
  'altas_altas_por_direccion_por_dia',
  'altas_consultas_por_direccion_por_dia',
  'altas_vistas_previas_abiertas_maximas',
  'altas_horas_de_la_clave_de_los_accesos',
  'altas_dias_de_conservacion_de_consultas',
  'altas_condiciones',
  'altas_correos_accesos_asunto',
  'altas_correos_accesos_cuerpo',
  'altas_correos_transferencia_rechazada_del_alta_asunto',
  'altas_correos_transferencia_rechazada_del_alta_cuerpo',
  'altas_correos_consultas_del_dia_asunto',
  'altas_correos_consultas_del_dia_cuerpo',
  'altas_correos_enlace_de_alta_asunto',
  'altas_correos_enlace_de_alta_cuerpo',
  'altas_correos_alta_pagada_asunto',
  'altas_correos_alta_pagada_cuerpo',
  'altas_correos_consulta_recibida_asunto',
  'altas_correos_consulta_recibida_cuerpo',
  'altas_correos_tope_de_vistas_previas_asunto',
  'altas_correos_tope_de_vistas_previas_cuerpo',
]

/** Los rubros abiertos con los que nace el global: todos los moldes genéricos (D72), en el orden de `CLAVES_DE_MOLDE_GENERICO`. */
const RUBROS_INICIALES: readonly string[] = ['marcaPersonal', 'perfumes']

const MENSAJE = 'Los parámetros del alta cambiaron: esta migración no se revierte.'

/**
 * Lanza, sin cambiar nada, si algún parámetro del alta no tiene su valor inicial: soltar la columna lo perdería y no vuelve al subir
 * de nuevo. Compara cada columna con su propio valor por defecto, el que puso `up()` (así no hay una segunda copia de los valores que
 * se pueda desviar), y los rubros abiertos con todos los moldes genéricos, sin mirar el orden. Sin ninguna fila en `parametros` no hay
 * nada que mirar. El mensaje dice qué columna cambió.
 */
export async function comprobarQueLosParametrosDelAltaSonLosIniciales(db: MigrateDownArgs['db']): Promise<void> {
  for (const columna of COLUMNAS_DEL_GRUPO_ALTAS) {
    const { rows } = await db.execute(sql`
      SELECT column_default AS valor FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'parametros' AND column_name = ${columna}`)
    const porDefecto = (rows[0] as { valor?: unknown } | undefined)?.valor
    // Sin columna o sin valor por defecto no hay con qué comparar.
    if (typeof porDefecto !== 'string') continue
    // El valor por defecto es una expresión de la propia base (`7`, `true`, `'texto'::character varying`), no un dato de nadie.
    const { rows: distintas } = await db.execute(
      sql`SELECT 1 FROM "parametros" WHERE ${sql.identifier(columna)} IS DISTINCT FROM ${sql.raw(porDefecto)} LIMIT 1`,
    )
    if (distintas.length > 0) {
      throw new Error(
        `${MENSAJE} El valor de «${columna}» no es el inicial: dejalo como estaba desde los parámetros del panel y probá de nuevo.`,
      )
    }
  }
  const lista = sql.join(
    RUBROS_INICIALES.map((rubro) => sql`${rubro}`),
    sql`, `,
  )
  const { rows: rubros } = await db.execute(sql`
    SELECT 1 FROM "parametros_altas_rubros_abiertos"
    GROUP BY "parent_id"
    HAVING array_agg("value"::text ORDER BY "value"::text) <> ARRAY[${lista}]::text[]
    LIMIT 1`)
  if (rubros.length > 0) {
    throw new Error(`${MENSAJE} Los rubros abiertos no son todos los iniciales: abrilos de nuevo desde los parámetros del panel y probá de nuevo.`)
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_parametros_altas_rubros_abiertos" AS ENUM('marcaPersonal', 'perfumes');
  CREATE TABLE "parametros_altas_rubros_abiertos" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_parametros_altas_rubros_abiertos",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "parametros" ADD COLUMN "altas_alta_sola_abierta" boolean DEFAULT true NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_dias_de_la_vista_previa" numeric DEFAULT 7 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_horas_de_una_vista_previa_no_reabierta" numeric DEFAULT 24 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_consultas_por_dia_sin_agrupar" numeric DEFAULT 10 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_altas_por_direccion_por_dia" numeric DEFAULT 5 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_consultas_por_direccion_por_dia" numeric DEFAULT 5 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_vistas_previas_abiertas_maximas" numeric DEFAULT 300 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_horas_de_la_clave_de_los_accesos" numeric DEFAULT 72 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_dias_de_conservacion_de_consultas" numeric DEFAULT 180 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_condiciones" varchar DEFAULT 'Estas condiciones rigen el sitio que armás con Axs y que ves en tu vista previa. Antes de pagar, leelas con calma.

1. Qué contratás. Un sitio web con el diseño que elegiste, publicado en una dirección de Axs, y un panel para que cargues y cambies tu contenido sin depender de nadie. Las fotos, los textos y los productos los cargás después, desde tu panel.

2. Cuánto y cómo se paga. El precio es el que ves en la pantalla de pago, por mes o por año, según lo que elijas. Se paga con tarjeta o con Mercado Pago, con débito automático, o por transferencia. Si un pago no entra, tu sitio sigue en el aire unos días y después se pausa hasta que se regularice.

3. La vista previa. Tu vista previa se guarda unos días para que la mires y decidas. Si no la pagás, se borra sola, junto con lo que cargaste.

4. Tu contenido. Lo que cargás es tuyo. Axs lo guarda para mostrar tu sitio, y lo borra si dejás de pagar y pasa el plazo de conservación.

5. Arrepentimiento y baja. Podés arrepentirte dentro del plazo que fija la ley, desde el botón de arrepentimiento del sitio de Axs, y te devolvemos lo que pagaste. Podés darte de baja cuando quieras, desde tu panel.

6. Tus datos. Usamos tu nombre y tu correo para darte los accesos y avisarte de tu sitio. No los compartimos con terceros.

7. Cambios. Si estas condiciones cambian, te pedimos que las leas de nuevo antes de pagar.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_accesos_asunto" varchar DEFAULT 'Tus accesos a {marca}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_accesos_cuerpo" varchar DEFAULT 'Hola {nombre}. Tu sitio {marca} ya está pagado y listo para que lo completes. Entrá al panel en {panel} con el correo {correo} y esta contraseña provisoria: {clave}. Vale hasta el {vence}, y al entrar elegís una propia. Para empezar, mirá los primeros pasos: {primerosPasos}. Tu sitio está en {sitio}.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_transferencia_rechazada_del_alta_asunto" varchar DEFAULT 'No pudimos confirmar tu transferencia' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_transferencia_rechazada_del_alta_cuerpo" varchar DEFAULT 'Hola {nombre}. No encontramos la transferencia de {monto} que nos avisaste. El motivo: {motivo}. Tu vista previa sigue guardada: podés volver a pagar desde tu enlace o escribirnos y lo resolvemos.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_consultas_del_dia_asunto" varchar DEFAULT 'Consultas del día: {cantidad}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_consultas_del_dia_cuerpo" varchar DEFAULT 'Ayer llegaron {cantidad} consultas más por el plan a medida, de las que no te avisamos una por una. Quiénes escribieron: {lista}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_enlace_de_alta_asunto" varchar DEFAULT 'Tu vista previa de {marca}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_enlace_de_alta_cuerpo" varchar DEFAULT 'Hola {nombre}. Armamos la vista previa de {marca}. Entrá desde este enlace: {enlace}. Vale hasta el {vence}.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_alta_pagada_asunto" varchar DEFAULT 'Alta pagada: {marca}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_alta_pagada_cuerpo" varchar DEFAULT '{marca} ({rubro}) pagó su sitio. Origen: {origen}. {aviso} Ficha: {ficha}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_consulta_recibida_asunto" varchar DEFAULT 'Consulta nueva de {nombre}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_consulta_recibida_cuerpo" varchar DEFAULT '{nombre} dejó una consulta por el plan a medida. Marca: {marca}. Rubro: {rubro}. Correo: {correo}. WhatsApp: {whatsapp}. Mensaje: {mensaje}. Ficha: {ficha}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_tope_de_vistas_previas_asunto" varchar DEFAULT 'Llegamos al tope de vistas previas' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "altas_correos_tope_de_vistas_previas_cuerpo" varchar DEFAULT 'Hay {tope} vistas previas abiertas y el alta sola no acepta más hasta que venzan o se paguen algunas. Podés subir el tope desde los parámetros.' NOT NULL;
  ALTER TABLE "parametros_altas_rubros_abiertos" ADD CONSTRAINT "parametros_altas_rubros_abiertos_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."parametros"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "parametros_altas_rubros_abiertos_order_idx" ON "parametros_altas_rubros_abiertos" USING btree ("order");
  CREATE INDEX "parametros_altas_rubros_abiertos_parent_idx" ON "parametros_altas_rubros_abiertos" USING btree ("parent_id");
  INSERT INTO "parametros_altas_rubros_abiertos" ("order", "parent_id", "value")
  SELECT "rubros"."orden", "parametros"."id", "rubros"."rubro"::"enum_parametros_altas_rubros_abiertos"
  FROM "parametros" CROSS JOIN (VALUES (1, 'marcaPersonal'), (2, 'perfumes')) AS "rubros" ("orden", "rubro");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueLosParametrosDelAltaSonLosIniciales(db)
  await db.execute(sql`
   DROP TABLE "parametros_altas_rubros_abiertos" CASCADE;
  ALTER TABLE "parametros" DROP COLUMN "altas_alta_sola_abierta";
  ALTER TABLE "parametros" DROP COLUMN "altas_dias_de_la_vista_previa";
  ALTER TABLE "parametros" DROP COLUMN "altas_horas_de_una_vista_previa_no_reabierta";
  ALTER TABLE "parametros" DROP COLUMN "altas_consultas_por_dia_sin_agrupar";
  ALTER TABLE "parametros" DROP COLUMN "altas_altas_por_direccion_por_dia";
  ALTER TABLE "parametros" DROP COLUMN "altas_consultas_por_direccion_por_dia";
  ALTER TABLE "parametros" DROP COLUMN "altas_vistas_previas_abiertas_maximas";
  ALTER TABLE "parametros" DROP COLUMN "altas_horas_de_la_clave_de_los_accesos";
  ALTER TABLE "parametros" DROP COLUMN "altas_dias_de_conservacion_de_consultas";
  ALTER TABLE "parametros" DROP COLUMN "altas_condiciones";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_accesos_asunto";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_accesos_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_transferencia_rechazada_del_alta_asunto";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_transferencia_rechazada_del_alta_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_consultas_del_dia_asunto";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_consultas_del_dia_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_enlace_de_alta_asunto";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_enlace_de_alta_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_alta_pagada_asunto";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_alta_pagada_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_consulta_recibida_asunto";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_consulta_recibida_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_tope_de_vistas_previas_asunto";
  ALTER TABLE "parametros" DROP COLUMN "altas_correos_tope_de_vistas_previas_cuerpo";
  DROP TYPE "public"."enum_parametros_altas_rubros_abiertos";`)
}
