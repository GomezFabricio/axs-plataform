import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { MATERIAL_DE_LUJO_DECANTS, MOLDES, VARIANTES, type Molde } from "@axs/cms-client";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261220_014226_lujo_valores";
import { TABLAS_DE_LAS_SECCIONES_DE_LUJO } from "@/migrations/20261220_014227_lujo_bloques";
import { contenidoMinimoDeSitio, crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre, limpiarSinTaparElFallo } from "../soporte/migraciones";
import { conElMoldeCambiado } from "../soporte/moldeSinTipo";

/**
 * Las dos migraciones de las secciones de lujo (tarea 6 del proyecto 4b): la de valores suma el molde `casaBenitez`, sus paletas y
 * los destinos `pasarelaDeProductos` y `productoEstrella` de una acción, y la de bloques crea las tablas de las dos secciones.
 * Revertir la tanda baja primero la de bloques, cada una en su transacción. Las dos se niegan antes de tocar nada si una fila usa un
 * valor nuevo, y la de bloques también si hay alguna sección de lujo guardada: así la tanda no queda a medio revertir y no se borra
 * lo que armó Axs para un cliente (el patrón de D55 del proyecto 4). Que la de bloques, la última registrada hasta la paleta oscura
 * de Sabrina, se niegue con un producto cargado lo prueba `migracion-secciones-de-productos.test.ts`.
 *
 * Los tests corren en orden sobre la base de este archivo: primero la tanda sin filas que la traben, después con ellas.
 */

const TRAMO = migracionesEntre("_lujo_valores", "_lujo_bloques");
const VALORES = migracionDelTramo(TRAMO, "_lujo_valores");
const BLOQUES = migracionDelTramo(TRAMO, "_lujo_bloques");
/**
 * La paleta oscura de Sabrina (tarea 15b del molde de marca personal) vino después y suma un valor a la paleta: la de valores de
 * esta tanda rearma el tipo sin él. En una reversión de verdad baja antes y sube después. Las dos de las secciones exclusivas de
 * decants (tarea 11 del sitio de decants) suman tres valores al destino de una acción y tres bloques con una columna de ese tipo: la
 * de valores de esta tanda rearma el tipo sin ellos y soltaría un tipo del que cuelgan sus columnas, así que bajan antes. La del molde
 * y las paletas de decants (tarea 12) suma el molde `decants` y dos paletas a los tipos que la de valores de esta tanda rearma: baja
 * antes y sube después. La de la nota de la pasarela (tarea 17) suma una columna a las tablas de la pasarela que crea la de bloques de
 * esta tanda: al bajar, esa las suelta y al volver a subir las crea sin la columna, así que la de la nota baja antes y sube después.
 * Las demás de decants no tocan estos tipos ni estas tablas. La de las variantes del
 * rediseño (tarea 2 del rediseño de los sitios) suma `giros` a los tipos de la variante de la pasarela, que la de bloques de esta tanda
 * crea y suelta: baja antes y sube después, la última de todas.
 */
const POSTERIORES = [
  ...migracionesEntre("_paleta_oscura_de_sabrina", "_paleta_oscura_de_sabrina"),
  ...migracionesEntre("_decants_secciones_valores", "_decants_secciones_bloques"),
  ...migracionesEntre("_decants_valores", "_decants_valores"),
  ...migracionesEntre("_decants_pasarela_nota", "_decants_pasarela_nota"),
  ...migracionesEntre("_rediseno_valores", "_rediseno_valores"),
  // Los campos de las secciones del rediseño (tarea 4): la bajada y los textos de los giros, columnas de las tablas de la pasarela que
  // la de bloques de esta tanda suelta y vuelve a crear sin ellas: baja antes y sube después, la última de todas.
  ...migracionesEntre("_rediseno_secciones", "_rediseno_secciones"),
  // El contador de la vitrina (ronda 1 de la tarea 10 del rediseño): dos columnas de las tablas del catálogo. Es la última registrada:
  // baja antes que todas y sube después.
  ...migracionesEntre("_rediseno_contador", "_rediseno_contador"),
  // El molde y las paletas de Axs (tarea 2 del sitio de Axs): valores nuevos de los tipos del molde y de la paleta, que la de decants
  // suelta y vuelve a crear sin ellos: baja después de la de los bloques de Axs y sube antes.
  ...migracionesEntre("_molde_axs_valores", "_molde_axs_valores"),
  // Los bloques de Axs (tareas 3 y 4 del sitio de Axs): ocho valores nuevos del destino de una acción, que las de valores de esta tanda
  // sueltan y vuelven a crear sin ellos, y las tablas de sus secciones. Bajan antes que todas salvo las de comercios, y suben después.
  ...migracionesEntre("_bloques_de_axs_1", "_bloques_de_axs_2"),
  // Las dos del molde de comercios y la de los textos de la maqueta de Axs: valores nuevos de los tipos del molde, de los rubros y de los
  // grupos de filtros, y columnas de los productos, del parámetro, de los rubros, de los planes y de «A medida» de Axs, que las de antes
  // rearman o sueltan sin ellos. Son las últimas registradas: bajan antes que todas y suben después.
  ...migracionesEntre("_comercios_valores", "_axs_garantia_y_cierres"),
];

/** Los tipos enumerados a los que la de valores les suma valores. */
const TIPOS_CON_VALORES_NUEVOS = ["enum_accion_destino", "enum_sitios_molde", "enum__sitios_v_version_molde", "enum_sitios_paleta", "enum__sitios_v_version_paleta"];

/** Las tablas que crea la de bloques: las dos secciones, sus listas y sus versiones (la pasarela lleva `dbName`). */
const TABLAS_NUEVAS = /^_?sitios(_v)?_blocks_producto_estrella|^_?sitios_pasarela/;

/** Las de los bloques de decants, que nacen después y también tienen una columna del destino de una acción. */
const TABLAS_DE_DECANTS = /^_?sitios(_v)?_blocks_decants/;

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

async function tablas(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`);
  return rows.map((fila) => String(fila["table_name"]));
}

describe("las migraciones de las secciones de lujo", () => {
  it("la comprobación mira cada columna de las tablas de antes que usa un tipo con valores nuevos", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name IN (${sql.join(TIPOS_CON_VALORES_NUEVOS.map((tipo) => sql`${tipo}`), sql`, `)})`);
    const enLaBase = rows
      .filter((fila) => !TABLAS_NUEVAS.test(String(fila["table_name"])) && !TABLAS_DE_DECANTS.test(String(fila["table_name"])))
      .map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`)
      .sort();

    expect(enLaBase.length).toBeGreaterThan(0);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
  });

  it("la de bloques mira las tablas de las dos secciones y las de sus versiones", async () => {
    const enLaBase = (await tablas()).filter((tabla) => /^(_?sitios(_v)?_blocks_producto_estrella|_?sitios_pasarela(_v)?)$/.test(tabla));

    expect([...TABLAS_DE_LAS_SECCIONES_DE_LUJO].sort()).toEqual(enLaBase.sort());
    expect(enLaBase).toHaveLength(4);
  });

  it("sin filas que la traben, la tanda baja entera y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    for (const posterior of [...POSTERIORES].reverse()) await posterior.down(argumentos);
    await BLOQUES.down(argumentos);
    await VALORES.down(argumentos);
    const revertido = {
      destinos: await valoresDe("enum_accion_destino"),
      moldes: await valoresDe("enum_sitios_molde"),
      paletas: await valoresDe("enum__sitios_v_version_paleta"),
      tablas: (await tablas()).filter((tabla) => TABLAS_NUEVAS.test(tabla)),
    };
    await VALORES.up(argumentos);
    await BLOQUES.up(argumentos);
    for (const posterior of POSTERIORES) await posterior.up(argumentos);

    expect(revertido.destinos).not.toContain("pasarelaDeProductos");
    expect(revertido.destinos).not.toContain("productoEstrella");
    expect(revertido.destinos).toContain("local");
    expect(revertido.moldes).toEqual(["sabrina", "marcaPersonal", "perfumes"]);
    expect(revertido.paletas).toEqual(["sabrinaRosa", "sabrinaAlternativa", "lapacho", "banado", "laguna", "noche", "azahar", "iris", "oud"]);
    expect(revertido.tablas).toEqual([]);
    expect(await esquema()).toEqual(antes);
  });

  it("con una sección de lujo guardada, la de bloques se niega sin borrar nada", async () => {
    // Una pasarela sin diapositivas en un borrador de Sabrina, con el molde de prueba ofreciéndola: así ninguna fila usa un valor
    // nuevo y la que frena es la de las secciones.
    const clienta = await crearClienta();
    const conLaPasarela = {
      tipos: { ...MOLDES.sabrina.tipos, pasarelaDeProductos: VARIANTES.pasarelaDeProductos } as Molde["tipos"],
      material: { pasarelaDeProductos: MATERIAL_DE_LUJO_DECANTS.pasarelaDeProductos },
    };
    const base = await contenidoMinimoDeSitio(clienta);
    const pasarela = { blockType: "pasarelaDeProductos", variante: "escenario", visible: false, diapositivas: [] };
    const sitio = await conElMoldeCambiado("sabrina", conLaPasarela, () =>
      crearSitio(clienta, { publicado: false, datos: { secciones: [...(base["secciones"] as unknown[]), pasarela] } }),
    );
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(BLOQUES.down(argumentos)).rejects.toThrow(
        "No se pueden revertir las secciones de lujo: la tabla «sitios_pasarela» tiene 1 sección guardada. Quitala a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.",
      );

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM _sitios_pasarela_v`);
      expect(Number(rows[0]?.["total"])).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con un sitio de Casa Benítez, las dos se niegan y no cambian nada", async () => {
    // El molde `casaBenitez` ya no existe en el código (D1 y D4 del rediseño de los sitios), pero su valor sigue en la base: una fila
    // vieja que lo usa se arma a mano, con un sitio mínimo (de Sabrina, de antes de esta tanda) pasado a ese molde y a su paleta Piedra.
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'casaBenitez', paleta = 'casaBenitezPiedra' WHERE id = ${sitio.id}`);
    await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_molde = 'casaBenitez', version_paleta = 'casaBenitezPiedra' WHERE parent_id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(BLOQUES.down(argumentos)).rejects.toThrow(
        "No se pueden revertir las secciones de lujo: la tabla «sitios» usa el valor «casaBenitez» en «molde», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no borra nada.",
      );
      await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «casaBenitez» en «molde»");

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT molde::text AS molde, paleta::text AS paleta FROM sitios WHERE id = ${sitio.id}`);
      expect(rows[0]).toEqual({ molde: "casaBenitez", paleta: "casaBenitezPiedra" });
    } finally {
      // Deja de trabar la tanda para el test que sigue.
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con un botón que lleva a la pasarela, las dos se niegan y la fila queda", async () => {
    const clienta = await crearClienta();
    await crearSitio(clienta, {
      publicado: false,
      datos: { cabecera: { boton: { texto: "Ver la pasarela", accion: { tipo: "seccion", destino: "pasarelaDeProductos" } } } },
    });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await expect(BLOQUES.down(argumentos)).rejects.toThrow(
      "la tabla «sitios» usa el valor «pasarelaDeProductos» en «cabecera_boton_accion_destino», que agregó esta tanda",
    );
    await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «pasarelaDeProductos» en «cabecera_boton_accion_destino»");

    expect(await esquema()).toEqual(antes);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM sitios WHERE cabecera_boton_accion_destino = 'pasarelaDeProductos'`);
    expect(Number(rows[0]?.["total"])).toBe(1);
  });
});
