import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261226_195905_decants_valores";
import { crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, bajarLasUltimas, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre, subirLasUltimas } from "../soporte/migraciones";

/**
 * La migración del molde y de las paletas del sitio de decants (tarea 12 del sitio de decants): suma `decants` al molde de un
 * sitio (`enum_sitios_molde` y `enum__sitios_v_version_molde`) y `decantsBotella` y `decantsNoche` a su paleta. Es la última
 * registrada, así que es la primera que baja. Postgres no quita un valor de un tipo enumerado: `down()` rearma cada tipo sin
 * ellos, y eso no se puede hacer si un sitio o una versión los usa. Por eso se niega antes de tocar nada y dice qué tabla y qué
 * valor (el patrón de D55 del proyecto 4). Lo rearma con los valores que ya sumaron otras migraciones, entre ellos
 * `sabrinaCacao`, la de la paleta oscura de Sabrina (H4 del preflight).
 *
 * Los tests corren en orden sobre la base de este archivo: primero la migración sin filas que la traben, después con ellas.
 */

const TRAMO = migracionesEntre("_decants_valores", "_decants_valores");
const VALORES = migracionDelTramo(TRAMO, "_decants_valores");
/** La del molde y las paletas de Axs, que vino después y suma valores a los mismos tipos: baja antes que esta y sube después. */
const AXS = migracionDelTramo(migracionesEntre("_molde_axs_valores", "_molde_axs_valores"), "_molde_axs_valores");

const TIPOS_DEL_MOLDE_Y_LA_PALETA = ["enum_sitios_molde", "enum__sitios_v_version_molde", "enum_sitios_paleta", "enum__sitios_v_version_paleta"];

/** Los valores de los dos tipos de la paleta antes de esta migración: con la oscura de Sabrina, que sumó otra. */
const PALETAS_DE_ANTES = ["sabrinaRosa", "sabrinaAlternativa", "lapacho", "banado", "laguna", "noche", "azahar", "iris", "oud", "casaBenitezPiedra", "casaBenitezNoche", "sabrinaCacao"];
const MOLDES_DE_ANTES = ["sabrina", "marcaPersonal", "perfumes", "casaBenitez"];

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

describe("la migración del molde y de las paletas de decants", () => {
  it("va después de la de los bloques de decants y antes de las de la nota de la pasarela, los permisos de cobros, las listas de precios y los cupones, los parámetros de cobros, las suscripciones y los cobros, la cortesía de las clientas, los datos del pagador, el link de los cobros, la resolución de las transferencias, los avisos que no salieron, los intentos de cancelar, las que siguen de cobros y del alta, y las cinco del rediseño (la foto del decant, las variantes, la portada, las secciones y el contador) y la del molde de Axs y las de los bloques de Axs, las dos del molde de comercios y la de los textos de la maqueta de Axs, la última registrada y la primera que baja", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-33)).toEqual([
      "decants_secciones_valores",
      "decants_secciones_bloques",
      "decants_valores",
      "decants_pasarela_nota",
      "cobros_permisos_valores",
      "listas_y_cupones",
      "parametros_de_cobros",
      "suscripciones_y_cobros",
      "cortesia_de_las_clientas",
      "datos_del_pagador",
      "link_de_los_cobros",
      "resolucion_de_las_transferencias",
      "avisos_que_no_salieron",
      "intentos_de_cancelar",
      "diseno_empezado",
      "pedidos_de_arrepentimiento",
      "registro_contenido_borrado",
      "franja_del_debito_sin_autorizar",
      "credenciales_de_mercado_pago",
      "permisos_de_altas_valores",
      "parametros_de_altas",
      "coleccion_de_altas",
      "rediseno_productos",
      "rediseno_valores",
      "rediseno_portada",
      "rediseno_secciones",
      "rediseno_contador",
      "molde_axs_valores",
      "bloques_de_axs_1",
      "bloques_de_axs_2",
      "comercios_valores",
      "comercios_columnas",
      "axs_garantia_y_cierres",
    ]);
    expect(migrations.at(-31)?.name).toBe(VALORES.name);
  });

  it("la comprobación mira cada columna que usa los tipos del molde y de la paleta, con los valores que suma", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name IN (${sql.join(TIPOS_DEL_MOLDE_Y_LA_PALETA.map((tipo) => sql`${tipo}`), sql`, `)})`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase).toEqual(["_sitios_v.version_molde", "_sitios_v.version_paleta", "sitios.molde", "sitios.paleta"]);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
    expect(COLUMNAS_CON_VALORES_NUEVOS.filter(({ columna }) => columna.endsWith("molde")).map(({ valores }) => valores)).toEqual([["decants"], ["decants"]]);
    expect(COLUMNAS_CON_VALORES_NUEVOS.filter(({ columna }) => columna.endsWith("paleta")).map(({ valores }) => valores)).toEqual([
      ["decantsBotella", "decantsNoche"],
      ["decantsBotella", "decantsNoche"],
    ]);
  });

  it("sin filas que la traben, baja con la paleta oscura de Sabrina todavía en el tipo y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    expect(await valoresDe("enum_sitios_molde")).toContain("decants");
    expect(await valoresDe("enum_sitios_paleta")).toEqual([...PALETAS_DE_ANTES, "decantsBotella", "decantsNoche", "axsDia", "axsNoche"]);

    // Las de comercios bajan antes y suben después: su `comercios` está en el tipo del molde que esta rearma.
    await bajarLasUltimas(argumentos);
    await AXS.down(argumentos);
    await VALORES.down(argumentos);
    const revertido = {
      moldes: await valoresDe("enum_sitios_molde"),
      moldesDeLasVersiones: await valoresDe("enum__sitios_v_version_molde"),
      paletas: await valoresDe("enum_sitios_paleta"),
      paletasDeLasVersiones: await valoresDe("enum__sitios_v_version_paleta"),
    };
    await VALORES.up(argumentos);
    await AXS.up(argumentos);
    await subirLasUltimas(argumentos);

    expect(revertido).toEqual({
      moldes: MOLDES_DE_ANTES,
      moldesDeLasVersiones: MOLDES_DE_ANTES,
      paletas: PALETAS_DE_ANTES,
      paletasDeLasVersiones: PALETAS_DE_ANTES,
    });
    expect(await esquema()).toEqual(antes);
  });

  it("con un sitio del molde decants, se niega sin cambiar nada y dice la tabla y el valor", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'decants' WHERE id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(VALORES.down(argumentos)).rejects.toThrow(
        "No se puede revertir el molde de decants: la tabla «sitios» usa el valor «decants» en «molde». Cambiá esas filas a mano antes de revertir: la migración no borra nada.",
      );

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT molde::text AS molde FROM sitios WHERE id = ${sitio.id}`);
      expect(rows[0]).toEqual({ molde: "decants" });
    } finally {
      // Deja de trabar la migración para el test que sigue.
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'sabrina' WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("revertir la tanda con un sitio del molde decants se niega sin cambiar nada: la que baja segunda también se niega", async () => {
    // La de bloques baja después de esta en la misma tanda: su `down()` corre antes todas las negativas, esta incluida (D91).
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'decants' WHERE id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const BLOQUES = migrations.at(-32)!;

    try {
      expect(BLOQUES.name.endsWith("_decants_secciones_bloques")).toBe(true);
      await expect(BLOQUES.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «decants» en «molde»");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'sabrina' WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con un sitio con la paleta de decants, se niega sin cambiar nada", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET paleta = 'decantsNoche' WHERE id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «decantsNoche» en «paleta»");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET paleta = 'sabrinaRosa' WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con el molde o la paleta de decants solo en una versión guardada, también se niega sin cambiar nada", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_molde = 'decants' WHERE parent_id = ${sitio.id}`);
      await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «_sitios_v» usa el valor «decants» en «version_molde»");
      await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_molde = 'sabrina', version_paleta = 'decantsBotella' WHERE parent_id = ${sitio.id}`);
      await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «_sitios_v» usa el valor «decantsBotella» en «version_paleta»");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_paleta = 'sabrinaRosa' WHERE parent_id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con un producto cargado, la primera que baja se niega antes de tocar nada: un lote con todo el molde no queda a medio revertir", async () => {
    // Esta es la última registrada: la comprobación de los productos (D57 del molde de perfumerías) vive acá, en la primera que baja.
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
