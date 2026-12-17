import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Le da `sitio.publicar` a todo perfil que ya tenía `sitio.editar` (diseño de la biblioteca de secciones,
 * sección 9, y DP18 del plan): hoy editar el sitio es publicarlo, y un perfil armado a mano no tiene que perder
 * nada. Los perfiles dueños no guardan permisos (tienen todos los de su tipo): la Titular lo tiene por su clave.
 * Es SQL a mano sobre el valor que agrega `20261217_060606_permiso_sitio_publicar`; va aparte porque Postgres no
 * deja usar un valor enumerado nuevo en la misma transacción que lo agrega y Payload corre cada migración en la suya.
 *
 * `up()` inserta una fila `sitio.publicar` en `perfiles_permisos` de cada perfil con `sitio.editar` que todavía
 * no la tiene (aplicarla dos veces no repite nada) y renumera las filas de esos perfiles en el orden en que las
 * deja el hook de perfiles al guardar (alfabético, sin mirar mayúsculas ni idioma: `COLLATE "C"`). Un perfil sin
 * `sitio.editar` no recibe nada.
 *
 * `down()` borra todas las filas `sitio.publicar`, también las que alguien haya marcado a mano después: sin el
 * permiso en el tipo, no pueden quedar. `down()` no renumera lo que queda (`up()` sí renumera, arriba): el orden de `perfiles_permisos` solo importa para leerlas.
 *
 * Creada con `payload migrate:create datos_sitio_publicar` (migración en blanco), con el cuerpo escrito a mano.
 * El CLI generó la importación de tipos como valor y parámetros sin uso: se pasó a `import type` y se quitaron,
 * como en las demás.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    WITH "afectados" AS (
      SELECT DISTINCT "editan"."parent_id"
      FROM "perfiles_permisos" AS "editan"
      WHERE "editan"."value" = 'sitio.editar'
        AND NOT EXISTS (
          SELECT 1 FROM "perfiles_permisos" AS "ya"
          WHERE "ya"."parent_id" = "editan"."parent_id" AND "ya"."value" = 'sitio.publicar'
        )
    ),
    "completos" AS (
      SELECT "parent_id", "value"::text AS "valor"
      FROM "perfiles_permisos"
      WHERE "parent_id" IN (SELECT "parent_id" FROM "afectados")
      UNION ALL
      SELECT "parent_id", 'sitio.publicar' FROM "afectados"
    ),
    "numerados" AS (
      SELECT "parent_id", "valor", row_number() OVER (PARTITION BY "parent_id" ORDER BY "valor" COLLATE "C") AS "orden"
      FROM "completos"
    ),
    "renumeradas" AS (
      UPDATE "perfiles_permisos" SET "order" = "numerados"."orden"
      FROM "numerados"
      WHERE "perfiles_permisos"."parent_id" = "numerados"."parent_id"
        AND "perfiles_permisos"."value"::text = "numerados"."valor"
      RETURNING 1
    )
    INSERT INTO "perfiles_permisos" ("order", "parent_id", "value")
    SELECT "orden", "parent_id", 'sitio.publicar'::"enum_perfiles_permisos"
    FROM "numerados"
    WHERE "valor" = 'sitio.publicar';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM "perfiles_permisos" WHERE "value" = 'sitio.publicar';`)
}
