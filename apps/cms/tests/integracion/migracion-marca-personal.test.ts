import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261218_072932_marca_personal_valores";
import { contenidoMinimoDeMarcaPersonal, contenidoMinimoDeSitio, crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

// Cada `down()` de la tanda corre todas sus negativas y cada test compara el esquema entero: con la suite completa en paralelo, los
// tests de este archivo pasaban los 30 segundos (lo anotó el cierre del proyecto de cobros). El tope de este archivo es más alto.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

/**
 * Las dos migraciones del molde de marca personal (tarea 1 del proyecto 4, D55): la de valores suma valores a tipos
 * enumerados que ya existían y la de bloques, las tablas nuevas. Revertir la tanda baja primero la de bloques, cada una en
 * su transacción. Si una fila usa un valor nuevo, la de valores no puede volver el tipo al de antes: las dos se niegan
 * antes de tocar nada, así la tanda no queda a medio revertir. Ninguna borra filas.
 *
 * Los tests corren en orden sobre la base de este archivo: primero la tanda sin filas que la traben, después con ellas.
 */

const TRAMO = migracionesEntre("_marca_personal_valores", "_marca_personal_bloques");
const VALORES = migracionDelTramo(TRAMO, "_marca_personal_valores");
const BLOQUES = migracionDelTramo(TRAMO, "_marca_personal_bloques");

/**
 * Las que cambian después las mismas tablas y tipos (H2 del molde de perfumerías): la de valores de este molde rearma los
 * tipos con los valores de entonces, sin los de después, y la de bloques suelta las tablas de las propuestas, con las
 * columnas que el precio promocional les sumó. En una reversión de verdad se deshacen primero las más nuevas, y este test
 * lo hace igual: en orden inverso antes y en orden directo después.
 */
const POSTERIORES_DE_LOS_TIPOS = [
  migracionDelTramo(migracionesEntre("_perfumes_valores", "_perfumes_valores"), "_perfumes_valores"),
  migracionDelTramo(migracionesEntre("_precio_promocional", "_precio_promocional"), "_precio_promocional"),
  // Las secciones de productos (tarea 4 del molde de perfumerías): la de valores suma destinos a `enum_accion_destino`, que el
  // `down()` de la de valores de este molde rearma, y la de bloques crea columnas de ese tipo.
  ...migracionesEntre("_perfumes_secciones_valores", "_perfumes_secciones_bloques"),
  // Las secciones de lujo (tarea 6 del molde de perfumerías): la de valores suma el molde, las paletas y dos destinos, que el
  // `down()` de la de valores de este molde rearma, y la de bloques crea columnas del destino de una acción.
  ...migracionesEntre("_lujo_valores", "_lujo_bloques"),
  // La paleta oscura de Sabrina (tarea 15b): suma un valor a la paleta, que el `down()` de la de valores de este molde rearma.
  ...migracionesEntre("_paleta_oscura_de_sabrina", "_paleta_oscura_de_sabrina"),
  // El catálogo extendido de decants (tarea 5 del sitio de decants): sus tablas de grupos de filtros cuelgan de las del bloque de
  // catálogo que la de bloques de perfumes crea, y esa se suelta con `CASCADE`: baja antes y vuelve a subir después. Las de productos,
  // fotos y género de decants (tareas 1, 2 y 4) no tocan estas tablas ni estos tipos y no hace falta bajarlas.
  ...migracionesEntre("_decants_catalogo", "_decants_catalogo"),
  // Las secciones exclusivas de decants (tarea 11 del sitio de decants): la de valores suma tres destinos a `enum_accion_destino`,
  // que el `down()` de la de valores de este molde rearma, y la de bloques crea columnas de ese tipo.
  ...migracionesEntre("_decants_secciones_valores", "_decants_secciones_bloques"),
  // El molde y las paletas de decants (tarea 12 del sitio de decants): suman el molde `decants` y dos paletas a los mismos tipos,
  // que el `down()` de la de valores de este molde rearma sin ellos. Es la última registrada: baja antes que todas y sube después.
  ...migracionesEntre("_decants_valores", "_decants_valores"),
  // La nota de la pasarela (tarea 17 del sitio de decants): una columna de las tablas de la pasarela, que la de bloques de lujo suelta y
  // vuelve a crear sin ella. Es la última registrada: baja antes que todas y sube después.
  ...migracionesEntre("_decants_pasarela_nota", "_decants_pasarela_nota"),
  // La foto del decant (tarea 1 del rediseño de los sitios): una columna de `productos`, que la de productos suelta con `CASCADE` y vuelve
  // a crear sin ella. Baja antes que todas las anteriores y sube después.
  ...migracionesEntre("_rediseno_productos", "_rediseno_productos"),
  // Las variantes del rediseño (tarea 2 del rediseño de los sitios): suman `giro` y `conFoto` a los tipos de la variante de la portada y
  // de los enlaces, que la de bloques de este molde suelta y vuelve a crear sin ellos. Es la última registrada: baja antes que todas y
  // sube después.
  ...migracionesEntre("_rediseno_valores", "_rediseno_valores"),
  // La portada con giro (tarea 3 del rediseño de los sitios): columnas de las tablas de la portada, que la de bloques de este molde suelta
  // y vuelve a crear sin ellas, y una clave foránea a `productos`. Es la última registrada: baja antes que todas y sube después.
  ...migracionesEntre("_rediseno_portada", "_rediseno_portada"),
  // Los campos de las secciones del rediseño (tarea 4): columnas de las tablas del catálogo, la pasarela y los enlaces (con una clave
  // foránea a `medios`) y las medidas de «Qué es», que la de bloques de este molde suelta y vuelve a crear sin ellas. Es la última
  // registrada: baja antes que todas y sube después.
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
const TIPOS_CON_VALORES_NUEVOS = [
  "enum_icono",
  "enum_accion_destino",
  "enum_sitios_molde",
  "enum__sitios_v_version_molde",
  "enum_sitios_paleta",
  "enum__sitios_v_version_paleta",
];

/**
 * Las tablas que crea la migración de bloques (sus filas se van con ellas al revertir) y las de los bloques que vinieron después
 * con columnas de los mismos tipos (las secciones de productos y las de lujo del molde de perfumerías), que tampoco son «de antes».
 * La pasarela de productos lleva `dbName`: sus tablas son `sitios_pasarela` y `_sitios_pasarela_v`. Los tres bloques exclusivos de
 * decants (tarea 11 del sitio de decants) también vinieron después.
 */
const TABLAS_DE_LOS_BLOQUES =
  /blocks_(portada|galeria|enlaces|cifras|propuestas|contenidos|catalogo|destacados|promociones|local|producto_estrella|decants_que_es|decants_como_pedir|decants_combos)|^_?sitios_pasarela/;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema que tocan las dos migraciones: cada columna con su tipo y cada valor de cada tipo enumerado. */
async function esquema(): Promise<string> {
  const db = payload.db.drizzle;
  const { rows: columnas } = await db.execute(sql`
    SELECT table_name, column_name, udt_name FROM information_schema.columns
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

/** Un sitio de Sabrina con un ícono nuevo en su propósito. */
async function sabrinaConElIconoNuevo(): Promise<void> {
  const clienta = await crearClienta();
  const datos = await contenidoMinimoDeSitio(clienta);
  const secciones = (datos["secciones"] as Array<Record<string, unknown>>).map((seccion) =>
    seccion["blockType"] === "proposito" ? { ...seccion, icono: "eye" } : seccion,
  );
  await crearSitio(clienta, { datos: { secciones } });
}

describe("las migraciones del molde de marca personal", () => {
  it("la comprobación mira cada columna de las tablas de antes que usa un tipo con valores nuevos", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name IN (${sql.join(TIPOS_CON_VALORES_NUEVOS.map((tipo) => sql`${tipo}`), sql`, `)})`);
    const enLaBase = rows
      .map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`)
      .filter((columna) => !TABLAS_DE_LOS_BLOQUES.test(columna))
      .sort();

    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
  });

  it("sin filas que usen un valor nuevo, la tanda baja entera y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    for (const posterior of [...POSTERIORES_DE_LOS_TIPOS].reverse()) await posterior.down(argumentos);
    await BLOQUES.down(argumentos);
    await VALORES.down(argumentos);
    const revertida = await esquema();
    const moldesRevertidos = await valoresDe("enum_sitios_molde");
    await VALORES.up(argumentos);
    await BLOQUES.up(argumentos);
    for (const posterior of POSTERIORES_DE_LOS_TIPOS) await posterior.up(argumentos);

    expect(moldesRevertidos).toEqual(["sabrina"]);
    expect(revertida).not.toContain("sitios_blocks_portada");
    expect(await esquema()).toEqual(antes);
  });

  it("con un sitio de marca personal, las dos se niegan y no cambian nada", async () => {
    const clienta = await crearClienta();
    await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await expect(BLOQUES.down(argumentos)).rejects.toThrow(
      "No se puede revertir el molde de marca personal: la tabla «sitios» usa el valor «marcaPersonal» en «molde», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no borra nada.",
    );
    await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «marcaPersonal» en «molde»");

    expect(await esquema()).toEqual(antes);
  });

  it("con un ícono nuevo en el propósito de Sabrina, las dos se niegan, no cambian nada y no borran la fila", async () => {
    await sabrinaConElIconoNuevo();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await expect(BLOQUES.down(argumentos)).rejects.toThrow("la tabla «sitios_blocks_proposito» usa el valor «eye» en «icono»");
    await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «sitios_blocks_proposito» usa el valor «eye» en «icono»");

    expect(await esquema()).toEqual(antes);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM sitios_blocks_proposito WHERE icono = 'eye'`);
    expect(Number(rows[0]?.["total"])).toBe(1);
  });
});
