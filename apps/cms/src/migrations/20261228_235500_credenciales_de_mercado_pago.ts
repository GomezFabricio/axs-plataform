import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Las credenciales de Mercado Pago de Axs desde el panel (tarea 25 del proyecto de suscripciones y cobros, D92): la tabla del global
 * `credenciales-de-mercado-pago` (el token de acceso y la clave de los avisos, cifrados, con lo que muestra el panel al lado y el id de la
 * cuenta de Mercado Pago del token, D95), el permiso
 * `cobros.configurarCredenciales` en el tipo enumerado de los permisos de un perfil y el objeto `credencialesDeMercadoPago` en el del
 * registro de parámetros. Ningún perfil cambia: el Dueño de Axs recibe el permiso por ser dueño (`aportesDelPerfil`). Nada usa los
 * valores nuevos en esta migración: Postgres no deja usar un valor nuevo de un tipo enumerado en la misma transacción que lo agrega (D39
 * del molde de perfumerías).
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) contra la cadena anterior, y su `.json` es el del comando. Cambios a
 * mano: los tipos se importan con `import type`, se quitaron los parámetros sin uso y `down()` empieza con las comprobaciones. La columna
 * `access_token_cuenta` (D95) se sumó a esta misma migración, que todavía no se había subido a ninguna rama compartida, con la forma que da
 * el comando para un `text` sin valor por defecto, en su `.json` también. El nombre va
 * después de `20261228_231500_franja_del_debito_sin_autorizar`. Sin identificadores de 64 caracteres o más.
 *
 * `down()` se niega, antes de tocar nada:
 * - si hay credenciales guardadas (`comprobarQueNoHayCredencialesGuardadas`, D52): soltar la tabla las perdería. Borrarlas desde el panel no
 *   alcanza para bajar: el borrado deja su entrada en el registro, y la negativa de abajo la encuentra.
 * - si alguna fila usa un valor que agregó (`comprobarQueNingunaFilaUsaLosValoresNuevos`, D55 del proyecto 4): un perfil con el permiso se
 *   cambia a mano; una entrada del registro de parámetros de las credenciales no se edita ni se borra, así que con una puesta esta
 *   migración ya no baja.
 * Es la última registrada, así que es la primera que baja: corre antes la comprobación de toda la tanda (`comprobarQueLaTandaPuedeBajar`,
 * D91 del molde de marca personal), que trae las suyas en primer lugar.
 *
 * Los dos tipos los rearman también migraciones anteriores con listas fijas (`20261227_231500_cobros_permisos_valores` y otras para los
 * permisos, `20261228_021500_parametros_de_cobros` para el registro): en toda reversión que baje una de ellas, esta baja antes y sube
 * después.
 */

export const MENSAJE_DE_LAS_CREDENCIALES_GUARDADAS = 'No se puede revertir: ya se guardaron credenciales de Mercado Pago desde el panel.'

/**
 * Las columnas que `down()` vuelve al tipo de antes, con el valor que esta migración agregó a ese tipo. Un test compara la lista con las
 * columnas de la base que usan cada tipo (`migracion-credenciales-de-mercado-pago.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; tipo: string; valores: readonly string[] }> = [
  { tabla: 'perfiles_permisos', columna: 'value', tipo: 'enum_perfiles_permisos', valores: ['cobros.configurarCredenciales'] },
  { tabla: 'cambios_de_parametros', columna: 'objeto', tipo: 'enum_cambios_de_parametros_objeto', valores: ['credencialesDeMercadoPago'] },
]

/** Lanza, sin cambiar nada, si hay un token o una clave de avisos guardados. Sin la tabla, nada. */
export async function comprobarQueNoHayCredencialesGuardadas(db: MigrateDownArgs['db']): Promise<void> {
  if (!(await existeLaTabla(db, 'credenciales_de_mercado_pago'))) return
  const { rows } = await db.execute(sql`
    SELECT count(*)::int AS total FROM "credenciales_de_mercado_pago"
    WHERE "access_token_cifrado" IS NOT NULL OR "secreto_de_avisos_cifrado" IS NOT NULL`)
  const total = Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
  if (total > 0) throw new Error(MENSAJE_DE_LAS_CREDENCIALES_GUARDADAS)
}

/**
 * Lanza, sin cambiar nada, si alguna fila usa un valor que agregó esta migración: con él puesto, volver el tipo al de antes falla. Un perfil
 * se cambia a mano; el registro no se edita ni se borra. Una tabla que ya no está (la del registro la suelta `_parametros_de_cobros` en
 * una reversión que baja la tanda) no tiene nada que mirar.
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
    if (typeof valor !== 'string') continue
    if (tabla === 'cambios_de_parametros') {
      throw new Error('No se pueden revertir las credenciales de Mercado Pago: la tabla «cambios_de_parametros» tiene datos. Revertir borraría cobros o registros.')
    }
    throw new Error(
      `No se pueden revertir las credenciales de Mercado Pago: la tabla «${tabla}» usa el valor «${valor}» en «${columna}», que agregó esta migración. Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
    )
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_perfiles_permisos" ADD VALUE 'cobros.configurarCredenciales' BEFORE 'precios.editar';
  ALTER TYPE "public"."enum_cambios_de_parametros_objeto" ADD VALUE 'credencialesDeMercadoPago';
  CREATE TABLE "credenciales_de_mercado_pago" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"access_token_cifrado" varchar,
  	"access_token_terminacion" varchar,
  	"access_token_es_de_prueba" boolean,
  	"access_token_cuenta" varchar,
  	"access_token_cambiado_por" varchar,
  	"access_token_cambiado_en" timestamp(3) with time zone,
  	"secreto_de_avisos_cifrado" varchar,
  	"secreto_de_avisos_terminacion" varchar,
  	"secreto_de_avisos_cambiado_por" varchar,
  	"secreto_de_avisos_cambiado_en" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await comprobarQueNoHayCredencialesGuardadas(db)
  await comprobarQueNingunaFilaUsaLosValoresNuevos(db)
  await db.execute(sql`
   DROP TABLE "credenciales_de_mercado_pago" CASCADE;
  ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_perfiles_permisos";
  CREATE TYPE "public"."enum_perfiles_permisos" AS ENUM('clientas.ver', 'clientas.crear', 'clientas.editar', 'clientas.borrar', 'personas.ver', 'personas.crear', 'personas.editar', 'personas.borrar', 'personas.asignarPerfiles', 'perfiles.ver', 'perfiles.crear', 'perfiles.editar', 'perfiles.borrar', 'fotos.ver', 'fotos.subir', 'fotos.editar', 'fotos.borrar', 'videos.ver', 'videos.subir', 'videos.editar', 'videos.borrar', 'sitio.ver', 'sitio.editar', 'sitio.publicar', 'productos.ver', 'productos.editar', 'registro.ver', 'parametros.ver', 'parametros.editar', 'cobros.ver', 'cobros.pagar', 'cobros.darDeBaja', 'cobros.administrar', 'cobros.confirmarTransferencias', 'precios.editar', 'cupones.editar');
  ALTER TABLE "perfiles_permisos" ALTER COLUMN "value" SET DATA TYPE "public"."enum_perfiles_permisos" USING "value"::"public"."enum_perfiles_permisos";
  ALTER TABLE "cambios_de_parametros" ALTER COLUMN "objeto" SET DATA TYPE text;
  DROP TYPE "public"."enum_cambios_de_parametros_objeto";
  CREATE TYPE "public"."enum_cambios_de_parametros_objeto" AS ENUM('parametros', 'listaDePrecios');
  ALTER TABLE "cambios_de_parametros" ALTER COLUMN "objeto" SET DATA TYPE "public"."enum_cambios_de_parametros_objeto" USING "objeto"::"public"."enum_cambios_de_parametros_objeto";`)
}
