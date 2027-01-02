import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { comprobarQueNoHayAltasNiClientesEnAlta, MENSAJE_DE_LAS_ALTAS_GUARDADAS, MENSAJE_DE_LOS_CLIENTES_EN_ALTA } from "@/migrations/20261229_045858_coleccion_de_altas";
import { comprobarQueLaTandaPuedeBajar } from "@/lib/tandaDeMigraciones";
import { migrations } from "@/migrations";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearFilaDeAlta, crearProducto, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, bajarLasDeComercios, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre, subirLasDeComercios } from "../soporte/migraciones";

/**
 * La migración de la colección de altas (tarea 5 del proyecto del alta con vista previa, sección 6 del diseño, D71): la tabla `altas`
 * con sus dos hijas (los colores y el historial), los índices únicos de la referencia, la huella de la clave y la huella del desafío,
 * el índice del límite diario (la huella de la dirección y `createdAt`) y la columna `clientas.en_alta`. Entra en la tanda: su
 * `down()` empieza por las negativas de toda la tanda y después por la suya, y se niega, antes de tocar nada, si hay alguna fila en
 * `altas` o algún cliente en alta (D55): soltar la tabla perdería las altas y el embudo, y no vuelven al subir de nuevo. La negativa
 * propia, sin la de la tanda, se prueba aparte en `migracion-coleccion-de-altas-sin-la-tanda.test.ts`.
 */

const COLECCION_DE_ALTAS = migracionDelTramo(migracionesEntre("_coleccion_de_altas", "_coleccion_de_altas"), "_coleccion_de_altas");
const PARAMETROS_DE_ALTAS = migracionDelTramo(migracionesEntre("_parametros_de_altas", "_parametros_de_altas"), "_parametros_de_altas");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo y cada valor de cada tipo enumerado, en su orden, y los índices. */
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
  const { rows: restricciones } = await db.execute(sql`
    SELECT conrelid::regclass::text AS tabla, conname, pg_get_constraintdef(oid) AS definicion FROM pg_constraint
    WHERE connamespace = 'public'::regnamespace ORDER BY conrelid::regclass::text, conname`);
  return JSON.stringify({ columnas, valores, indices, restricciones });
}

async function existeLaTabla(tabla: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

async function existeLaColumna(tabla: string, columna: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${tabla} AND column_name = ${columna}`);
  return Number(rows[0]?.["total"]) > 0;
}

/** Las definiciones de los índices de `altas`, sin el esquema ni el orden. */
async function indicesDeAltas(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'altas'`);
  return rows.map((fila) => String(fila["indexdef"]));
}

const TABLAS_DE_ALTAS = ["altas", "altas_colores", "altas_historial"] as const;

describe("la migración de la colección de altas", () => {
  it("va después de la de los parámetros del alta y antes de las cinco del rediseño de los sitios, que bajan antes", () => {
    expect(migrations.at(-11)?.name).toBe(COLECCION_DE_ALTAS.name);
    expect(migrations.at(-10)?.name.endsWith("_rediseno_productos")).toBe(true);
    expect(migrations.at(-12)?.name.endsWith("_parametros_de_altas")).toBe(true);
    expect(COLECCION_DE_ALTAS.name > migrations.at(-12)!.name).toBe(true);
    // `migracionesEntre` busca por final del nombre: ninguna se llama `_altas` a secas (D71).
    expect(COLECCION_DE_ALTAS.name.endsWith("_coleccion_de_altas")).toBe(true);
    expect(COLECCION_DE_ALTAS.name.endsWith("_parametros_altas")).toBe(false);
  });

  it("crea la tabla de altas con sus dos hijas y la columna de los clientes en alta, en falso por defecto", async () => {
    for (const tabla of TABLAS_DE_ALTAS) expect(await existeLaTabla(tabla), tabla).toBe(true);
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT column_default, is_nullable FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'clientas' AND column_name = 'en_alta'`);
    expect(rows).toHaveLength(1);
    expect(String(rows[0]?.["column_default"])).toBe("false");
  });

  it("tiene los índices únicos de la referencia, la huella de la clave y la huella del desafío, y el del límite diario", async () => {
    const indices = await indicesDeAltas();
    for (const columna of ["referencia", "huella_de_la_clave", "huella_del_desafio"]) {
      expect(indices.some((definicion) => definicion.includes("CREATE UNIQUE INDEX") && definicion.includes(`(${columna})`)), columna).toBe(true);
    }
    const diario = indices.filter((definicion) => definicion.includes("huella_de_la_direccion") && definicion.includes("created_at"));
    expect(diario).toHaveLength(1);
    expect(diario[0]).not.toContain("UNIQUE");
    // La huella de la dirección por sí sola no es única: es la del límite diario.
    expect(indices.some((definicion) => definicion.includes("UNIQUE") && definicion.includes("huella_de_la_direccion"))).toBe(false);
  });

  it("revertir sin altas ni clientes en alta suelta las tablas y la columna, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    // Las de comercios bajan antes y suben después: suman un valor al tipo del rubro de un alta, que esta suelta y vuelve a crear.
    await bajarLasDeComercios(argumentos);
    await COLECCION_DE_ALTAS.down(argumentos);
    let sinNada: [boolean[], boolean];
    try {
      sinNada = [await Promise.all(TABLAS_DE_ALTAS.map(existeLaTabla)), await existeLaColumna("clientas", "en_alta")];
    } finally {
      await COLECCION_DE_ALTAS.up(argumentos);
      await subirLasDeComercios(argumentos);
    }

    expect(sinNada).toEqual([[false, false, false], false]);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con una fila en altas se niega sin cambiar nada", async () => {
    const alta = await crearFilaDeAlta({ colores: ["rosa"], historial: [{ en: "2027-01-10T15:00:00.000Z", de: "vistaPrevia", a: "pagando", porque: "pidió el pago", quien: "sistema" }] });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(COLECCION_DE_ALTAS.down(argumentos)).rejects.toThrow(MENSAJE_DE_LAS_ALTAS_GUARDADAS);
      expect(MENSAJE_DE_LAS_ALTAS_GUARDADAS).toBe("Hay altas guardadas: esta migración no se revierte.");

      expect(await esquema()).toEqual(antes);
      const guardada = await payload.findByID({ collection: "altas", id: alta.id, overrideAccess: true, depth: 0 });
      expect(guardada.colores).toEqual(["rosa"]);
      expect(guardada.historial).toHaveLength(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`DELETE FROM altas`));
    }
  });

  it("revertir con un cliente en alta se niega sin cambiar nada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await payload.update({ collection: "clientas", id: clienta.id, data: { enAlta: true }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(COLECCION_DE_ALTAS.down(argumentos)).rejects.toThrow(MENSAJE_DE_LOS_CLIENTES_EN_ALTA);
      expect(MENSAJE_DE_LOS_CLIENTES_EN_ALTA).toBe("Hay clientes en alta: esta migración no se revierte.");

      expect(await esquema()).toEqual(antes);
      expect((await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true, depth: 0 })).enAlta).toBe(true);
    } finally {
      await limpiarSinTaparElFallo(() => payload.update({ collection: "clientas", id: clienta.id, data: { enAlta: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("un cliente con la marca en falso no frena la reversión: lo que frena es estar en alta", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await payload.update({ collection: "clientas", id: clienta.id, data: { enAlta: true }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await payload.update({ collection: "clientas", id: clienta.id, data: { enAlta: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    const argumentos = await argumentosDeMigracion(payload);

    await bajarLasDeComercios(argumentos);
    await COLECCION_DE_ALTAS.down(argumentos);
    await COLECCION_DE_ALTAS.up(argumentos);
    await subirLasDeComercios(argumentos);
    expect(await existeLaTabla("altas")).toBe(true);
  });

  it("la comprobación sola deja pasar sin altas ni clientes en alta y se niega con una fila o con un cliente en alta", async () => {
    const { db } = await argumentosDeMigracion(payload);
    await expect(comprobarQueNoHayAltasNiClientesEnAlta(db)).resolves.toBeUndefined();

    await crearFilaDeAlta();
    try {
      await expect(comprobarQueNoHayAltasNiClientesEnAlta(db)).rejects.toThrow(MENSAJE_DE_LAS_ALTAS_GUARDADAS);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`DELETE FROM altas`));
    }
    await expect(comprobarQueNoHayAltasNiClientesEnAlta(db)).resolves.toBeUndefined();
  });

  it("la negativa está en la tanda: con una alta guardada, la comprobación de toda la tanda y el down de la migración anterior se niegan por ella", async () => {
    await crearFilaDeAlta();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(comprobarQueLaTandaPuedeBajar(argumentos.db)).rejects.toThrow(MENSAJE_DE_LAS_ALTAS_GUARDADAS);
      // La que baja después de esta no suelta nada mientras haya una alta: el lote no queda a medio revertir (D66 del proyecto de cobros).
      await expect(PARAMETROS_DE_ALTAS.down(argumentos)).rejects.toThrow(MENSAJE_DE_LAS_ALTAS_GUARDADAS);
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`DELETE FROM altas`));
    }
  });

  it("su negativa va primera en la tanda: con una alta y un producto cargados, el mensaje es el de las altas", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Cedrón de Formosa" });
    await crearFilaDeAlta();
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(comprobarQueLaTandaPuedeBajar(argumentos.db)).rejects.toThrow(MENSAJE_DE_LAS_ALTAS_GUARDADAS);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`DELETE FROM altas`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("empieza por las negativas de la tanda: con un producto cargado se niega por él, antes de soltar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Cedrón de Formosa" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      // Sin altas ni clientes en alta, sin la comprobación de la tanda el `down()` soltaría las tablas y la columna.
      await expect(comprobarQueNoHayAltasNiClientesEnAlta(argumentos.db)).resolves.toBeUndefined();
      await expect(COLECCION_DE_ALTAS.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
