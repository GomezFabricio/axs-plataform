import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261221_161718_paleta_oscura_de_sabrina";
import { crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de la paleta oscura de Sabrina (tarea 15b del molde de marca personal, D86): suma `sabrinaCacao` a los tipos
 * enumerados de la paleta de un sitio, en la tabla principal y en las versiones. Postgres no quita un valor de un tipo enumerado:
 * `down()` rearma el tipo sin él, y eso no se puede hacer si un sitio o una versión lo usa. Por eso se niega antes de tocar nada
 * y dice qué tabla y qué valor (el patrón de D55 del proyecto 4). Que la última registrada se niegue con un producto cargado lo
 * prueba `migracion-secciones-de-productos.test.ts`.
 *
 * Los tests corren en orden sobre la base de este archivo: primero la migración sin filas que la traben, después con ellas.
 */

/**
 * La del molde y las paletas de decants (tarea 12 del sitio de decants) y la del molde y las paletas de Axs (tarea 2 del sitio de Axs)
 * vinieron después y suman valores a los mismos tipos: la de esta migración los rearma sin ellos, así que en una reversión de verdad
 * baja después de las dos y sube antes. Van en el orden en que se aplican.
 */
const POSTERIORES = [
  ...migracionesEntre("_decants_valores", "_decants_valores"),
  ...migracionesEntre("_molde_axs_valores", "_molde_axs_valores"),
  // Las de comercios suman `comercios` al tipo del molde, que las de antes rearman: bajan primero y suben al final.
  ...migracionesEntre("_comercios_valores", "_comercios_columnas"),
];

const PALETA = migracionDelTramo(migracionesEntre("_paleta_oscura_de_sabrina", "_paleta_oscura_de_sabrina"), "_paleta_oscura_de_sabrina");

const TIPOS_DE_LA_PALETA = ["enum_sitios_paleta", "enum__sitios_v_version_paleta"];

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo y cada valor de cada tipo enumerado. */
async function esquema(): Promise<string> {
  const db = payload.db.drizzle;
  const { rows: columnas } = await db.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: valores } = await db.execute(sql`
    SELECT t.typname, e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    ORDER BY t.typname, e.enumsortorder`);
  return JSON.stringify({ columnas, valores });
}

async function valoresDe(tipo: string): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = ${tipo} ORDER BY e.enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

describe("la migración de la paleta oscura de Sabrina", () => {
  it("está registrada antes de la de los productos de decants y de la del molde de decants, que es la que ahora baja primero", () => {
    const nombres = migrations.map((migracion) => migracion.name);
    expect(nombres.indexOf(PALETA.name)).toBeGreaterThan(-1);
    expect(nombres.indexOf(PALETA.name)).toBeLessThan(nombres.findIndex((nombre) => nombre.endsWith("_decants_productos")));
  });

  it("la comprobación mira cada columna que usa los tipos de la paleta", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name IN (${sql.join(TIPOS_DE_LA_PALETA.map((tipo) => sql`${tipo}`), sql`, `)})`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase).toEqual(["_sitios_v.version_paleta", "sitios.paleta"]);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
  });

  it("sin filas que la traben, baja y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    expect(await valoresDe("enum_sitios_paleta")).toContain("sabrinaCacao");

    for (const migracion of [...POSTERIORES].reverse()) await migracion.down(argumentos);
    await PALETA.down(argumentos);
    const revertido = { sitios: await valoresDe("enum_sitios_paleta"), versiones: await valoresDe("enum__sitios_v_version_paleta") };
    await PALETA.up(argumentos);
    for (const migracion of POSTERIORES) await migracion.up(argumentos);

    const deAntes = ["sabrinaRosa", "sabrinaAlternativa", "lapacho", "banado", "laguna", "noche", "azahar", "iris", "oud", "casaBenitezPiedra", "casaBenitezNoche"];
    expect(revertido).toEqual({ sitios: deAntes, versiones: deAntes });
    expect(await esquema()).toEqual(antes);
  });

  it("con un sitio con la paleta oscura, se niega sin cambiar nada", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false, datos: { paleta: "sabrinaCacao" } });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(PALETA.down(argumentos)).rejects.toThrow(
        "No se puede revertir la paleta oscura de Sabrina: la tabla «sitios» usa el valor «sabrinaCacao» en «paleta». Cambiá esas filas a mano antes de revertir: la migración no borra nada.",
      );

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT paleta::text AS paleta FROM sitios WHERE id = ${sitio.id}`);
      expect(rows[0]).toEqual({ paleta: "sabrinaCacao" });
    } finally {
      // Deja de trabar la migración para el test que sigue.
      await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
    }
  });

  it("con la paleta oscura solo en una versión guardada, también se niega sin cambiar nada", async () => {
    // Publicado con la Rosa y un borrador con Cacao: la tabla principal no la usa, la de las versiones sí.
    const sitio = await crearSitio(await crearClienta());
    await payload.update({ collection: "sitios", id: sitio.id, data: { paleta: "sabrinaCacao" }, draft: true, overrideAccess: true });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      const { rows: principal } = await payload.db.drizzle.execute(sql`SELECT paleta::text AS paleta FROM sitios WHERE id = ${sitio.id}`);
      expect(principal[0]).toEqual({ paleta: "sabrinaRosa" });

      await expect(PALETA.down(argumentos)).rejects.toThrow(
        "No se puede revertir la paleta oscura de Sabrina: la tabla «_sitios_v» usa el valor «sabrinaCacao» en «version_paleta».",
      );

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM _sitios_v WHERE version_paleta = 'sabrinaCacao'`);
      expect(Number(rows[0]?.["total"])).toBe(1);
    } finally {
      await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
    }
  });
});
