import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaColumna, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los pedidos de arrepentimiento sin sesión (tarea 21b del proyecto de suscripciones y cobros, sección 14, D55, D88): la tabla
 * `pedidos_de_arrepentimiento` (cuándo se pidió, el correo y el sitio tal como llegaron, la suscripción si coincidió, el código del
 * trámite, la huella del token, cuándo vence y cuándo se usó) y, en `parametros`, los textos de la página del enlace (`cobros.paginaDelArrepentimiento`) y el
 * correo `arrepentimientoFueraDePlazo`, con sus valores iniciales como valor por defecto.
 *
 * Las sentencias son las que genera `payload migrate:create` (Payload 3.93.0) sobre la cadena anterior, y su `.json` es el que escribió
 * el mismo comando (el `prevId` queda en ceros, como en todas). El nombre va después de `20261228_181500_diseno_empezado`. Sin
 * identificadores de 64 caracteres o más.
 *
 * `down()` suelta la tabla y las columnas: se niega, antes de tocar nada, si hay algún pedido o si alguno de los textos nuevos ya no es el
 * inicial (`comprobarQueNoHayPedidosDeArrepentimiento`, D52): se perderían el registro de los pedidos, que la norma pide guardar, o lo que
 * Axs escribió. Es la última registrada, así que es la primera que baja: corre antes la comprobación de toda la tanda
 * (`comprobarQueLaTandaPuedeBajar`, D91 del molde de marca personal), que trae la suya en primer lugar.
 *
 * Las columnas de `parametros` viven en la tabla que crea `_parametros` (proyecto del panel) y la tabla nueva apunta a `suscripciones`, que
 * crea `20261228_041500_suscripciones_y_cobros`: esta baja antes y sube después en todo test que baje y suba aquellas.
 */

/**
 * Las columnas de texto que agrega en `parametros`, con su valor inicial: el mismo de las sentencias de `up()`, escrito acá y no leído de
 * `cobros/textos.ts`, así cambiar un valor inicial más adelante no cambia lo que esta migración compara.
 */
const TEXTOS_NUEVOS: readonly (readonly [string, string])[] = [
  ['cobros_pagina_del_arrepentimiento_explicacion', 'Si confirmás, tu sitio sale del aire en este momento y te escribimos para devolverte lo que pagaste.'],
  ['cobros_pagina_del_arrepentimiento_boton', 'Confirmar el arrepentimiento'],
  ['cobros_pagina_del_arrepentimiento_hecho', 'Listo: tu arrepentimiento quedó registrado y el sitio ya salió del aire. Te escribimos por la devolución.'],
  ['cobros_correos_arrepentimiento_fuera_de_plazo_asunto', 'Recibimos tu pedido de arrepentimiento'],
  [
    'cobros_correos_arrepentimiento_fuera_de_plazo_cuerpo',
    'Hola {cliente}. Recibimos tu pedido de arrepentimiento de la contratación de {sitio}. Tu código de trámite es {codigo}. No lo podemos tomar, por el motivo que va abajo, y tu sitio sigue como hasta ahora. Si querés irte, podés darlo de baja desde tu panel: {enlace}',
  ],
]

function totalDe(rows: unknown[]): number {
  return Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
}

/**
 * Lanza, sin cambiar nada, si hay algún pedido de arrepentimiento o si un texto nuevo de `parametros` no es el inicial: soltarlos los
 * perdería. Sin la tabla ni las columnas (ya bajó), nada.
 */
export async function comprobarQueNoHayPedidosDeArrepentimiento(db: MigrateDownArgs['db']): Promise<void> {
  if (await existeLaTabla(db, 'pedidos_de_arrepentimiento')) {
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM "pedidos_de_arrepentimiento"`)
    if (totalDe(rows) > 0) {
      throw new Error(
        'No se puede revertir los pedidos de arrepentimiento: la tabla «pedidos_de_arrepentimiento» tiene datos. Revertir borraría cobros o registros.',
      )
    }
  }
  for (const [columna, inicial] of TEXTOS_NUEVOS) {
    if (!(await existeLaColumna(db, 'parametros', columna))) continue
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM "parametros" WHERE ${sql.identifier(columna)} IS DISTINCT FROM ${inicial}`)
    if (totalDe(rows) > 0) {
      throw new Error('No se puede revertir los pedidos de arrepentimiento: la tabla «parametros» tiene datos. Revertir borraría cobros o registros.')
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "pedidos_de_arrepentimiento" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"pedido_en" timestamp(3) with time zone NOT NULL,
  	"correo" varchar NOT NULL,
  	"sitio" varchar NOT NULL,
  	"suscripcion_id" integer,
  	"codigo" varchar NOT NULL,
  	"huella_del_token" varchar,
  	"vence_en" timestamp(3) with time zone,
  	"usado_en" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "parametros" ADD COLUMN "cobros_pagina_del_arrepentimiento_explicacion" varchar DEFAULT 'Si confirmás, tu sitio sale del aire en este momento y te escribimos para devolverte lo que pagaste.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_pagina_del_arrepentimiento_boton" varchar DEFAULT 'Confirmar el arrepentimiento' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_pagina_del_arrepentimiento_hecho" varchar DEFAULT 'Listo: tu arrepentimiento quedó registrado y el sitio ya salió del aire. Te escribimos por la devolución.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_arrepentimiento_fuera_de_plazo_asunto" varchar DEFAULT 'Recibimos tu pedido de arrepentimiento' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_arrepentimiento_fuera_de_plazo_cuerpo" varchar DEFAULT 'Hola {cliente}. Recibimos tu pedido de arrepentimiento de la contratación de {sitio}. Tu código de trámite es {codigo}. No lo podemos tomar, por el motivo que va abajo, y tu sitio sigue como hasta ahora. Si querés irte, podés darlo de baja desde tu panel: {enlace}' NOT NULL;
  ALTER TABLE "pedidos_de_arrepentimiento" ADD CONSTRAINT "pedidos_de_arrepentimiento_suscripcion_id_suscripciones_id_fk" FOREIGN KEY ("suscripcion_id") REFERENCES "public"."suscripciones"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pedidos_de_arrepentimiento_pedido_en_idx" ON "pedidos_de_arrepentimiento" USING btree ("pedido_en");
  CREATE INDEX "pedidos_de_arrepentimiento_suscripcion_idx" ON "pedidos_de_arrepentimiento" USING btree ("suscripcion_id");
  CREATE UNIQUE INDEX "pedidos_de_arrepentimiento_codigo_idx" ON "pedidos_de_arrepentimiento" USING btree ("codigo");
  CREATE UNIQUE INDEX "pedidos_de_arrepentimiento_huella_del_token_idx" ON "pedidos_de_arrepentimiento" USING btree ("huella_del_token");
  CREATE INDEX "pedidos_de_arrepentimiento_updated_at_idx" ON "pedidos_de_arrepentimiento" USING btree ("updated_at");
  CREATE INDEX "pedidos_de_arrepentimiento_created_at_idx" ON "pedidos_de_arrepentimiento" USING btree ("created_at");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNoHayPedidosDeArrepentimiento(db)
  await db.execute(sql`
   DROP TABLE "pedidos_de_arrepentimiento" CASCADE;
  ALTER TABLE "parametros" DROP COLUMN "cobros_pagina_del_arrepentimiento_explicacion";
  ALTER TABLE "parametros" DROP COLUMN "cobros_pagina_del_arrepentimiento_boton";
  ALTER TABLE "parametros" DROP COLUMN "cobros_pagina_del_arrepentimiento_hecho";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_arrepentimiento_fuera_de_plazo_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_arrepentimiento_fuera_de_plazo_cuerpo";`)
}
