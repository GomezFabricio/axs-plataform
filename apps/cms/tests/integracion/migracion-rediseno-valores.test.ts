import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { COLUMNAS_CON_VALORES_NUEVOS, comprobarQueNingunaFilaUsaLosValoresNuevos } from "@/migrations/20261229_065427_rediseno_valores";
import { crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de las variantes del rediseño de los sitios (tarea 2, DP1): suma `giro` a la portada, `vitrina` al catálogo,
 * `conFoto` a los enlaces y `giros` a la pasarela de productos, en el tipo enumerado de cada tabla de bloques y en el de su
 * versión. Ninguna migración usa los valores (las elige quien arma el sitio en el panel), así que va sola: Postgres no deja usar un
 * valor nuevo en la transacción que lo agrega. Es la última registrada, la primera que baja.
 *
 * Postgres no quita un valor de un tipo enumerado: `down()` rearma cada tipo sin el valor nuevo, y eso no se puede hacer si una
 * fila lo usa. Por eso se niega antes de tocar nada, dice cuántas filas y qué tabla, y no borra nada (el patrón de D55 del molde
 * de perfumerías).
 *
 * Los tests corren en orden sobre la base de este archivo: primero sin filas que la traben, después con ellas.
 */

const REDISENO = migracionDelTramo(migracionesEntre("_rediseno_valores", "_rediseno_valores"), "_rediseno_valores");
const NOMBRE = REDISENO.name;
/** Las cinco del rediseño, de la de la foto del decant a la del contador: las últimas de la tanda, en el orden en que se aplican. */
const LAS_ULTIMAS = migracionesEntre("_rediseno_productos", "_molde_axs_valores");

/** Cada tipo enumerado que la migración toca, con sus valores en orden: el nuevo, siempre al final. */
const TIPOS = {
  enum_sitios_blocks_portada_variante: ["retratoAlCostado", "fotoCompleta", "giro"],
  enum_sitios_blocks_enlaces_variante: ["lista", "columnas", "conFoto"],
  enum_sitios_blocks_catalogo_variante: ["grilla", "lista", "vitrina"],
  enum_sitios_pasarela_variante: ["escenario", "giros"],
  enum__sitios_v_blocks_portada_variante: ["retratoAlCostado", "fotoCompleta", "giro"],
  enum__sitios_v_blocks_enlaces_variante: ["lista", "columnas", "conFoto"],
  enum__sitios_v_blocks_catalogo_variante: ["grilla", "lista", "vitrina"],
  enum__sitios_pasarela_v_variante: ["escenario", "giros"],
} as const;

/** Las ocho columnas que usan esos tipos, con el valor nuevo de cada una. */
const COLUMNAS = [
  { tabla: "sitios_blocks_portada", valor: "giro", deLaVersion: false },
  { tabla: "sitios_blocks_enlaces", valor: "conFoto", deLaVersion: false },
  { tabla: "sitios_blocks_catalogo", valor: "vitrina", deLaVersion: false },
  { tabla: "sitios_pasarela", valor: "giros", deLaVersion: false },
  { tabla: "_sitios_v_blocks_portada", valor: "giro", deLaVersion: true },
  { tabla: "_sitios_v_blocks_enlaces", valor: "conFoto", deLaVersion: true },
  { tabla: "_sitios_v_blocks_catalogo", valor: "vitrina", deLaVersion: true },
  { tabla: "_sitios_pasarela_v", valor: "giros", deLaVersion: true },
] as const;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo, su valor por defecto y si admite nulo, y cada valor de cada tipo enumerado. */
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

function mensaje(total: number, tabla: string, valor: string): string {
  const quienes = total === 1 ? `1 fila de la tabla «${tabla}» tiene` : `${total} filas de la tabla «${tabla}» tienen`;
  return `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (el valor «${valor}» de «variante»). Cambialos a mano antes de revertir: la migración no borra nada.`;
}

/**
 * Pone `cuantas` filas en la tabla de bloques con el valor nuevo, a mano: la regla de cada guardado y el molde no dejan guardar esas
 * variantes (ningún molde las lista todavía), pero la base sí. Las de una versión cuelgan de la versión del borrador.
 */
async function ponerFilas(idDelSitio: number, columna: (typeof COLUMNAS)[number], cuantas: number): Promise<void> {
  const db = payload.db.drizzle;
  let padre = idDelSitio;
  if (columna.deLaVersion) {
    const { rows } = await db.execute(sql`SELECT id FROM _sitios_v WHERE parent_id = ${idDelSitio} ORDER BY id LIMIT 1`);
    padre = Number(rows[0]?.["id"]);
    expect(padre, "el borrador tiene su versión").toBeGreaterThan(0);
  }
  const tipo = sql.identifier(`enum_${columna.tabla}_variante`);
  const tabla = sql.identifier(columna.tabla);
  const { rows: previas } = await db.execute(sql`SELECT count(*)::int AS total FROM ${tabla} WHERE _parent_id = ${padre}`);
  for (let orden = Number(previas[0]?.["total"]) + 1; orden <= Number(previas[0]?.["total"]) + cuantas; orden += 1) {
    const camino = `secciones.${orden}`;
    // Las tablas de las versiones tienen el id serial; las de la tabla principal lo guardan como texto.
    if (columna.deLaVersion) {
      await db.execute(sql`INSERT INTO ${tabla} (_order, _parent_id, _path, variante) VALUES (${orden}, ${padre}, ${camino}, ${columna.valor}::${tipo})`);
    } else {
      await db.execute(sql`INSERT INTO ${tabla} (id, _order, _parent_id, _path, variante) VALUES (${`a-mano-${orden}`}, ${orden}, ${padre}, ${camino}, ${columna.valor}::${tipo})`);
    }
  }
}

async function borrarSitio(id: number): Promise<void> {
  await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id, overrideAccess: true }));
}

describe("la migración de las variantes del rediseño", () => {
  it("va después de la de la foto del decant y antes de la de la portada con giro y la de las secciones del rediseño y la del molde de Axs y las de los bloques de Axs, las dos del molde de comercios y la de los textos de la maqueta de Axs, la última registrada y la primera que baja", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-11)).toEqual(["rediseno_productos", "rediseno_valores", "rediseno_portada", "rediseno_secciones", "rediseno_contador", "molde_axs_valores", "bloques_de_axs_1", "bloques_de_axs_2", "comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-10)?.name).toBe(NOMBRE);
  });

  it("cada tipo suma su variante al final, sin mover las de antes, y el valor por defecto de cada columna sigue siendo el primero", async () => {
    for (const [tipo, valores] of Object.entries(TIPOS)) expect(await valoresDe(tipo), tipo).toEqual(valores);

    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, udt_name, column_default FROM information_schema.columns
      WHERE table_schema = 'public' AND column_name = 'variante' AND udt_name IN (${sql.join(Object.keys(TIPOS).map((tipo) => sql`${tipo}`), sql`, `)})
      ORDER BY table_name`);
    expect(rows).toHaveLength(8);
    // El primero de cada lista es el valor por defecto de la columna: `retratoAlCostado`, `lista`, `grilla` o `escenario`.
    for (const fila of rows) {
      const primero = TIPOS[String(fila["udt_name"]) as keyof typeof TIPOS][0];
      expect(String(fila["column_default"]), String(fila["table_name"])).toMatch(new RegExp(`^'${primero}'::`));
    }
  });

  it("la comprobación mira cada columna que usa los ocho tipos, con el valor que suma", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name IN (${sql.join(Object.keys(TIPOS).map((tipo) => sql`${tipo}`), sql`, `)})`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase).toHaveLength(8);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
    expect(Object.fromEntries(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, valores }) => [tabla, valores]))).toEqual(
      Object.fromEntries(COLUMNAS.map(({ tabla, valor }) => [tabla, [valor]])),
    );
  });

  it("sin filas que la traben, baja los ocho valores y vuelve a subir con el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await REDISENO.down(argumentos);
    const revertido = Object.fromEntries(await Promise.all(Object.keys(TIPOS).map(async (tipo) => [tipo, await valoresDe(tipo)] as const)));
    await REDISENO.up(argumentos);

    expect(revertido).toEqual({
      enum_sitios_blocks_portada_variante: ["retratoAlCostado", "fotoCompleta"],
      enum_sitios_blocks_enlaces_variante: ["lista", "columnas"],
      enum_sitios_blocks_catalogo_variante: ["grilla", "lista"],
      enum_sitios_pasarela_variante: ["escenario"],
      enum__sitios_v_blocks_portada_variante: ["retratoAlCostado", "fotoCompleta"],
      enum__sitios_v_blocks_enlaces_variante: ["lista", "columnas"],
      enum__sitios_v_blocks_catalogo_variante: ["grilla", "lista"],
      enum__sitios_pasarela_v_variante: ["escenario"],
    });
    expect(await esquema()).toEqual(antes);
  });

  it.each(COLUMNAS)("revertir con una sección en la variante nueva de $tabla se niega sin cambiar nada y dice cuántas", async (columna) => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await ponerFilas(sitio.id, columna, 1);
      await expect(REDISENO.down(argumentos)).rejects.toThrow(mensaje(1, columna.tabla, columna.valor));
      expect(await esquema()).toEqual(antes);

      await ponerFilas(sitio.id, columna, 2);
      await expect(REDISENO.down(argumentos)).rejects.toThrow(mensaje(3, columna.tabla, columna.valor));
      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(columna.tabla)} WHERE variante::text = ${columna.valor}`);
      expect(rows[0]?.["total"], "no borra nada").toBe(3);
    } finally {
      await borrarSitio(sitio.id);
    }
  });

  it("cada migración de la tanda que baja después se niega por la variante nueva antes de tocar nada", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await ponerFilas(sitio.id, COLUMNAS[0], 1);
      for (const migracion of [...LAS_ULTIMAS].reverse()) {
        await expect(migracion.down(argumentos), migracion.name).rejects.toThrow(mensaje(1, "sitios_blocks_portada", "giro"));
        expect(await esquema(), migracion.name).toEqual(antes);
      }
    } finally {
      await borrarSitio(sitio.id);
    }
  });

  it("con un valor de antes en la misma columna no se niega: solo cuentan los valores que sumó", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await payload.db.drizzle.execute(
        sql`INSERT INTO sitios_blocks_portada (id, _order, _parent_id, _path, variante) VALUES ('de-antes', 1, ${sitio.id}, 'secciones.1', 'fotoCompleta')`,
      );
      await expect(comprobarQueNingunaFilaUsaLosValoresNuevos(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await borrarSitio(sitio.id);
    }
  });
});
