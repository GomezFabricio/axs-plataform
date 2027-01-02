import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Los parámetros de cobros y su registro de cambios (tarea 5 del proyecto de suscripciones y cobros, secciones 6 y 17 del diseño):
 * las columnas del grupo `cobros` del global `parametros` (los días y las horas con su valor inicial, los datos de la
 * transferencia y el correo de los avisos para Axs, que quedan vacíos, el texto de la página neutra, el de cada franja del panel y
 * el asunto y el cuerpo de cada correo) y la tabla `cambios_de_parametros`, con su tipo enumerado. Los valores por defecto de las
 * columnas son los de `cobros/textos.ts` y de `Parametros.ts`: la fila que ya existe los toma sin que nadie los cargue, y un test
 * compara las dos listas.
 *
 * Generada con `payload migrate:create parametros_de_cobros` (Payload 3.93.0), contra una base `axs_verif_*` con todas las
 * anteriores aplicadas. Cambios a mano: los tipos se importan con `import type` y se quitaron los parámetros sin uso; la
 * comprobación de `down()`; y el nombre, que va después de `20261228_001500_listas_y_cupones` (el CLI le puso la fecha de la
 * corrida). Su `.json` es el que generó el CLI. Sin identificadores de 64 caracteres o más.
 *
 * `down()` suelta las columnas y la tabla, pero antes se niega, sin tocar nada, si `cambios_de_parametros` tiene alguna entrada
 * (D52): un parámetro o un precio que Axs cambió por la API deja su entrada, y soltarlas borraría el registro y los valores que
 * Axs eligió, que no vuelven al subir de nuevo. Es una migración de la tanda de D91 del molde de marca personal: `down()` empieza
 * por las negativas de toda la tanda (`comprobarQueLaTandaPuedeBajar`), que incluye esta en primer lugar.
 */

/**
 * Lanza, sin cambiar nada, si `cambios_de_parametros` tiene alguna entrada: revertir las soltaría junto con los valores de los
 * parámetros que cambiaron. El mensaje dice la tabla.
 */
export async function comprobarQueNoHayCambiosDeParametros(db: MigrateDownArgs['db']): Promise<void> {
  const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM "cambios_de_parametros"`)
  if (Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0) > 0) {
    throw new Error(
      'No se puede revertir el registro de cambios de parámetros: la tabla «cambios_de_parametros» tiene datos. Revertir borraría cobros o registros.',
    )
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cambios_de_parametros_objeto" AS ENUM('parametros', 'listaDePrecios');
  CREATE TABLE "cambios_de_parametros" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"objeto" "enum_cambios_de_parametros_objeto" NOT NULL,
  	"referencia" varchar,
  	"campo" varchar NOT NULL,
  	"antes" jsonb,
  	"despues" jsonb,
  	"autor_id" integer,
  	"por_sistema" boolean,
  	"correo_del_autor" varchar,
  	"en" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "parametros" ADD COLUMN "cobros_dias_de_gracia" numeric DEFAULT 7 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_dias_de_conservacion" numeric DEFAULT 60 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_dias_de_aviso_antes_de_borrar" numeric DEFAULT 7 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_dias_de_aviso_de_aumento" numeric DEFAULT 30 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_dias_de_arrepentimiento" numeric DEFAULT 10 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_dias_de_aviso_de_renovacion" numeric DEFAULT 5 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_horas_de_un_link_de_pago" numeric DEFAULT 72 NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_datos_de_transferencia" varchar;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correo_de_avisos_de_axs" varchar;
  ALTER TABLE "parametros" ADD COLUMN "cobros_texto_del_sitio_no_disponible" varchar DEFAULT 'Este sitio no está disponible por ahora.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_textos_de_la_franja_en_gracia" varchar DEFAULT 'Tu pago no entró. Tu sitio sigue en el aire unos días: pagá desde acá para que no se pause.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_textos_de_la_franja_pausada" varchar DEFAULT 'Tu sitio está pausado y los visitantes ven una página neutra. Pagá desde acá y vuelve a estar en el aire al instante.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_textos_de_la_franja_vencida" varchar DEFAULT 'Tu suscripción venció. Pagá desde acá para recuperar tu sitio antes de que se borre su contenido.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_pago_recibido_asunto" varchar DEFAULT 'Recibimos tu pago' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_pago_recibido_cuerpo" varchar DEFAULT 'Hola {cliente}. Recibimos tu pago de {monto} por {sitio}. Tu sitio queda pagado hasta el {fecha}. Gracias por seguir con nosotros.' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_cobro_fallido_asunto" varchar DEFAULT 'No pudimos cobrar tu suscripción' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_cobro_fallido_cuerpo" varchar DEFAULT 'Hola {cliente}. No pudimos cobrar {monto} por {sitio}. Tu sitio sigue en el aire hasta el {fecha}. Revisá tu tarjeta o cambiá el medio de pago desde tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_sitio_pausado_asunto" varchar DEFAULT 'Pausamos tu sitio' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_sitio_pausado_cuerpo" varchar DEFAULT 'Hola {cliente}. Como el pago de {sitio} no entró, el sitio está pausado y quien lo visita ve una página neutra. En cuanto entre el pago vuelve a estar en el aire. Pagá desde tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_aviso_de_borrado_asunto" varchar DEFAULT 'Vamos a borrar el contenido de tu sitio' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_aviso_de_borrado_cuerpo" varchar DEFAULT 'Hola {cliente}. El contenido de {sitio} se borra el {fecha} si no se regulariza el pago. Antes de esa fecha podés descargarlo desde tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_renovacion_por_transferencia_asunto" varchar DEFAULT 'Se acerca tu próximo pago' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_renovacion_por_transferencia_cuerpo" varchar DEFAULT 'Hola {cliente}. {sitio} está pagado hasta el {fecha}. Para renovar, transferí {monto} y avisanos desde tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_transferencia_rechazada_asunto" varchar DEFAULT 'No pudimos confirmar tu transferencia' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_transferencia_rechazada_cuerpo" varchar DEFAULT 'Hola {cliente}. No encontramos la transferencia de {monto} por {sitio}. Revisá los datos y volvé a informarla desde tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_aumento_asunto" varchar DEFAULT 'Cambia el precio de tu suscripción' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_aumento_cuerpo" varchar DEFAULT 'Hola {cliente}. Desde el {fecha} la suscripción de {sitio} pasa a {monto} por período. El detalle está en tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_fin_del_descuento_asunto" varchar DEFAULT 'Termina el descuento de tu suscripción' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_fin_del_descuento_cuerpo" varchar DEFAULT 'Hola {cliente}. El descuento de la suscripción de {sitio} termina el {fecha}. Desde ahí pagás {monto} por período. El detalle está en tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_baja_confirmada_asunto" varchar DEFAULT 'Confirmamos la baja de tu sitio' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_baja_confirmada_cuerpo" varchar DEFAULT 'Hola {cliente}. Confirmamos la baja de {sitio}. El sitio sigue en el aire hasta el {fecha}. Podés descargar tu contenido desde tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_arrepentimiento_pedido_asunto" varchar DEFAULT 'Confirmá tu arrepentimiento' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_arrepentimiento_pedido_cuerpo" varchar DEFAULT 'Hola {cliente}. Pediste arrepentirte de la contratación de {sitio}. Tu código de trámite es {codigo}. Para confirmarlo entrá a este enlace, que vale hasta el {fecha}: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_arrepentimiento_recibido_asunto" varchar DEFAULT 'Recibimos tu arrepentimiento' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_arrepentimiento_recibido_cuerpo" varchar DEFAULT 'Hola {cliente}. Recibimos tu arrepentimiento de la contratación de {sitio} y el sitio ya salió del aire. Te escribimos por la devolución de {monto}. El detalle está en tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_resumen_mensual_asunto" varchar DEFAULT 'Tu resumen del mes' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_resumen_mensual_cuerpo" varchar DEFAULT 'Hola {cliente}. Así quedó {sitio} este mes: está pagado hasta el {fecha} y el próximo cobro es de {monto}. El detalle está en tu panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_transferencia_informada_asunto" varchar DEFAULT 'Una transferencia para confirmar' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_transferencia_informada_cuerpo" varchar DEFAULT '{cliente} informó una transferencia de {monto} por {sitio} el {fecha}. Confirmala o rechazala desde el panel: {enlace}' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_resumen_semanal_asunto" varchar DEFAULT 'Resumen semanal de cobros' NOT NULL;
  ALTER TABLE "parametros" ADD COLUMN "cobros_correos_resumen_semanal_cuerpo" varchar DEFAULT 'Esta semana hay cobros para revisar y suscripciones que cambiaron de estado. Entrá a verlos: {enlace}' NOT NULL;
  ALTER TABLE "cambios_de_parametros" ADD CONSTRAINT "cambios_de_parametros_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "cambios_de_parametros_autor_idx" ON "cambios_de_parametros" USING btree ("autor_id");
  CREATE INDEX "cambios_de_parametros_en_idx" ON "cambios_de_parametros" USING btree ("en");
  CREATE INDEX "cambios_de_parametros_updated_at_idx" ON "cambios_de_parametros" USING btree ("updated_at");
  CREATE INDEX "cambios_de_parametros_created_at_idx" ON "cambios_de_parametros" USING btree ("created_at");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNoHayCambiosDeParametros(db)
  await db.execute(sql`
   DROP TABLE "cambios_de_parametros" CASCADE;
  ALTER TABLE "parametros" DROP COLUMN "cobros_dias_de_gracia";
  ALTER TABLE "parametros" DROP COLUMN "cobros_dias_de_conservacion";
  ALTER TABLE "parametros" DROP COLUMN "cobros_dias_de_aviso_antes_de_borrar";
  ALTER TABLE "parametros" DROP COLUMN "cobros_dias_de_aviso_de_aumento";
  ALTER TABLE "parametros" DROP COLUMN "cobros_dias_de_arrepentimiento";
  ALTER TABLE "parametros" DROP COLUMN "cobros_dias_de_aviso_de_renovacion";
  ALTER TABLE "parametros" DROP COLUMN "cobros_horas_de_un_link_de_pago";
  ALTER TABLE "parametros" DROP COLUMN "cobros_datos_de_transferencia";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correo_de_avisos_de_axs";
  ALTER TABLE "parametros" DROP COLUMN "cobros_texto_del_sitio_no_disponible";
  ALTER TABLE "parametros" DROP COLUMN "cobros_textos_de_la_franja_en_gracia";
  ALTER TABLE "parametros" DROP COLUMN "cobros_textos_de_la_franja_pausada";
  ALTER TABLE "parametros" DROP COLUMN "cobros_textos_de_la_franja_vencida";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_pago_recibido_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_pago_recibido_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_cobro_fallido_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_cobro_fallido_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_sitio_pausado_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_sitio_pausado_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_aviso_de_borrado_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_aviso_de_borrado_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_renovacion_por_transferencia_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_renovacion_por_transferencia_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_transferencia_rechazada_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_transferencia_rechazada_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_aumento_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_aumento_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_fin_del_descuento_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_fin_del_descuento_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_baja_confirmada_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_baja_confirmada_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_arrepentimiento_pedido_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_arrepentimiento_pedido_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_arrepentimiento_recibido_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_arrepentimiento_recibido_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_resumen_mensual_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_resumen_mensual_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_transferencia_informada_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_transferencia_informada_cuerpo";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_resumen_semanal_asunto";
  ALTER TABLE "parametros" DROP COLUMN "cobros_correos_resumen_semanal_cuerpo";
  DROP TYPE "public"."enum_cambios_de_parametros_objeto";`)
}
