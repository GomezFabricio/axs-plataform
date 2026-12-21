import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueLaTandaPuedeBajar, existeLaTabla } from '../lib/tandaDeMigraciones'

/**
 * Los valores nuevos de los tipos enumerados que ya existían, para el molde de marca personal (tarea 1 del proyecto 4):
 * los cinco íconos nuevos (`enum_icono`), las seis secciones nuevas como destino de una acción
 * (`enum_accion_destino`), el molde `marcaPersonal` y las paletas `lapacho`, `banado`, `laguna` y `noche`, en la tabla
 * principal y en las versiones. Va sola y antes de `20261218_072933_marca_personal_bloques`: Postgres no deja usar un
 * valor nuevo de un tipo enumerado en la misma transacción que lo agrega, y Payload corre cada migración en la suya.
 *
 * Las sentencias las generó `payload migrate:create` (Payload 3.93.0) dentro de la migración de los bloques, contra una
 * base `axs_verif_*` con todas las anteriores aplicadas, y se pasaron acá tal cual. Postgres no quita un valor de un tipo
 * enumerado: `down()` (también el del CLI) pasa cada columna a texto, rearma el tipo con los valores de antes y la
 * vuelve al tipo. Eso no se puede hacer si alguna fila usa un valor nuevo (un sitio de marca personal, un ícono nuevo en
 * el propósito de Sabrina): por eso `down()` primero lo comprueba (`comprobarQueNingunaFilaUsaLosValoresNuevos`) y, si
 * alguna lo usa, lanza diciendo qué tabla y qué valor, sin tocar nada. No borra filas: hay que cambiarlas a mano. La
 * migración de los bloques, que baja primero en la misma tanda, hace la misma comprobación antes de soltar sus tablas,
 * así la tanda no queda a medio revertir (cada migración baja en su propia transacción). Agregado a mano (D55).
 *
 * Su `.json` es el de la migración anterior con esos seis tipos al día. Sin identificadores de 64 caracteres o más.
 */

const ICONOS_NUEVOS = ["calendar-blank", "chart-line-up", "eye", "play", "shopping-bag"]
const DESTINOS_NUEVOS = ["portada", "galeria", "enlaces", "cifras", "propuestas", "contenidos"]
const MOLDES_NUEVOS = ["marcaPersonal"]
const PALETAS_NUEVAS = ["lapacho", "banado", "laguna", "noche"]

/**
 * Las columnas de las tablas que ya existían que `down()` vuelve al tipo de antes, con los valores que esta migración
 * agregó a ese tipo. Son las que rearma el `down()` que generó el CLI; un test compara la lista con las columnas de la
 * base que usan estos tipos (`migracion-marca-personal.test.ts`).
 */
export const COLUMNAS_CON_VALORES_NUEVOS: ReadonlyArray<{ tabla: string; columna: string; valores: readonly string[] }> = [
  ...[
    "sitios_blocks_proposito",
    "sitios_blocks_sabrina_pilares_pilares",
    "sitios_experiencias_tambien_organizo",
    "sitios_pie_enlaces",
    "_sitios_v_blocks_proposito",
    "_sitios_v_blocks_sabrina_pilares_pilares",
    "_sitios_experiencias_v_tambien_organizo",
    "_sitios_v_version_pie_enlaces",
  ].map((tabla) => ({ tabla, columna: "icono", valores: ICONOS_NUEVOS })),
  ...[
    ["sitios_blocks_sabrina_hero", "boton_principal_accion_destino"],
    ["sitios_blocks_sabrina_hero", "boton_secundario_accion_destino"],
    ["sitios_blocks_sabrina_pack", "boton_accion_destino"],
    ["sitios", "cabecera_boton_accion_destino"],
    ["sitios", "bandera_accion_destino"],
    ["_sitios_v_blocks_sabrina_hero", "boton_principal_accion_destino"],
    ["_sitios_v_blocks_sabrina_hero", "boton_secundario_accion_destino"],
    ["_sitios_v_blocks_sabrina_pack", "boton_accion_destino"],
    ["_sitios_v", "version_cabecera_boton_accion_destino"],
    ["_sitios_v", "version_bandera_accion_destino"],
  ].map(([tabla, columna]) => ({ tabla: tabla!, columna: columna!, valores: DESTINOS_NUEVOS })),
  { tabla: "sitios", columna: "molde", valores: MOLDES_NUEVOS },
  { tabla: "_sitios_v", columna: "version_molde", valores: MOLDES_NUEVOS },
  { tabla: "sitios", columna: "paleta", valores: PALETAS_NUEVAS },
  { tabla: "_sitios_v", columna: "version_paleta", valores: PALETAS_NUEVAS },
]

/**
 * Lanza, sin cambiar nada, si alguna fila de esas columnas usa un valor que agregó esta migración: con él puesto, volver
 * el tipo al de antes falla. El mensaje dice la tabla, la columna y el valor.
 */
export async function comprobarQueNingunaFilaUsaLosValoresNuevos(db: MigrateDownArgs['db']): Promise<void> {
  for (const { tabla, columna, valores } of COLUMNAS_CON_VALORES_NUEVOS) {
    // La tabla de una migración que ya bajó no tiene filas que mirar (D91 del molde de marca personal).
    if (!(await existeLaTabla(db, tabla))) continue
    const lista = sql.join(
      valores.map((valor) => sql`${valor}`),
      sql`, `,
    )
    const { rows } = await db.execute(
      sql`SELECT ${sql.identifier(columna)}::text AS valor FROM ${sql.identifier(tabla)} WHERE ${sql.identifier(columna)}::text IN (${lista}) LIMIT 1`,
    )
    const valor = (rows[0] as { valor?: unknown } | undefined)?.valor
    if (typeof valor === 'string') {
      throw new Error(
        `No se puede revertir el molde de marca personal: la tabla «${tabla}» usa el valor «${valor}» en «${columna}», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TYPE "public"."enum_icono" ADD VALUE 'calendar-blank' BEFORE 'calendar-check';
  ALTER TYPE "public"."enum_icono" ADD VALUE 'chart-line-up' BEFORE 'chat-circle-text';
  ALTER TYPE "public"."enum_icono" ADD VALUE 'eye' BEFORE 'facebook-logo';
  ALTER TYPE "public"."enum_icono" ADD VALUE 'play' BEFORE 'presentation-chart';
  ALTER TYPE "public"."enum_icono" ADD VALUE 'shopping-bag' BEFORE 'smiley';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'portada' BEFORE 'sabrinaHero';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'galeria' BEFORE 'sabrinaHero';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'enlaces' BEFORE 'sabrinaHero';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'cifras' BEFORE 'sabrinaHero';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'propuestas' BEFORE 'sabrinaHero';
  ALTER TYPE "public"."enum_accion_destino" ADD VALUE 'contenidos' BEFORE 'sabrinaHero';
  ALTER TYPE "public"."enum_sitios_molde" ADD VALUE 'marcaPersonal';
  ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'lapacho';
  ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'banado';
  ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'laguna';
  ALTER TYPE "public"."enum_sitios_paleta" ADD VALUE 'noche';
  ALTER TYPE "public"."enum__sitios_v_version_molde" ADD VALUE 'marcaPersonal';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'lapacho';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'banado';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'laguna';
  ALTER TYPE "public"."enum__sitios_v_version_paleta" ADD VALUE 'noche';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await comprobarQueLaTandaPuedeBajar(db)
  await db.execute(sql`
  ALTER TABLE "sitios_blocks_proposito" ALTER COLUMN "icono" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_pilares_pilares" ALTER COLUMN "icono" SET DATA TYPE text;
  ALTER TABLE "sitios_experiencias_tambien_organizo" ALTER COLUMN "icono" SET DATA TYPE text;
  ALTER TABLE "sitios_pie_enlaces" ALTER COLUMN "icono" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_proposito" ALTER COLUMN "icono" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_pilares_pilares" ALTER COLUMN "icono" SET DATA TYPE text;
  ALTER TABLE "_sitios_experiencias_v_tambien_organizo" ALTER COLUMN "icono" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_version_pie_enlaces" ALTER COLUMN "icono" SET DATA TYPE text;
  DROP TYPE "public"."enum_icono";
  CREATE TYPE "public"."enum_icono" AS ENUM('arrow-right', 'briefcase', 'calendar-check', 'camera', 'chalkboard-simple', 'chat-circle-text', 'check-circle', 'coffee', 'confetti', 'envelope-simple', 'facebook-logo', 'flower', 'flower-lotus', 'gift', 'globe', 'hand-heart', 'handshake', 'heart', 'heart-straight', 'house', 'image', 'instagram-logo', 'lightbulb', 'link', 'linkedin-logo', 'map-pin', 'megaphone', 'microphone', 'music-notes', 'palette', 'phone', 'pinterest-logo', 'presentation-chart', 'quotes', 'rocket', 'smiley', 'sparkle', 'spotify-logo', 'star', 'storefront', 'sun', 'target', 'tiktok-logo', 'users', 'users-three', 'video-camera', 'whatsapp-logo', 'x-logo', 'youtube-logo');
  ALTER TABLE "sitios_blocks_proposito" ALTER COLUMN "icono" SET DATA TYPE "public"."enum_icono" USING "icono"::"public"."enum_icono";
  ALTER TABLE "sitios_blocks_sabrina_pilares_pilares" ALTER COLUMN "icono" SET DATA TYPE "public"."enum_icono" USING "icono"::"public"."enum_icono";
  ALTER TABLE "sitios_experiencias_tambien_organizo" ALTER COLUMN "icono" SET DATA TYPE "public"."enum_icono" USING "icono"::"public"."enum_icono";
  ALTER TABLE "sitios_pie_enlaces" ALTER COLUMN "icono" SET DATA TYPE "public"."enum_icono" USING "icono"::"public"."enum_icono";
  ALTER TABLE "_sitios_v_blocks_proposito" ALTER COLUMN "icono" SET DATA TYPE "public"."enum_icono" USING "icono"::"public"."enum_icono";
  ALTER TABLE "_sitios_v_blocks_sabrina_pilares_pilares" ALTER COLUMN "icono" SET DATA TYPE "public"."enum_icono" USING "icono"::"public"."enum_icono";
  ALTER TABLE "_sitios_experiencias_v_tambien_organizo" ALTER COLUMN "icono" SET DATA TYPE "public"."enum_icono" USING "icono"::"public"."enum_icono";
  ALTER TABLE "_sitios_v_version_pie_enlaces" ALTER COLUMN "icono" SET DATA TYPE "public"."enum_icono" USING "icono"::"public"."enum_icono";
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios" ALTER COLUMN "cabecera_boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "sitios" ALTER COLUMN "bandera_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_cabecera_boton_accion_destino" SET DATA TYPE text;
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_bandera_accion_destino" SET DATA TYPE text;
  DROP TYPE "public"."enum_accion_destino";
  CREATE TYPE "public"."enum_accion_destino" AS ENUM('faq', 'testimonios', 'sobreMi', 'contacto', 'marcas', 'comoTrabajo', 'proposito', 'sabrinaHero', 'sabrinaPilares', 'sabrinaExperiencias', 'sabrinaPack', 'sabrinaReels');
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios" ALTER COLUMN "cabecera_boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "cabecera_boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios" ALTER COLUMN "bandera_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "bandera_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_principal_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_principal_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_hero" ALTER COLUMN "boton_secundario_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_secundario_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v_blocks_sabrina_pack" ALTER COLUMN "boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_cabecera_boton_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "version_cabecera_boton_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_bandera_accion_destino" SET DATA TYPE "public"."enum_accion_destino" USING "version_bandera_accion_destino"::"public"."enum_accion_destino";
  ALTER TABLE "sitios" ALTER COLUMN "molde" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_molde";
  CREATE TYPE "public"."enum_sitios_molde" AS ENUM('sabrina');
  ALTER TABLE "sitios" ALTER COLUMN "molde" SET DATA TYPE "public"."enum_sitios_molde" USING "molde"::"public"."enum_sitios_molde";
  ALTER TABLE "sitios" ALTER COLUMN "paleta" SET DATA TYPE text;
  DROP TYPE "public"."enum_sitios_paleta";
  CREATE TYPE "public"."enum_sitios_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa');
  ALTER TABLE "sitios" ALTER COLUMN "paleta" SET DATA TYPE "public"."enum_sitios_paleta" USING "paleta"::"public"."enum_sitios_paleta";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_molde" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_version_molde";
  CREATE TYPE "public"."enum__sitios_v_version_molde" AS ENUM('sabrina');
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_molde" SET DATA TYPE "public"."enum__sitios_v_version_molde" USING "version_molde"::"public"."enum__sitios_v_version_molde";
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_paleta" SET DATA TYPE text;
  DROP TYPE "public"."enum__sitios_v_version_paleta";
  CREATE TYPE "public"."enum__sitios_v_version_paleta" AS ENUM('sabrinaRosa', 'sabrinaAlternativa');
  ALTER TABLE "_sitios_v" ALTER COLUMN "version_paleta" SET DATA TYPE "public"."enum__sitios_v_version_paleta" USING "version_paleta"::"public"."enum__sitios_v_version_paleta";`)
}
