import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { comprobarQueNoHayListasNiCuponesDePersonas } from "@/migrations/20261228_001500_listas_y_cupones";
import { migrations } from "@/migrations";
import { crearClienta, crearCupon, crearListaDePrecios, crearProducto, obtenerPayloadDeTest, quitarListaDePrecios } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de las listas de precios y los cupones (tarea 4 del proyecto de suscripciones y cobros): las tablas de las dos
 * colecciones y la lista inicial de diciembre de 2026. Entra en la tanda de D91 del
 * molde de marca personal, así que su `down()` empieza por las negativas de toda la tanda y después por la suya, y se niega, antes
 * de tocar nada, si hay una lista que no es la inicial o algún cupón (D52). La lista inicial no cuenta: es lo único que cargó la
 * migración, y sin esa salvedad ninguna base con la tanda de cobros podría bajar (G2 del preflight). La negativa propia, sin la
 * de la tanda, se prueba aparte en `migracion-listas-y-cupones-sin-la-tanda.test.ts`.
 */

const LISTAS = migracionDelTramo(migracionesEntre("_listas_y_cupones", "_listas_y_cupones"), "_listas_y_cupones");
const MENSAJE_DE = (tabla: string) =>
  `No se pueden revertir las listas de precios y los cupones: la tabla «${tabla}» tiene datos. Revertir borraría cobros o registros.`;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo y cada valor de cada tipo enumerado, en su orden. */
async function esquema(): Promise<string> {
  const db = payload.db.drizzle;
  const { rows: columnas } = await db.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: valores } = await db.execute(sql`
    SELECT t.typname, e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    ORDER BY t.typname, e.enumsortorder`);
  const { rows: indices } = await db.execute(sql`
    SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename, indexname`);
  return JSON.stringify({ columnas, valores, indices });
}

async function existeLaTabla(tabla: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

/** Las filas de las listas sin lo que cambia cada vez que se escriben (el id y las fechas de alta y de cambio). */
async function listasGuardadas(): Promise<string> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT to_jsonb(l) - 'id' - 'created_at' - 'updated_at' AS lista FROM listas_de_precios l ORDER BY vigente_desde`);
  return JSON.stringify(rows.map((fila) => fila["lista"]));
}

async function cuantas(tabla: "listas_de_precios" | "cupones"): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`);
  return Number(rows[0]?.["total"]);
}

async function quitarCupon(id: number): Promise<void> {
  await payload.db.deleteOne({ collection: "cupones", where: { id: { equals: id } } });
}

describe("la migración de las listas de precios y los cupones", () => {
  it("va después de la de los permisos de cobros y antes de las de los parámetros de cobros, las suscripciones y los cobros, la cortesía de las clientas, los datos del pagador, el link de los cobros, la resolución de las transferencias, los avisos que no salieron, los intentos de cancelar, el diseño empezado, los pedidos de arrepentimiento y el registro del contenido borrado y la del molde de Axs y la de los bloques de Axs, que es la última registrada", () => {
    expect(migrations.at(-28)?.name).toBe(LISTAS.name);
    expect(migrations.at(-29)?.name.endsWith("_cobros_permisos_valores")).toBe(true);
  });

  it("crea las tablas de las listas y de los cupones, con las de planes y periodicidades de cada cupón, y carga una sola lista", async () => {
    for (const tabla of ["listas_de_precios", "cupones", "cupones_planes", "cupones_periodicidades"]) {
      expect(await existeLaTabla(tabla), tabla).toBe(true);
    }
    expect(await cuantas("listas_de_precios")).toBe(1);
    expect(await cuantas("cupones")).toBe(0);
  });

  it("revertir con solo la lista inicial quita las cuatro tablas, y volver a aplicar deja el esquema y la lista como estaban", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const lista = await listasGuardadas();
    expect(await cuantas("listas_de_precios")).toBe(1);

    await LISTAS.down(argumentos);
    let sinTablas: boolean[];
    try {
      sinTablas = await Promise.all(["listas_de_precios", "cupones", "cupones_planes", "cupones_periodicidades"].map(existeLaTabla));
    } finally {
      await LISTAS.up(argumentos);
    }

    expect(sinTablas).toEqual([false, false, false, false]);
    expect(await esquema()).toEqual(antes);
    expect(await listasGuardadas()).toEqual(lista);
  });

  it("revertir con una lista creada por una persona se niega sin cambiar nada", async () => {
    const lista = await crearListaDePrecios({ vigenteDesde: "2027-03-01T12:00:00.000Z" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const listas = await listasGuardadas();

    try {
      await expect(LISTAS.down(argumentos)).rejects.toThrow(MENSAJE_DE("listas_de_precios"));

      expect(await esquema()).toEqual(antes);
      expect(await listasGuardadas()).toEqual(listas);
      expect(await cuantas("listas_de_precios")).toBe(2);
    } finally {
      await limpiarSinTaparElFallo(() => quitarListaDePrecios(lista));
    }
  });

  it("revertir con un cupón se niega sin cambiar nada", async () => {
    const cupon = await crearCupon({ codigo: "VERANO2027" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(LISTAS.down(argumentos)).rejects.toThrow(MENSAJE_DE("cupones"));

      expect(await esquema()).toEqual(antes);
      expect(await cuantas("cupones")).toBe(1);
      expect(await cuantas("listas_de_precios")).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => quitarCupon(cupon.id));
    }
  });

  it("la comprobación sola deja pasar la lista inicial, y se niega con una lista de otro día o con un cupón", async () => {
    const { db } = await argumentosDeMigracion(payload);
    await expect(comprobarQueNoHayListasNiCuponesDePersonas(db)).resolves.toBeUndefined();

    const otraLista = await crearListaDePrecios({ vigenteDesde: "2027-03-01T00:00:00.000Z" });
    try {
      await expect(comprobarQueNoHayListasNiCuponesDePersonas(db)).rejects.toThrow(MENSAJE_DE("listas_de_precios"));
    } finally {
      await limpiarSinTaparElFallo(() => quitarListaDePrecios(otraLista));
    }

    // Una lista del mismo día que la inicial, escrita a otra hora, es la inicial: el día de una fecha es su fecha UTC.
    const delMismoDia = await crearListaDePrecios({ vigenteDesde: "2026-12-01T00:00:00.000Z" });
    try {
      await expect(comprobarQueNoHayListasNiCuponesDePersonas(db)).resolves.toBeUndefined();
    } finally {
      await limpiarSinTaparElFallo(() => quitarListaDePrecios(delMismoDia));
    }

    const cupon = await crearCupon();
    try {
      await expect(comprobarQueNoHayListasNiCuponesDePersonas(db)).rejects.toThrow(MENSAJE_DE("cupones"));
    } finally {
      await limpiarSinTaparElFallo(() => quitarCupon(cupon.id));
    }
  });

  it("empieza por las negativas de la tanda: con un producto cargado se niega por él, antes de soltar las tablas", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      // Sin listas ni cupones de personas, sin la comprobación de la tanda el `down()` soltaría las tablas.
      expect(await cuantas("cupones")).toBe(0);
      await expect(LISTAS.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
