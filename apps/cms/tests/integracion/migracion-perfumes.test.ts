import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261219_195242_perfumes_valores";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * Las dos migraciones del molde de perfumes (tarea 1 del proyecto 4b): la de valores suma el molde `perfumes` y las
 * paletas `azahar`, `iris` y `oud` a los tipos enumerados de `sitios` y de sus versiones, y la de lugares, la columna de
 * `lugaresPorMolde.perfumes`. Revertir la tanda baja primero la de lugares, cada una en su transacción. Si una fila usa un
 * valor nuevo, la de valores no puede volver el tipo al de antes: las dos se niegan antes de tocar nada, así la tanda no
 * queda a medio revertir (el patrón de D55 del proyecto 4). Ninguna borra filas.
 *
 * Los tests corren en orden sobre la base de este archivo: primero la tanda sin filas que la traben, después con ellas.
 */

const TRAMO = migracionesEntre("_perfumes_valores", "_perfumes_lugares");
const VALORES = migracionDelTramo(TRAMO, "_perfumes_valores");
const LUGARES = migracionDelTramo(TRAMO, "_perfumes_lugares");
/**
 * Las dos de las secciones de lujo (tarea 6 del proyecto 4b) suman el molde `casaBenitez` y sus paletas a los mismos tipos: la de
 * valores de esta tanda los rearma sin ellos. En una reversión de verdad bajan antes (la de valores de lujo necesita antes la de
 * sus bloques) y suben después, en orden inverso antes y directo después.
 */
const POSTERIORES_DE_LOS_TIPOS = [
  ...migracionesEntre("_lujo_valores", "_lujo_bloques"),
  // La paleta oscura de Sabrina (tarea 15b del molde de marca personal): suma un valor a la paleta, que la de valores rearma.
  ...migracionesEntre("_paleta_oscura_de_sabrina", "_paleta_oscura_de_sabrina"),
  // Las secciones exclusivas de decants (tarea 11 del sitio de decants): suman tres destinos y tres bloques con una columna del
  // destino de una acción, y el `down()` de la de valores de lujo rearma ese tipo sin ellos: bajan antes y suben después.
  ...migracionesEntre("_decants_secciones_valores", "_decants_secciones_bloques"),
  // El molde y las paletas de decants (tarea 12 del sitio de decants): suman el molde `decants` y dos paletas a los tipos que la de
  // valores de este molde rearma, y quedarían perdidos al volver a subir: bajan antes y suben después.
  ...migracionesEntre("_decants_valores", "_decants_valores"),
  // La nota de la pasarela (tarea 17 del sitio de decants): una columna de las tablas de la pasarela, que la de bloques de lujo suelta y
  // vuelve a crear sin ella: baja antes y sube después.
  ...migracionesEntre("_decants_pasarela_nota", "_decants_pasarela_nota"),
  // Las variantes del rediseño (tarea 2 del rediseño de los sitios): suman valores a los tipos de la variante de la pasarela, que la de
  // bloques de lujo crea y suelta: bajan antes y suben después.
  ...migracionesEntre("_rediseno_valores", "_rediseno_valores"),
  // Los campos de las secciones del rediseño (tarea 4): columnas de las tablas del catálogo y de la pasarela, que las de bloques
  // sueltan y vuelven a crear sin ellas: bajan antes y suben después, la última de todas.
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

/** Los tipos enumerados a los que la migración de valores les suma valores. */
const TIPOS_CON_VALORES_NUEVOS = ["enum_sitios_molde", "enum__sitios_v_version_molde", "enum_sitios_paleta", "enum__sitios_v_version_paleta"];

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

async function existeLaColumnaDeLugares(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'parametros' AND column_name = 'lugares_por_molde_perfumes'`);
  return Number(rows[0]?.["total"]) === 1;
}

describe("las migraciones del molde de perfumes", () => {
  it("la comprobación mira cada columna que usa el tipo del molde o el de la paleta", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name IN (${sql.join(TIPOS_CON_VALORES_NUEVOS.map((tipo) => sql`${tipo}`), sql`, `)})`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase.length).toBeGreaterThan(0);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
  });

  it("sin filas que usen un valor nuevo, la tanda baja entera y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    for (const posterior of [...POSTERIORES_DE_LOS_TIPOS].reverse()) await posterior.down(argumentos);
    await LUGARES.down(argumentos);
    await VALORES.down(argumentos);
    const moldesRevertidos = await valoresDe("enum_sitios_molde");
    const paletasRevertidas = await valoresDe("enum__sitios_v_version_paleta");
    const columnaTrasRevertir = await existeLaColumnaDeLugares();
    await VALORES.up(argumentos);
    await LUGARES.up(argumentos);
    for (const posterior of POSTERIORES_DE_LOS_TIPOS) await posterior.up(argumentos);

    expect(moldesRevertidos).toEqual(["sabrina", "marcaPersonal"]);
    expect(paletasRevertidas).toEqual(["sabrinaRosa", "sabrinaAlternativa", "lapacho", "banado", "laguna", "noche"]);
    expect(columnaTrasRevertir).toBe(false);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir la tanda de perfumes con un sitio de molde perfumes se niega sin cambiar nada", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, {
      // Desde la tarea 8 el molde de perfumes ofrece el catálogo, que muestra precios: el sitio pide sus textos (D32).
      datos: {
        ...(await contenidoMinimoDeMarcaPersonal(clienta)),
        molde: "perfumes",
        paleta: "azahar",
        textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
      },
    });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await expect(LUGARES.down(argumentos)).rejects.toThrow(
      "No se puede revertir el molde de perfumes: la tabla «sitios» usa el valor «perfumes» en «molde», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no borra nada.",
    );
    await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «perfumes» en «molde»");

    expect(await esquema()).toEqual(antes);
    expect(await existeLaColumnaDeLugares()).toBe(true);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT molde::text AS molde, paleta::text AS paleta FROM sitios WHERE id = ${sitio.id}`);
    expect(rows[0]).toEqual({ molde: "perfumes", paleta: "azahar" });
  });
});
