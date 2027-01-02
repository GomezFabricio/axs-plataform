import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { PLANTILLAS } from "@axs/cms-client";
import { TABLAS_CON_PROMOCION, TEXTO_DE_LA_PLANTILLA } from "@/migrations/20261219_210146_precio_promocional";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { conLosTiposEnElMolde } from "../soporte/moldeSinTipo";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración del precio promocional (tarea 3 del proyecto 4b): suma el monto de la promoción y su día a las tres tablas con
 * un precio y el texto de la fecha a los ajustes. Es la última de la tanda, así que baja primero: con una promoción cargada
 * se niega sin tocar nada ni borrar nada, y sin ninguna baja y vuelve a subir igual (el patrón de D55 del proyecto 4). Los
 * tests que revierten las tablas que ella toca (`mudanza-de-contenido`, `migracion-marca-personal` y `migracion-productos`) la
 * bajan antes y la vuelven a subir después.
 */

const PRECIO_PROMOCIONAL = migracionDelTramo(migracionesEntre("_precio_promocional", "_precio_promocional"), "_precio_promocional");
/**
 * Los combos de decants (tarea 11 del sitio de decants) nacen después y también guardan un precio con promoción: esta migración no
 * los conoce y sus columnas se quedan cuando ella baja. Lo que pasa con una promoción de un combo lo dice la de las secciones de
 * decants (que se niega con un combo guardado).
 */
const TABLAS_DE_LOS_COMBOS = ["_sitios_v_blocks_decants_combos_combos", "sitios_blocks_decants_combos_combos"];
const COLUMNAS_DE_LOS_AJUSTES = [
  { tabla: "sitios", columna: "textos_de_precios_promocion_hasta" },
  { tabla: "_sitios_v", columna: "version_textos_de_precios_promocion_hasta" },
];

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Las promociones y los textos que un test deja cargados se quitan en SQL, así el siguiente encuentra las tablas como estaban. */
afterEach(async () => {
  for (const tabla of TABLAS_CON_PROMOCION) {
    await payload.db.drizzle.execute(sql`UPDATE ${sql.identifier(tabla)} SET "precio_promocional" = NULL, "precio_promocion_hasta" = NULL`);
  }
  for (const { tabla, columna } of COLUMNAS_DE_LOS_AJUSTES) {
    await payload.db.drizzle.execute(sql`UPDATE ${sql.identifier(tabla)} SET ${sql.identifier(columna)} = NULL`);
  }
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

async function tablasConLaColumna(columna: string): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT table_name FROM information_schema.columns WHERE table_schema = 'public' AND column_name = ${columna} ORDER BY table_name`);
  return rows.map((fila) => String(fila["table_name"]));
}

async function cuantos(tabla: string): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`);
  return Number(rows[0]?.["total"]);
}

/** Un producto con una presentación en promoción. */
async function productoConPromocion(): Promise<number> {
  const producto = await crearProducto(await crearClienta(), {
    presentaciones: [{ etiqueta: "100 ml", precio: { monto: 52000, desde: false, promocional: 41000, promocionHasta: "2027-01-31T00:00:00.000Z" } }],
  });
  return producto.id;
}

/** Un sitio de marca personal publicado con una propuesta en promoción: deja una fila en la tabla de lo publicado y otra en la de las versiones. */
async function sitioConPropuestaEnPromocion(): Promise<void> {
  const clienta = await crearClienta();
  const datos = await contenidoMinimoDeMarcaPersonal(clienta);
  const propuestas = {
    blockType: "propuestas",
    variante: "destacadaYLista",
    visible: true,
    titulo: "Lo que ofrezco",
    propuestas: [{ nombre: "Pack", descripcion: "Todo junto", precio: { monto: 85000, desde: false, promocional: 68000 }, destacada: false }],
  };
  await conLosTiposEnElMolde("marcaPersonal", { propuestas: ["destacadaYLista"] }, () =>
    crearSitio(clienta, {
      datos: {
        ...datos,
        secciones: [...(datos["secciones"] as unknown[]), propuestas],
        textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
      },
    }),
  );
}

/** Un sitio con ese texto de la fecha en lo publicado y, si se pide, otro en su versión (en SQL, como lo dejaría el panel). */
async function sitioConElTexto(texto: string, textoDeLaVersion = texto): Promise<number> {
  const sitio = await crearSitio(await crearClienta());
  await payload.db.drizzle.execute(sql`UPDATE "sitios" SET "textos_de_precios_promocion_hasta" = ${texto} WHERE "id" = ${sitio.id}`);
  await payload.db.drizzle.execute(
    sql`UPDATE "_sitios_v" SET "version_textos_de_precios_promocion_hasta" = ${textoDeLaVersion} WHERE "parent_id" = ${sitio.id}`,
  );
  return sitio.id;
}

describe("la migración del precio promocional", () => {
  it("la comprobación mira cada tabla que guarda un precio con promoción", async () => {
    expect([...TABLAS_CON_PROMOCION, ...TABLAS_DE_LOS_COMBOS].sort()).toEqual(await tablasConLaColumna("precio_promocional"));
    expect([...TABLAS_CON_PROMOCION, ...TABLAS_DE_LOS_COMBOS].sort()).toEqual(await tablasConLaColumna("precio_promocion_hasta"));
  });

  it("sin promociones cargadas baja, quita las columnas y los textos, y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await PRECIO_PROMOCIONAL.down(argumentos);
    const revertido = { monto: await tablasConLaColumna("precio_promocional"), dia: await tablasConLaColumna("precio_promocion_hasta") };
    const textos = await Promise.all(COLUMNAS_DE_LOS_AJUSTES.map(async ({ columna }) => (await tablasConLaColumna(columna)).length));
    await PRECIO_PROMOCIONAL.up(argumentos);

    expect(revertido).toEqual({ monto: [...TABLAS_DE_LOS_COMBOS].sort(), dia: [...TABLAS_DE_LOS_COMBOS].sort() });
    expect(textos).toEqual([0, 0]);
    expect(await esquema()).toEqual(antes);
    for (const { tabla, columna } of COLUMNAS_DE_LOS_AJUSTES) expect(await tablasConLaColumna(columna)).toEqual([tabla]);
  });

  it("el texto que la migración llama «de la plantilla» es el que pone la plantilla de marca personal", () => {
    expect(PLANTILLAS.marcaPersonal?.ajustes.textosDePrecios.promocionHasta).toBe(TEXTO_DE_LA_PLANTILLA);
  });

  it("el texto vacío o igual al de la plantilla no frena la vuelta atrás", async () => {
    await sitioConElTexto(TEXTO_DE_LA_PLANTILLA);
    await sitioConElTexto("");
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await PRECIO_PROMOCIONAL.down(argumentos);
    await PRECIO_PROMOCIONAL.up(argumentos);

    expect(await esquema()).toEqual(antes);
  });

  it("con el texto de la fecha cambiado se niega, dice cuántos sitios lo tienen cambiado y no cambia ni borra nada", async () => {
    const primero = await sitioConElTexto("Vale hasta el {fecha}");
    const segundo = await sitioConElTexto(TEXTO_DE_LA_PLANTILLA, "Solo hasta el {fecha}");
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await expect(PRECIO_PROMOCIONAL.down(argumentos)).rejects.toThrow(
      "No se puede revertir el precio promocional: 2 sitios tienen cambiado el texto de la fecha de la promoción («Hasta el {fecha}» es el de la plantilla), en la tabla «sitios» o en sus versiones. Dejá esos textos vacíos o como los de la plantilla a mano antes de revertir: la migración no borra textos.",
    );

    expect(await esquema()).toEqual(antes);
    const { rows } = await payload.db.drizzle.execute(
      sql`SELECT id, "textos_de_precios_promocion_hasta" AS texto FROM "sitios" WHERE id IN (${primero}, ${segundo}) ORDER BY id`,
    );
    expect(rows.map((fila) => fila["texto"])).toEqual(["Vale hasta el {fecha}", TEXTO_DE_LA_PLANTILLA]);
    const { rows: versiones } = await payload.db.drizzle.execute(
      sql`SELECT "version_textos_de_precios_promocion_hasta" AS texto FROM "_sitios_v" WHERE "parent_id" = ${segundo}`,
    );
    expect(versiones.map((fila) => fila["texto"])).toEqual(["Solo hasta el {fecha}"]);
  });

  it("con un solo sitio el mensaje va en singular, y alcanza con el texto de una versión", async () => {
    await sitioConElTexto(TEXTO_DE_LA_PLANTILLA, "Hasta el {fecha}, nada más");
    const argumentos = await argumentosDeMigracion(payload);

    await expect(PRECIO_PROMOCIONAL.down(argumentos)).rejects.toThrow("1 sitio tiene cambiado el texto de la fecha de la promoción");
  });

  it("con una presentación en promoción se niega, dice la tabla y no cambia ni borra nada", async () => {
    const id = await productoConPromocion();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await expect(PRECIO_PROMOCIONAL.down(argumentos)).rejects.toThrow(
      "No se puede revertir el precio promocional: la tabla «productos_presentaciones» tiene un precio con promoción. Quitá esas promociones a mano antes de revertir: la migración no borra promociones.",
    );

    expect(await esquema()).toEqual(antes);
    const guardado = await payload.findByID({ collection: "productos", id, depth: 0, overrideAccess: true });
    expect(guardado.presentaciones?.[0]?.precio).toMatchObject({ monto: 52000, promocional: 41000 });
  });

  it("con una propuesta en promoción se niega, en lo publicado y en sus versiones", async () => {
    await sitioConPropuestaEnPromocion();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await expect(PRECIO_PROMOCIONAL.down(argumentos)).rejects.toThrow("la tabla «sitios_blocks_propuestas_propuestas» tiene un precio con promoción");
    // Sin lo publicado, la fila de la versión alcanza para que se niegue.
    await payload.db.drizzle.execute(sql`UPDATE "sitios_blocks_propuestas_propuestas" SET "precio_promocional" = NULL`);
    await expect(PRECIO_PROMOCIONAL.down(argumentos)).rejects.toThrow("la tabla «_sitios_v_blocks_propuestas_propuestas» tiene un precio con promoción");

    expect(await esquema()).toEqual(antes);
    expect(await cuantos("_sitios_v_blocks_propuestas_propuestas")).toBeGreaterThan(0);
  });

  it("un día de vencimiento sin monto también cuenta, y con varios el mensaje dice cuántos", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { presentaciones: [{ etiqueta: "50 ml", precio: { monto: 30000, desde: false, promocionHasta: "2027-01-31T00:00:00.000Z" } }] });
    const argumentos = await argumentosDeMigracion(payload);

    await expect(PRECIO_PROMOCIONAL.down(argumentos)).rejects.toThrow("la tabla «productos_presentaciones» tiene un precio con promoción");

    await crearProducto(clienta, { presentaciones: [{ etiqueta: "50 ml", precio: { monto: 30000, desde: false, promocional: 25000 } }] });
    await expect(PRECIO_PROMOCIONAL.down(argumentos)).rejects.toThrow("la tabla «productos_presentaciones» tiene 2 precios con promoción");
  });
});
