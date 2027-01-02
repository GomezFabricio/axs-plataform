import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunaPortadaTengaDatosDelGiro } from "@/migrations/20261229_073647_rediseno_portada";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de la portada con giro (tarea 3 del rediseño de los sitios, DP8): seis columnas en cada una de las dos tablas de la
 * portada (la publicada y la de las versiones): el énfasis, el producto (con su clave foránea a `productos`, `ON DELETE set null`, y su
 * índice), el material y los tres textos del giro, con su texto de partida. No hay columna de leyenda de imagen ilustrativa (D8, G6).
 * `down()` las suelta con lo que tengan, así que se niega antes de tocar nada si alguna portada tiene énfasis, producto o material, o un
 * texto del giro distinto del de la migración, y dice cuántas, de qué tabla. Es la última registrada, la primera que baja, y su
 * negativa va primera en la tanda.
 *
 * Los tests corren en orden sobre la base de este archivo: primero sin sitios, después con ellos.
 */

const PORTADA = migracionDelTramo(migracionesEntre("_rediseno_portada", "_rediseno_portada"), "_rediseno_portada");
const NOMBRE = PORTADA.name;
/** Las últimas de la tanda, de la del molde de decants a la del contador (con las de cobros y del alta antes de las del rediseño), en el orden en que se aplican. */
const LAS_ULTIMAS = migracionesEntre("_decants_valores", "_molde_axs_valores");
const TABLAS = ["sitios_blocks_portada", "_sitios_v_blocks_portada"] as const;
const COLUMNAS = [
  { nombre: "enfasis", defecto: null },
  { nombre: "producto_id", defecto: null },
  { nombre: "material", defecto: null },
  { nombre: "textos_pausar", defecto: "'Pausar el giro'::character varying" },
  { nombre: "textos_seguir", defecto: "'Seguir el giro'::character varying" },
  { nombre: "textos_ver_el_giro", defecto: "'Ver el giro'::character varying" },
] as const;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo, su valor por defecto y si admite nulo, y cada índice y clave foránea. */
async function esquema(): Promise<string> {
  const db = payload.db.drizzle;
  const { rows: columnas } = await db.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: indices } = await db.execute(sql`SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' ORDER BY indexname`);
  const { rows: claves } = await db.execute(sql`
    SELECT constraint_name, delete_rule FROM information_schema.referential_constraints WHERE constraint_schema = 'public' ORDER BY constraint_name`);
  return JSON.stringify({ columnas, indices, claves });
}

async function laColumna(tabla: string, columna: string): Promise<{ udt_name: string; column_default: string | null; is_nullable: string } | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${tabla} AND column_name = ${columna}`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

function mensaje(quienes: string): string {
  return `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (el énfasis, el producto, el material o un texto del giro). Cambialos a mano antes de revertir: la migración no borra nada.`;
}

/** Un sitio con su portada de siempre (sin énfasis, producto ni material, con los textos de partida), publicado: tiene fila publicada y de versión. */
async function sitioConPortada(): Promise<number> {
  const clienta = await crearClienta();
  return (await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) })).id;
}

/** Cambia una columna de la portada publicada de ese sitio. */
async function enLaPublicada(sitio: number, cambio: ReturnType<typeof sql>): Promise<void> {
  await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_portada SET ${cambio} WHERE _parent_id = ${sitio}`);
}

/** Cambia una columna de la portada de las versiones de ese sitio. */
async function enLasVersiones(sitio: number, cambio: ReturnType<typeof sql>): Promise<void> {
  await payload.db.drizzle.execute(
    sql`UPDATE _sitios_v_blocks_portada SET ${cambio} WHERE _parent_id IN (SELECT id FROM _sitios_v WHERE parent_id = ${sitio})`,
  );
}

/** Deja la portada de ese sitio como nació, en las dos tablas. */
async function dejarComoNacio(sitio: number): Promise<void> {
  const nacida = sql`enfasis = NULL, producto_id = NULL, material = NULL, textos_pausar = 'Pausar el giro', textos_seguir = 'Seguir el giro', textos_ver_el_giro = 'Ver el giro'`;
  await limpiarSinTaparElFallo(async () => {
    await enLaPublicada(sitio, nacida);
    await enLasVersiones(sitio, nacida);
  });
}

async function borrarSitios(ids: readonly number[]): Promise<void> {
  await limpiarSinTaparElFallo(async () => {
    for (const id of ids) await payload.delete({ collection: "sitios", id, overrideAccess: true });
  });
}

describe("la migración de la portada con giro", () => {
  it("va después de la de las variantes y antes de la de las secciones y la del molde de Axs y las de los bloques de Axs, las dos del molde de comercios y la de los textos de la maqueta de Axs, la última registrada y la primera que baja", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-11)).toEqual(["rediseno_productos", "rediseno_valores", "rediseno_portada", "rediseno_secciones", "rediseno_contador", "molde_axs_valores", "bloques_de_axs_1", "bloques_de_axs_2", "comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-9)?.name).toBe(NOMBRE);
    expect(NOMBRE > migrations.at(-10)!.name).toBe(true);
  });

  it("cada tabla de la portada tiene las seis columnas: el énfasis, el producto y el material vacíos, y los tres textos con el de partida", async () => {
    for (const tabla of TABLAS) {
      for (const { nombre, defecto } of COLUMNAS) {
        const columna = await laColumna(tabla, nombre);
        expect(columna, `${tabla}.${nombre}`).toMatchObject({ udt_name: nombre === "producto_id" ? "int4" : "varchar", column_default: defecto, is_nullable: "YES" });
      }
      // G6 y D8: ni columna ni texto de leyenda de imagen ilustrativa.
      expect(await laColumna(tabla, "textos_leyenda_del_giro"), tabla).toBeUndefined();
    }
  });

  it("la clave foránea del producto va a productos y borra a null, y el índice es de la columna, en las dos tablas", async () => {
    for (const [tabla, clave, indice] of [
      ["sitios_blocks_portada", "sitios_blocks_portada_producto_id_productos_id_fk", "sitios_blocks_portada_producto_idx"],
      ["_sitios_v_blocks_portada", "_sitios_v_blocks_portada_producto_id_productos_id_fk", "_sitios_v_blocks_portada_producto_idx"],
    ] as const) {
      const { rows: claves } = await payload.db.drizzle.execute(sql`
        SELECT rc.delete_rule, ccu.table_name AS tabla FROM information_schema.referential_constraints rc
        JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = rc.constraint_name AND ccu.constraint_schema = rc.constraint_schema
        WHERE rc.constraint_name = ${clave}`);
      const { rows: indices } = await payload.db.drizzle.execute(sql`SELECT indexdef FROM pg_indexes WHERE indexname = ${indice}`);

      expect(claves, tabla).toEqual([{ delete_rule: "SET NULL", tabla: "productos" }]);
      expect(String(indices[0]?.["indexdef"]), tabla).toContain(`ON public.${tabla} USING btree (producto_id)`);
    }
  });

  it("revertir sin portadas con datos baja las columnas, las claves y los índices, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await PORTADA.down(argumentos);
    const revertido = {
      columnas: await Promise.all(TABLAS.flatMap((tabla) => COLUMNAS.map(({ nombre }) => laColumna(tabla, nombre)))),
      claves: (await payload.db.drizzle.execute(sql`SELECT constraint_name FROM information_schema.referential_constraints WHERE constraint_name LIKE '%blocks_portada_producto%'`)).rows,
      indices: (await payload.db.drizzle.execute(sql`SELECT indexname FROM pg_indexes WHERE indexname LIKE '%blocks_portada_producto%'`)).rows,
    };
    await PORTADA.up(argumentos);

    expect(revertido.columnas.filter((columna) => columna !== undefined)).toEqual([]);
    expect(revertido.claves).toEqual([]);
    expect(revertido.indices).toEqual([]);
    expect(await esquema()).toEqual(antes);
  });

  it("si las columnas ya no están (la migración de los bloques bajó antes), la negativa no mira nada y no falla", async () => {
    const argumentos = await argumentosDeMigracion(payload);

    await PORTADA.down(argumentos);
    try {
      await expect(comprobarQueNingunaPortadaTengaDatosDelGiro(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await PORTADA.up(argumentos);
    }
  });

  it("una portada como nació (los textos de partida, sin énfasis, producto ni material) no cuenta", async () => {
    const sitio = await sitioConPortada();
    const argumentos = await argumentosDeMigracion(payload);

    try {
      const { rows } = await payload.db.drizzle.execute(sql`SELECT textos_pausar, textos_seguir, textos_ver_el_giro FROM sitios_blocks_portada WHERE _parent_id = ${sitio}`);
      expect(rows).toEqual([{ textos_pausar: "Pausar el giro", textos_seguir: "Seguir el giro", textos_ver_el_giro: "Ver el giro" }]);

      await expect(comprobarQueNingunaPortadaTengaDatosDelGiro(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await borrarSitios([sitio]);
    }
  });

  it("vacío y nulo no cuentan: ni un énfasis ni un material en blanco, ni un texto vaciado", async () => {
    const sitio = await sitioConPortada();
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await enLaPublicada(sitio, sql`enfasis = '', material = '', textos_pausar = '', textos_seguir = NULL`);
      await expect(comprobarQueNingunaPortadaTengaDatosDelGiro(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await borrarSitios([sitio]);
    }
  });

  it.each([
    ["un énfasis", sql`enfasis = 'Formosa'`],
    ["un material", sql`material = 'al-haramain-amber-oud-gold-edition'`],
    ["un texto de pausar distinto", sql`textos_pausar = 'Detener el giro'`],
    ["un texto de seguir distinto", sql`textos_seguir = 'Retomar'`],
    ["un texto de ver el giro distinto", sql`textos_ver_el_giro = 'Mirar el giro'`],
  ])("revertir con una portada con %s se niega, sin cambiar nada, y dice cuántas", async (_cual, cambio) => {
    const sitio = await sitioConPortada();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await enLaPublicada(sitio, cambio);

      await expect(PORTADA.down(argumentos)).rejects.toThrow(mensaje("1 portada de la tabla «sitios_blocks_portada» tiene"));
      expect(await esquema()).toEqual(antes);
    } finally {
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });

  it("revertir con una portada con producto se niega, sin cambiar nada, y la clave foránea no se pierde", async () => {
    const clienta = await crearClienta();
    const producto = await crearProducto(clienta);
    const sitio = (await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) })).id;
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await enLaPublicada(sitio, sql`producto_id = ${producto.id}`);

      await expect(PORTADA.down(argumentos)).rejects.toThrow(mensaje("1 portada de la tabla «sitios_blocks_portada» tiene"));
      expect(await esquema()).toEqual(antes);
      // El producto que se borra deja la portada sin él (ON DELETE set null) y no la borra.
      await payload.db.drizzle.execute(sql`DELETE FROM productos WHERE id = ${producto.id}`);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT producto_id FROM sitios_blocks_portada WHERE _parent_id = ${sitio}`);
      expect(rows).toEqual([{ producto_id: null }]);
    } finally {
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });

  it("cuenta también las portadas de las versiones, dice la tabla de cada una y suma las de cada tabla", async () => {
    const sitios = [await sitioConPortada(), await sitioConPortada()];
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await enLasVersiones(sitios[0]!, sql`enfasis = 'Formosa'`);
      await expect(PORTADA.down(argumentos)).rejects.toThrow(mensaje("1 portada de la tabla «_sitios_v_blocks_portada» tiene"));

      for (const sitio of sitios) await enLaPublicada(sitio, sql`material = 'clave'`);
      await expect(PORTADA.down(argumentos)).rejects.toThrow(
        mensaje("2 portadas de la tabla «sitios_blocks_portada» y 1 portada de la tabla «_sitios_v_blocks_portada» tienen"),
      );
      expect(await esquema()).toEqual(antes);
    } finally {
      for (const sitio of sitios) await dejarComoNacio(sitio);
      await borrarSitios(sitios);
    }
  });

  it("su negativa va primera en la tanda: con la variante giro y un énfasis a la vez, el motivo que se dice es la portada y no la variante", async () => {
    const sitio = await sitioConPortada();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await enLaPublicada(sitio, sql`variante = 'giro', enfasis = 'Formosa'`);

      await expect(PORTADA.down(argumentos)).rejects.toThrow(mensaje("1 portada de la tabla «sitios_blocks_portada» tiene"));
      expect(await esquema()).toEqual(antes);
    } finally {
      await enLaPublicada(sitio, sql`variante = 'retratoAlCostado'`);
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });

  it("cada migración de la tanda que baja después se niega por la portada con datos antes de tocar nada, la de la portada primera", async () => {
    const sitio = await sitioConPortada();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await enLaPublicada(sitio, sql`enfasis = 'Formosa'`);
      for (const migracion of [...LAS_ULTIMAS].reverse()) {
        await expect(migracion.down(argumentos), migracion.name).rejects.toThrow(mensaje("1 portada de la tabla «sitios_blocks_portada» tiene"));
        expect(await esquema(), migracion.name).toEqual(antes);
      }
    } finally {
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });
});
