import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar } from '../lib/tandaDeMigraciones'

/**
 * Le da `productos.ver` y `productos.editar` a todo perfil que ya tenía `sitio.editar` (diseño del molde de perfumerías,
 * sección 3): hasta ahora el catálogo era contenido del sitio, y un perfil armado a mano no tiene que poder menos. Los
 * perfiles dueños no guardan permisos (tienen todos los de su tipo): la Titular los tiene por su clave. Es SQL a mano sobre
 * los valores que agrega `20261219_202150_productos_permisos_valores`; va aparte porque Postgres no deja usar un valor
 * enumerado nuevo en la misma transacción que lo agrega. Sigue a `20261217_060621_datos_sitio_publicar`.
 *
 * `up()` inserta, en `perfiles_permisos` de cada perfil con `sitio.editar`, la fila de cada uno de los dos que todavía no
 * tiene (aplicarla dos veces no repite nada), y renumera las filas de esos perfiles en el orden en que las deja el hook de
 * perfiles al guardar (alfabético, sin mirar mayúsculas ni idioma: `COLLATE "C"`). Un perfil sin `sitio.editar` no recibe
 * nada. `productos.editar` requiere `fotos.ver`, que todo perfil con `sitio.editar` ya tiene.
 *
 * `down()` borra todas las filas `productos.*`: sin los permisos en el tipo no pueden quedar, y la de valores, que baja después,
 * se negaría. No renumera lo que queda: el orden de `perfiles_permisos` solo importa para leerlas. Al subir de nuevo, `up()` se
 * los vuelve a dar a todo perfil con `sitio.editar`; por eso, antes de borrar, `comprobarQueLaTandaPuedeBajar` se niega si los
 * guardados no son esos (alguien se los sacó a un perfil que edita, o se los dio a uno que no): bajar y subir no puede cambiar
 * los permisos de nadie (D91 del molde de marca personal).
 *
 * Creada con `payload migrate:create` (migración en blanco), con el cuerpo escrito a mano, como `datos_sitio_publicar`. Su
 * `.json` es el de la de valores: no cambia el esquema.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    WITH "nuevos" AS (
      SELECT DISTINCT "editan"."parent_id", "permiso"."valor"
      FROM "perfiles_permisos" AS "editan"
      CROSS JOIN (VALUES ('productos.ver'), ('productos.editar')) AS "permiso" ("valor")
      WHERE "editan"."value" = 'sitio.editar'
        AND NOT EXISTS (
          SELECT 1 FROM "perfiles_permisos" AS "ya"
          WHERE "ya"."parent_id" = "editan"."parent_id" AND "ya"."value"::text = "permiso"."valor"
        )
    ),
    "completos" AS (
      SELECT "parent_id", "value"::text AS "valor"
      FROM "perfiles_permisos"
      WHERE "parent_id" IN (SELECT "parent_id" FROM "nuevos")
      UNION ALL
      SELECT "parent_id", "valor" FROM "nuevos"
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
    SELECT "numerados"."orden", "numerados"."parent_id", "numerados"."valor"::"enum_perfiles_permisos"
    FROM "numerados"
    JOIN "nuevos" ON "nuevos"."parent_id" = "numerados"."parent_id" AND "nuevos"."valor" = "numerados"."valor";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
    DELETE FROM "perfiles_permisos" WHERE "value"::text IN ('productos.ver', 'productos.editar');`)
}
