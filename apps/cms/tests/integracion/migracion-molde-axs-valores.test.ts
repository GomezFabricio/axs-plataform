import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261229_204710_molde_axs_valores";
import { crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, bajarLasUltimas, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre, subirLasUltimas } from "../soporte/migraciones";

/**
 * La migración del molde y de las paletas del sitio de Axs (tarea 2 del sitio de Axs): suma `axs` al molde de un sitio
 * (`enum_sitios_molde` y `enum__sitios_v_version_molde`) y `axsDia` y `axsNoche` a su paleta. Cuando se escribió era la última registrada, la
 * primera que baja; hoy le sigue la de los bloques de Axs (tarea 3), que baja antes. Postgres no quita un valor de un tipo enumerado: `down()` rearma cada tipo sin ellos, y eso no se puede hacer si
 * un sitio o una versión los usa. Por eso se niega antes de tocar nada y dice qué tabla y qué valor (el patrón de D55 del proyecto 4,
 * D43 del sitio de Axs). Lo rearma con los valores que ya sumaron otras migraciones, entre ellos los de decants y `sabrinaCacao`.
 * Su negativa fue la primera de la tanda (`lib/tandaDeMigraciones.ts`, D62 y D64) y hoy va después de las dos de los bloques de Axs, y `migracion-molde-axs-valores-sin-la-tanda.test.ts`
 * prueba la propia sin la tanda.
 *
 * Los tests corren en orden sobre la base de este archivo: primero la migración sin filas que la traben, después con ellas.
 */

const TRAMO = migracionesEntre("_molde_axs_valores", "_molde_axs_valores");
const VALORES = migracionDelTramo(TRAMO, "_molde_axs_valores");
const NOMBRE = VALORES.name;

const TIPOS_DEL_MOLDE_Y_LA_PALETA = ["enum_sitios_molde", "enum__sitios_v_version_molde", "enum_sitios_paleta", "enum__sitios_v_version_paleta"];

/** Los valores de los dos tipos de la paleta y del molde antes de esta migración: con los de decants y la oscura de Sabrina. */
const PALETAS_DE_ANTES = ["sabrinaRosa", "sabrinaAlternativa", "lapacho", "banado", "laguna", "noche", "azahar", "iris", "oud", "casaBenitezPiedra", "casaBenitezNoche", "sabrinaCacao", "decantsBotella", "decantsNoche"];
const MOLDES_DE_ANTES = ["sabrina", "marcaPersonal", "perfumes", "casaBenitez", "decants"];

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

function mensaje(tabla: string, valor: string, columna: string): string {
  return `No se puede revertir «${NOMBRE}»: la tabla «${tabla}» usa el valor «${valor}» en «${columna}». Cambiá esas filas a mano antes de revertir: la migración no borra nada.`;
}

describe("la migración del molde y de las paletas de Axs", () => {
  it("va después de la del contador de la vitrina, que era la última, y antes de las de los bloques de Axs, las dos del molde de comercios y la de los textos de la maqueta de Axs, la última registrada y la primera que baja", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-7)).toEqual(["rediseno_contador", "molde_axs_valores", "bloques_de_axs_1", "bloques_de_axs_2", "comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-6)?.name).toBe(NOMBRE);
    expect(NOMBRE > migrations.at(-7)!.name).toBe(true);
  });

  it("la comprobación mira cada columna que usa los tipos del molde y de la paleta, con los valores que suma", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name IN (${sql.join(TIPOS_DEL_MOLDE_Y_LA_PALETA.map((tipo) => sql`${tipo}`), sql`, `)})`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase).toEqual(["_sitios_v.version_molde", "_sitios_v.version_paleta", "sitios.molde", "sitios.paleta"]);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
    expect(COLUMNAS_CON_VALORES_NUEVOS.filter(({ columna }) => columna.endsWith("molde")).map(({ valores }) => valores)).toEqual([["axs"], ["axs"]]);
    expect(COLUMNAS_CON_VALORES_NUEVOS.filter(({ columna }) => columna.endsWith("paleta")).map(({ valores }) => valores)).toEqual([
      ["axsDia", "axsNoche"],
      ["axsDia", "axsNoche"],
    ]);
  });

  it("sube con el molde y las dos paletas al final de sus tipos, en el orden de las claves del catálogo", async () => {
    // Después del molde de Axs, solo el de comercios (`_comercios_valores`, que va después).
    expect(await valoresDe("enum_sitios_molde")).toEqual([...MOLDES_DE_ANTES, "axs", "comercios"]);
    expect(await valoresDe("enum__sitios_v_version_molde")).toEqual([...MOLDES_DE_ANTES, "axs", "comercios"]);
    expect(await valoresDe("enum_sitios_paleta")).toEqual([...PALETAS_DE_ANTES, "axsDia", "axsNoche"]);
    expect(await valoresDe("enum__sitios_v_version_paleta")).toEqual([...PALETAS_DE_ANTES, "axsDia", "axsNoche"]);
  });

  it("sin filas que la traben, baja con los valores de decants y de la paleta oscura de Sabrina todavía en los tipos y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    // Las de comercios bajan antes y suben después: su `comercios` está en el tipo del molde que esta rearma.
    await bajarLasUltimas(argumentos);
    await VALORES.down(argumentos);
    const revertido = {
      moldes: await valoresDe("enum_sitios_molde"),
      moldesDeLasVersiones: await valoresDe("enum__sitios_v_version_molde"),
      paletas: await valoresDe("enum_sitios_paleta"),
      paletasDeLasVersiones: await valoresDe("enum__sitios_v_version_paleta"),
    };
    await VALORES.up(argumentos);
    await subirLasUltimas(argumentos);

    expect(revertido).toEqual({
      moldes: MOLDES_DE_ANTES,
      moldesDeLasVersiones: MOLDES_DE_ANTES,
      paletas: PALETAS_DE_ANTES,
      paletasDeLasVersiones: PALETAS_DE_ANTES,
    });
    expect(await esquema()).toEqual(antes);
  });

  it("con un sitio del molde axs, se niega sin cambiar nada y dice la tabla y el valor", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'axs' WHERE id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(VALORES.down(argumentos)).rejects.toThrow(mensaje("sitios", "axs", "molde"));

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT molde::text AS molde FROM sitios WHERE id = ${sitio.id}`);
      expect(rows[0]).toEqual({ molde: "axs" });
    } finally {
      // Deja de trabar la migración para el test que sigue.
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'sabrina' WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con un sitio con la paleta axsDia o axsNoche, se niega sin cambiar nada", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      for (const paleta of ["axsDia", "axsNoche"]) {
        await payload.db.drizzle.execute(sql`UPDATE sitios SET paleta = ${paleta} WHERE id = ${sitio.id}`);
        await expect(VALORES.down(argumentos), paleta).rejects.toThrow(mensaje("sitios", paleta, "paleta"));
      }

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET paleta = 'sabrinaRosa' WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con el molde o la paleta de Axs solo en una versión guardada, también se niega sin cambiar nada", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_molde = 'axs' WHERE parent_id = ${sitio.id}`);
      await expect(VALORES.down(argumentos)).rejects.toThrow(mensaje("_sitios_v", "axs", "version_molde"));
      await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_molde = 'sabrina', version_paleta = 'axsNoche' WHERE parent_id = ${sitio.id}`);
      await expect(VALORES.down(argumentos)).rejects.toThrow(mensaje("_sitios_v", "axsNoche", "version_paleta"));

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_paleta = 'sabrinaRosa' WHERE parent_id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con un producto cargado, la primera que baja se niega por la tanda antes de tocar nada: un lote con todo el molde no queda a medio revertir", async () => {
    // La comprobación de los productos (D57 del molde de perfumerías) vive en la tanda, que cada `down()` corre primero.
    const producto = await crearProducto(await crearClienta(), { nombre: "Ámbar Wadi" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const MENSAJE =
      "No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto. Pasalo a mano a otro lado o borralo antes de revertir: la migración no borra productos.";

    try {
      await expect(VALORES.down(argumentos)).rejects.toThrow(MENSAJE);

      expect(await esquema()).toEqual(antes);
    } finally {
      await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
    }
  });
});
