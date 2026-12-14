import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Pasa las personas que ya existen al modelo de perfiles (DP12, sección 9 del diseño). Es SQL a
 * mano, sobre el esquema que deja `20261213_234940_perfiles_y_alcance`. Los valores van escritos
 * acá y no importados del catálogo: una migración cuenta lo que pasó cuando se aplicó, y el
 * catálogo cambia.
 *
 * `up()`, en este orden:
 * 1. Inserta los tres perfiles iniciales: "Dueño de Axs" y "Dueña", protegidos y sin permisos
 *    guardados (tienen todos los de su tipo), y "Editora", con sus 11 permisos.
 * 2. `rol = super_admin` pasa a `tipo = axs`, `alcance = todas` y el perfil "Dueño de Axs".
 * 3. `rol = tenant_editor` con clienta pasa a `tipo = clienta`, `alcance = asignadas`, esa
 *    clienta en `clientas` y el perfil "Dueña". Varias usuarias de una misma clienta quedan todas
 *    como "Dueña".
 * 4. `tenant_editor` sin clienta queda `tipo = clienta`, `alcance = asignadas`, sin perfiles ni
 *    clientas: no puede nada, igual que hoy.
 * 5. Una clienta sin usuarias no recibe nada. Toda clienta queda con `maximo_de_personas = 1`: lo
 *    pone el valor por defecto de la columna, que la migración de esquema le dio a las filas
 *    existentes.
 *
 * No escribe en el registro de cambios: es un pase de datos, no un cambio que haga una persona.
 * No toca `rol` ni `clienta_id`, que siguen mandando hasta la contracción.
 *
 * `down()` borra las filas de `usuarios_rels` de `perfiles` y de `clientas` (una relación que se
 * sume después a `usuarios` no se toca) y los tres perfiles (`perfiles_permisos` se va con ellos); los perfiles que alguien haya creado después no se tocan. No restaura nada,
 * porque no hay nada que restaurar: `rol` y `clienta_id` nunca se tocaron, así que `up()` vuelve
 * a armar exactamente lo mismo, con otros ids de perfil. Lo que sí se pierde es lo que se haya
 * escrito en `usuarios_rels` después de aplicarla y el modelo viejo no puede expresar:
 * asignaciones distintas de las de `up()` y personas con más de una clienta. Los perfiles
 * propios se pierden recién al revertir la migración de esquema, que borra las tablas. Cuando una
 * migración posterior quite `rol` y `clienta_id`, su `down()` los rearma desde acá antes de que
 * corra este.
 *
 * Creada con `payload migrate:create datos_de_perfiles` (migración en blanco), con el cuerpo
 * escrito a mano. El CLI generó la importación de tipos como valor: se pasó a `import type`, como
 * en las demás, y se quitaron los parámetros sin uso.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    INSERT INTO "perfiles" ("nombre", "descripcion", "tipo", "protegido", "clave") VALUES
      ('Dueño de Axs', 'Todos los permisos de Axs. No se edita ni se borra.', 'axs', true, 'duenoAxs'),
      ('Dueña', 'Todos los permisos de una clienta. No se edita ni se borra.', 'clienta', true, 'duenaClienta'),
      ('Editora', 'Edita el contenido del sitio, las fotos y los videos.', 'clienta', false, NULL);

    INSERT INTO "perfiles_permisos" ("order", "parent_id", "value")
    SELECT "orden", (SELECT "id" FROM "perfiles" WHERE "nombre" = 'Editora' AND "clave" IS NULL), "permiso"::"enum_perfiles_permisos"
    FROM (VALUES
      (1, 'clientas.ver'),
      (2, 'fotos.borrar'),
      (3, 'fotos.editar'),
      (4, 'fotos.subir'),
      (5, 'fotos.ver'),
      (6, 'sitio.editar'),
      (7, 'sitio.ver'),
      (8, 'videos.borrar'),
      (9, 'videos.editar'),
      (10, 'videos.subir'),
      (11, 'videos.ver')
    ) AS "permisos" ("orden", "permiso");

    UPDATE "usuarios" SET "tipo" = 'axs', "alcance" = 'todas' WHERE "rol" = 'super_admin';
    UPDATE "usuarios" SET "tipo" = 'clienta', "alcance" = 'asignadas' WHERE "rol" = 'tenant_editor';

    INSERT INTO "usuarios_rels" ("order", "parent_id", "path", "perfiles_id")
    SELECT 1, "usuarios"."id", 'perfiles', "perfiles"."id"
    FROM "usuarios" JOIN "perfiles" ON "perfiles"."clave" = 'duenoAxs'
    WHERE "usuarios"."rol" = 'super_admin';

    INSERT INTO "usuarios_rels" ("order", "parent_id", "path", "perfiles_id")
    SELECT 1, "usuarios"."id", 'perfiles', "perfiles"."id"
    FROM "usuarios" JOIN "perfiles" ON "perfiles"."clave" = 'duenaClienta'
    WHERE "usuarios"."rol" = 'tenant_editor' AND "usuarios"."clienta_id" IS NOT NULL;

    INSERT INTO "usuarios_rels" ("order", "parent_id", "path", "clientas_id")
    SELECT 1, "id", 'clientas', "clienta_id"
    FROM "usuarios"
    WHERE "rol" = 'tenant_editor' AND "clienta_id" IS NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM "usuarios_rels" WHERE "path" IN ('perfiles', 'clientas');
    DELETE FROM "perfiles"
    WHERE "clave" IN ('duenoAxs', 'duenaClienta') OR ("nombre" = 'Editora' AND "clave" IS NULL);`)
}
