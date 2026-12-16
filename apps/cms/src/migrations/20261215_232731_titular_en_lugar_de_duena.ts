import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * El perfil protegido de quien es titular de un cliente (clave `duenaClienta`) pasa de llamarse
 * «Dueña» a «Titular», y su descripción dice «un cliente» en lugar de «una clienta». Solo cambian
 * `nombre` y `descripcion`: la clave interna, el tipo, la protección y las personas que lo tienen
 * siguen igual. «Dueño de Axs» no se toca.
 *
 * Es una migración de datos: `payload migrate:create titular_en_lugar_de_duena` (Payload 3.93.0,
 * contra una base `axs_verif_*` propia) no detectó cambios de esquema y generó solo el archivo
 * vacío y la copia del esquema, que es idéntica a la de `20261215_025047_parametros`. Las
 * sentencias son a mano. Cada `UPDATE` busca el perfil por su clave y exige el valor de partida,
 * así que aplicarla o revertirla dos veces no hace nada la segunda vez, y un nombre que alguien
 * cambiara a mano en la base no se pisa. `perfiles.nombre` es único: si otro perfil (sin esa clave) ya se llama
 * como el nombre de destino, pasa a llamarse «<nombre> (anterior <id>)», como hace `adoptarPermisos.ts` con lo que
 * ocupa un nombre, y queda un aviso en el registro de Payload. Sin eso el `UPDATE` falla y la migración que
 * corre al arrancar también. Las entradas del registro de cambios que ya guardaron
 * «Dueña» se quedan como están: el registro no se reescribe.
 */

/**
 * Aparta al perfil que no es el protegido pero ya tiene `nombreDeDestino`, solo si el protegido va a
 * pasar de `nombreDeOrigen` a ese nombre.
 */
async function apartarElNombre(
  { db, payload }: Pick<MigrateUpArgs, 'db' | 'payload'>,
  nombreDeOrigen: string,
  nombreDeDestino: string,
): Promise<void> {
  const { rows } = await db.execute(sql`
    UPDATE "perfiles"
    SET "nombre" = "nombre" || ' (anterior ' || "id" || ')'
    WHERE "nombre" = ${nombreDeDestino}
      AND "clave" IS DISTINCT FROM 'duenaClienta'
      AND EXISTS (SELECT 1 FROM "perfiles" WHERE "clave" = 'duenaClienta' AND "nombre" = ${nombreDeOrigen})
    RETURNING "id", "nombre";`)
  for (const fila of rows) {
    payload.logger.warn(
      `El perfil con id ${String(fila['id'])} ocupaba el nombre «${nombreDeDestino}» y pasa a llamarse «${String(fila['nombre'])}».`,
    )
  }
}

export async function up(args: MigrateUpArgs): Promise<void> {
  await apartarElNombre(args, 'Dueña', 'Titular')
  await args.db.execute(sql`
    UPDATE "perfiles"
    SET "nombre" = 'Titular', "descripcion" = 'Todos los permisos de un cliente. No se edita ni se borra.'
    WHERE "clave" = 'duenaClienta' AND "nombre" = 'Dueña';`)
}

export async function down(args: MigrateDownArgs): Promise<void> {
  await apartarElNombre(args, 'Titular', 'Dueña')
  await args.db.execute(sql`
    UPDATE "perfiles"
    SET "nombre" = 'Dueña', "descripcion" = 'Todos los permisos de una clienta. No se edita ni se borra.'
    WHERE "clave" = 'duenaClienta' AND "nombre" = 'Titular';`)
}
