import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * La contracción del cambio de perfiles y permisos: se van `rol` y `clienta` de las personas (las
 * columnas `rol` y `clienta_id` de `usuarios`, su índice, su clave foránea y el tipo
 * `enum_usuarios_rol`). Desde `20261213_235307_datos_de_perfiles` no deciden nada: el acceso sale de
 * `tipo`, `alcance`, `perfiles` y `clientas`.
 *
 * Generada con `payload migrate:create quitar_rol_y_clienta` (Payload 3.93.0, Node 26), contra una
 * base `axs_verif_*` propia. El `up()` y las sentencias de esquema del `down()` quedaron como las
 * generó el CLI. Cambios a mano:
 * - los tipos se importan con `import type`, como en las demás migraciones;
 * - se quitaron los parámetros sin uso (`req` de los dos, `payload` del `up()`);
 * - el `down()` rellena las dos columnas desde el modelo nuevo (DP12), para que volver atrás no deje a
 *   nadie afuera. El CLI solo las vuelve a crear vacías: con eso todas las personas quedaban como
 *   `tenant_editor` sin clienta, sin poder nada, también el dueño de Axs.
 * - el `down()` avisa en el registro de Payload a quién revisar (ver abajo).
 *
 * Como toda migración, no escribe en el registro de cambios (`cambios_de_acceso`): cambia columnas en
 * SQL, sin pasar por los hooks. Ni el `up()` ni el `down()` tocan lo que decide el acceso en el modelo
 * nuevo.
 *
 * Qué arma el `down()` para cada forma del modelo nuevo. El modelo viejo tiene solo dos cosas, "todo
 * y sobre todas" (`super_admin`) o "lo de una clienta" (`tenant_editor` con su clienta), más "nada"
 * (`tenant_editor` sin clienta), así que no todas las formas del nuevo caben:
 * - **El dueño de Axs** (tipo `axs`, alcance `todas` y un perfil de tipo `axs` con la clave
 *   `duenoAxs`, como lo reconoce el motor) pasa a `super_admin`, sin clienta. Es lo único que da
 *   `super_admin`.
 * - **Cualquier otra persona con al menos un perfil de su tipo** (el que le puede dar algo) pasa a
 *   `tenant_editor` con la primera de sus clientas (la de menor `order` en `usuarios_rels`, y si
 *   empatan, la de menor id). Una dueña de una clienta vuelve así a su clienta. Lo que no cabe:
 *   - una persona con **varias clientas** queda solo con la primera: en el modelo viejo pierde las
 *     otras;
 *   - un perfil que **no es uno de los iniciales** (Editora o uno propio, con menos permisos que la
 *     Dueña) da en el modelo viejo lo mismo que tenía cualquier editora de la clienta: puede quedar con
 *     más de lo que su perfil le daba, porque el modelo viejo no sabe dar menos;
 *   - alguien de Axs **sin el perfil dueño** (con alcance `todas` u otro perfil de Axs) no puede ser
 *     `super_admin` sin pasar a poder todo: queda `tenant_editor` con la primera clienta de su lista,
 *     o sin clienta si la lista está vacía (no puede nada);
 *   - una persona con el perfil dueño de Axs y una combinación inválida (alcance `asignadas`, o de tipo
 *     `clienta`) no es dueño para el motor y tampoco pasa a `super_admin`: cae en el caso de arriba.
 * - **Una persona sin perfiles de su tipo** (sin perfiles, o solo con perfiles de otro tipo, que el
 *   motor ignora) queda `tenant_editor` sin clienta, aunque tenga clientas: hoy no puede nada, y en el
 *   modelo viejo tampoco.
 * El `down()` avisa en el registro de Payload a quién revisar, en dos listas con su título: quien
 * puede quedar con más (queda con una clienta sin tener el perfil Dueña) y quien puede quedar con menos
 * (tenía alcance `todas` sin ser dueño de Axs, o más de una clienta, y algún perfil de su tipo).
 * El `down()` de `datos_de_perfiles`, que corre después, borra los perfiles y las asignaciones.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "usuarios" DROP CONSTRAINT "usuarios_clienta_id_clientas_id_fk";

  DROP INDEX "usuarios_clienta_idx";
  ALTER TABLE "usuarios" DROP COLUMN "rol";
  ALTER TABLE "usuarios" DROP COLUMN "clienta_id";
  DROP TYPE "public"."enum_usuarios_rol";`)
}

export async function down({ db, payload }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_usuarios_rol" AS ENUM('super_admin', 'tenant_editor');
  ALTER TABLE "usuarios" ADD COLUMN "rol" "enum_usuarios_rol" DEFAULT 'tenant_editor' NOT NULL;
  ALTER TABLE "usuarios" ADD COLUMN "clienta_id" integer;
  ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_clienta_id_clientas_id_fk" FOREIGN KEY ("clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "usuarios_clienta_idx" ON "usuarios" USING btree ("clienta_id");`)

  // El relleno (escrito a mano, ver la cabecera): primero el dueño de Axs, después la primera
  // clienta de quien tiene algún perfil de su tipo.
  await db.execute(sql`
    UPDATE "usuarios" SET "rol" = 'super_admin'
    WHERE "usuarios"."tipo" = 'axs' AND "usuarios"."alcance" = 'todas' AND EXISTS (
      SELECT 1 FROM "usuarios_rels"
      JOIN "perfiles" ON "perfiles"."id" = "usuarios_rels"."perfiles_id"
      WHERE "usuarios_rels"."parent_id" = "usuarios"."id" AND "usuarios_rels"."path" = 'perfiles'
        AND "perfiles"."clave" = 'duenoAxs' AND "perfiles"."tipo" = 'axs'
    );

    UPDATE "usuarios" SET "clienta_id" = (
      SELECT "usuarios_rels"."clientas_id" FROM "usuarios_rels"
      WHERE "usuarios_rels"."parent_id" = "usuarios"."id" AND "usuarios_rels"."path" = 'clientas'
        AND "usuarios_rels"."clientas_id" IS NOT NULL
      ORDER BY "usuarios_rels"."order" NULLS LAST, "usuarios_rels"."id"
      LIMIT 1
    )
    WHERE "usuarios"."rol" = 'tenant_editor' AND EXISTS (
      SELECT 1 FROM "usuarios_rels"
      JOIN "perfiles" ON "perfiles"."id" = "usuarios_rels"."perfiles_id"
      WHERE "usuarios_rels"."parent_id" = "usuarios"."id" AND "usuarios_rels"."path" = 'perfiles'
        AND "perfiles"."tipo"::text = "usuarios"."tipo"::text
    );`)

  // A quién revisar, en el registro de Payload, que se ve al correr `payload migrate:down`; un
  // `RAISE NOTICE` de Postgres no se vería (pg lo emite como evento, pg/lib/client.js:507, y ni Payload
  // ni su adaptador lo escuchan). Dos listas, cada una con su título:
  // - más: quien queda con una clienta sin ser su dueña pasa a editarla toda, como cualquier editora
  //   del modelo viejo, y puede quedar con más de lo que le daban sus perfiles;
  // - menos: quien, con algún perfil de su tipo, tenía alcance `todas` sin ser dueño de Axs o más de una
  //   clienta queda con una sola o con ninguna.
  const { rows: conMas } = await db.execute(sql`
    SELECT "usuarios"."email" AS "correo", "clientas"."nombre" AS "clienta"
    FROM "usuarios" JOIN "clientas" ON "clientas"."id" = "usuarios"."clienta_id"
    WHERE "usuarios"."rol" = 'tenant_editor' AND NOT ("usuarios"."tipo" = 'clienta' AND EXISTS (
      SELECT 1 FROM "usuarios_rels"
      JOIN "perfiles" ON "perfiles"."id" = "usuarios_rels"."perfiles_id"
      WHERE "usuarios_rels"."parent_id" = "usuarios"."id" AND "usuarios_rels"."path" = 'perfiles'
        AND "perfiles"."clave" = 'duenaClienta' AND "perfiles"."tipo" = 'clienta'
    ))
    ORDER BY "usuarios"."id"`)
  const { rows: conMenos } = await db.execute(sql`
    SELECT "usuarios"."email" AS "correo", "clientas"."nombre" AS "clienta"
    FROM "usuarios" LEFT JOIN "clientas" ON "clientas"."id" = "usuarios"."clienta_id"
    WHERE "usuarios"."rol" = 'tenant_editor' AND EXISTS (
      SELECT 1 FROM "usuarios_rels"
      JOIN "perfiles" ON "perfiles"."id" = "usuarios_rels"."perfiles_id"
      WHERE "usuarios_rels"."parent_id" = "usuarios"."id" AND "usuarios_rels"."path" = 'perfiles'
        AND "perfiles"."tipo"::text = "usuarios"."tipo"::text
    ) AND (
      "usuarios"."alcance" = 'todas' OR (
        SELECT count(*) FROM "usuarios_rels"
        WHERE "usuarios_rels"."parent_id" = "usuarios"."id" AND "usuarios_rels"."path" = 'clientas'
          AND "usuarios_rels"."clientas_id" IS NOT NULL
      ) > 1
    )
    ORDER BY "usuarios"."id"`)
  if (conMas.length === 0 && conMenos.length === 0) return
  const lineas = ['Al revertir la contracción, revisar a estas personas.']
  if (conMas.length > 0) {
    lineas.push('Pueden quedar con más de lo que tenían (editan toda su clienta sin tener el perfil de dueña):')
    for (const fila of conMas) lineas.push(`- ${String(fila['correo'])} (${String(fila['clienta'])})`)
  }
  if (conMenos.length > 0) {
    lineas.push(
      'Pueden quedar con menos de lo que tenían (tenían alcance todas sin ser dueño de Axs, o más de una clienta, y quedan con una sola o con ninguna):',
    )
    for (const fila of conMenos) {
      const queda = fila['clienta'] === null ? 'queda sin clienta' : `queda con ${String(fila['clienta'])}`
      lineas.push(`- ${String(fila['correo'])} (${queda})`)
    }
  }
  payload.logger.warn(lineas.join('\n'))
}
