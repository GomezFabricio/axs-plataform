import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { comprobarQueNoHayCambiosDeParametros } from "@/migrations/20261228_021500_parametros_de_cobros";
import { migrations } from "@/migrations";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearProducto, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los parámetros de cobros (tarea 5 del proyecto de suscripciones y cobros): las columnas del grupo `cobros` del
 * global `parametros` y la tabla `cambios_de_parametros`. Entra en la tanda de D91 del
 * molde de marca personal, así que su `down()` empieza por las negativas de toda la tanda y después por la suya, y se niega, antes
 * de tocar nada, si el registro tiene alguna entrada (D52): soltarlo borraría los cambios y los valores que Axs eligió. La negativa
 * propia, sin la de la tanda, se prueba aparte en `migracion-parametros-de-cobros-sin-la-tanda.test.ts`.
 */

const PARAMETROS = migracionDelTramo(migracionesEntre("_parametros_de_cobros", "_parametros_de_cobros"), "_parametros_de_cobros");
const PEDIDOS_DE_ARREPENTIMIENTO = migracionDelTramo(
  migracionesEntre("_pedidos_de_arrepentimiento", "_pedidos_de_arrepentimiento"),
  "_pedidos_de_arrepentimiento",
);
const FRANJA_DEL_DEBITO = migracionDelTramo(
  migracionesEntre("_franja_del_debito_sin_autorizar", "_franja_del_debito_sin_autorizar"),
  "_franja_del_debito_sin_autorizar",
);
/** Suma un valor al tipo del objeto del registro (tarea 25, D92): `PARAMETROS.down` suelta la tabla y el tipo, así que baja antes y sube después. */
const CREDENCIALES = migracionDelTramo(migracionesEntre("_credenciales_de_mercado_pago", "_credenciales_de_mercado_pago"), "_credenciales_de_mercado_pago");
/** Suma valores a dos tipos enumerados (permisos de altas, D71): `PARAMETROS.down` rearma el del registro de parámetros, así que baja antes y sube después. */
const ALTAS = migracionDelTramo(migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"), "_permisos_de_altas_valores");
const MENSAJE =
  "No se puede revertir el registro de cambios de parámetros: la tabla «cambios_de_parametros» tiene datos. Revertir borraría cobros o registros.";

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
  return JSON.stringify({ columnas, valores, indices });
}

async function existeLaTabla(tabla: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

async function columnasDeCobros(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'parametros' AND column_name LIKE 'cobros\_%'`);
  return Number(rows[0]?.["total"]);
}

async function entradas(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM cambios_de_parametros`);
  return Number(rows[0]?.["total"]);
}

async function agregarUnaEntrada(): Promise<number> {
  const creada = await payload.create({
    collection: "cambios-de-parametros",
    data: { objeto: "parametros", campo: "cobros.diasDeGracia", antes: 7, despues: 9, en: new Date().toISOString() },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  return creada.id;
}

async function quitarEntrada(id: number): Promise<void> {
  await payload.db.deleteOne({ collection: "cambios-de-parametros", where: { id: { equals: id } } });
}

describe("la migración de los parámetros de cobros", () => {
  it("va después de la de las listas de precios y los cupones y antes de las de las suscripciones y los cobros, la cortesía de las clientas, los datos del pagador, el link de los cobros, la resolución de las transferencias, los avisos que no salieron, los intentos de cancelar, el diseño empezado, los pedidos de arrepentimiento y el registro del contenido borrado y la del molde de Axs y la de los bloques de Axs, que es la última registrada", () => {
    expect(migrations.at(-27)?.name).toBe(PARAMETROS.name);
    expect(migrations.at(-28)?.name.endsWith("_listas_y_cupones")).toBe(true);
    expect(migrations.at(-26)?.name.endsWith("_suscripciones_y_cobros")).toBe(true);
    expect(migrations.at(-25)?.name.endsWith("_cortesia_de_las_clientas")).toBe(true);
    expect(migrations.at(-24)?.name.endsWith("_datos_del_pagador")).toBe(true);
    expect(migrations.at(-23)?.name.endsWith("_link_de_los_cobros")).toBe(true);
    expect(migrations.at(-22)?.name.endsWith("_resolucion_de_las_transferencias")).toBe(true);
    expect(migrations.at(-21)?.name.endsWith("_avisos_que_no_salieron")).toBe(true);
    expect(migrations.at(-20)?.name.endsWith("_intentos_de_cancelar")).toBe(true);
    expect(migrations.at(-19)?.name.endsWith("_diseno_empezado")).toBe(true);
    expect(migrations.at(-18)?.name.endsWith("_pedidos_de_arrepentimiento")).toBe(true);
    expect(migrations.at(-17)?.name.endsWith("_registro_contenido_borrado")).toBe(true);
    expect(migrations.at(-16)?.name.endsWith("_franja_del_debito_sin_autorizar")).toBe(true);
    expect(migrations.at(-15)?.name.endsWith("_credenciales_de_mercado_pago")).toBe(true);
    expect(migrations.at(-14)?.name.endsWith("_permisos_de_altas_valores")).toBe(true);
    expect(migrations.at(-13)?.name.endsWith("_parametros_de_altas")).toBe(true);
    expect(migrations.at(-12)?.name.endsWith("_coleccion_de_altas")).toBe(true);
    expect(migrations.at(-11)?.name.endsWith("_rediseno_productos")).toBe(true);
    expect(migrations.at(-10)?.name.endsWith("_rediseno_valores")).toBe(true);
    expect(migrations.at(-9)?.name.endsWith("_rediseno_portada")).toBe(true);
    expect(migrations.at(-8)?.name.endsWith("_rediseno_secciones")).toBe(true);
    expect(migrations.at(-7)?.name.endsWith("_rediseno_contador")).toBe(true);
    expect(migrations.at(-5)?.name.endsWith("_bloques_de_axs_1")).toBe(true);
    expect(migrations.at(-4)?.name.endsWith("_bloques_de_axs_2")).toBe(true);
    expect(migrations.at(-6)?.name.endsWith("_molde_axs_valores")).toBe(true);
  });

  it("crea las 41 columnas del grupo cobros en `parametros` y la tabla del registro, vacía", async () => {
    // 7 de días y horas, 2 que quedan vacías, la página neutra, 3 franjas y 28 textos de correo; las 5 de los pedidos de arrepentimiento
    // (3 de la página del enlace y 2 de su correo fuera de plazo) las suma `_pedidos_de_arrepentimiento`, y la franja del débito sin
    // autorizar, `_franja_del_debito_sin_autorizar`.
    expect(await columnasDeCobros()).toBe(7 + 2 + 1 + 3 + 28 + 5 + 1);
    expect(await existeLaTabla("cambios_de_parametros")).toBe(true);
    expect(await entradas()).toBe(0);
  });

  it("revertir sin entradas suelta las columnas y la tabla, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    // La de los pedidos de arrepentimiento y la de la franja del débito suman columnas a `parametros`, y la de las credenciales un valor al
    // tipo del registro: bajan antes y suben después. La de los permisos de altas es la última registrada: baja primera y sube última.
    await ALTAS.down(argumentos);
    await CREDENCIALES.down(argumentos);
    await FRANJA_DEL_DEBITO.down(argumentos);
    await PEDIDOS_DE_ARREPENTIMIENTO.down(argumentos);
    await PARAMETROS.down(argumentos);
    let sinNada: [boolean, number];
    try {
      sinNada = [await existeLaTabla("cambios_de_parametros"), await columnasDeCobros()];
    } finally {
      await PARAMETROS.up(argumentos);
      await PEDIDOS_DE_ARREPENTIMIENTO.up(argumentos);
      await FRANJA_DEL_DEBITO.up(argumentos);
      await CREDENCIALES.up(argumentos);
      await ALTAS.up(argumentos);
    }

    expect(sinNada).toEqual([false, 0]);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con entradas en el registro se niega sin cambiar nada", async () => {
    const id = await agregarUnaEntrada();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(PARAMETROS.down(argumentos)).rejects.toThrow(MENSAJE);

      expect(await esquema()).toEqual(antes);
      expect(await entradas()).toBe(1);
      expect(await columnasDeCobros()).toBe(47);
    } finally {
      await limpiarSinTaparElFallo(() => quitarEntrada(id));
    }
  });

  it("la comprobación sola deja pasar el registro vacío y se niega con una entrada", async () => {
    const { db } = await argumentosDeMigracion(payload);
    await expect(comprobarQueNoHayCambiosDeParametros(db)).resolves.toBeUndefined();

    const id = await agregarUnaEntrada();
    try {
      await expect(comprobarQueNoHayCambiosDeParametros(db)).rejects.toThrow(MENSAJE);
    } finally {
      await limpiarSinTaparElFallo(() => quitarEntrada(id));
    }
  });

  it("empieza por las negativas de la tanda: con un producto cargado se niega por él, antes de soltar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Cedrón de Formosa" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      // Sin entradas, sin la comprobación de la tanda el `down()` soltaría las columnas y la tabla.
      expect(await entradas()).toBe(0);
      await expect(PARAMETROS.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
