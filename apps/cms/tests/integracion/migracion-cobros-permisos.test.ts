import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { COLUMNAS_CON_VALORES_NUEVOS, comprobarQueNingunaFilaUsaLosValoresNuevos } from "@/migrations/20261227_231500_cobros_permisos_valores";
import { migrations } from "@/migrations";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearPerfil, crearProducto, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los permisos de cobros (tarea 3 del proyecto de suscripciones y cobros): suma al tipo enumerado de los permisos
 * de un perfil los siete valores `cobros.*`, `precios.editar` y `cupones.editar`, y nada más. Ningún perfil cambia en la base (diseño,
 * sección 16): la Titular y el Dueño de Axs los reciben por ser dueños.
 *
 * Es la primera de las migraciones de cobros: entra en la tanda de D91 del molde de marca personal, así que su
 * `down()` empieza por las negativas de toda la tanda, y se niega, antes de tocar nada, si un perfil guarda uno de los valores nuevos.
 * Postgres no quita un valor de un tipo enumerado: `down()` rearma el tipo, y con una fila que use un valor nuevo fallaría a medias.
 */

const COBROS = migracionDelTramo(migracionesEntre("_cobros_permisos_valores", "_cobros_permisos_valores"), "_cobros_permisos_valores");
const CLAVES_NUEVAS = ["cobros.administrar", "cobros.confirmarTransferencias", "cobros.darDeBaja", "cobros.pagar", "cobros.ver", "cupones.editar", "precios.editar"];
/** Los valores del tipo, en el orden en que los agrega la migración: al final, detrás de los de parámetros. */
const VALORES_EN_ORDEN = ["cobros.ver", "cobros.pagar", "cobros.darDeBaja", "cobros.administrar", "cobros.confirmarTransferencias", "precios.editar", "cupones.editar"];
/**
 * Las credenciales de Mercado Pago (tarea 25, D92) suman `cobros.configurarCredenciales` al mismo tipo, entre `cobros.confirmarTransferencias` y
 * `precios.editar` (el orden del catálogo): `COBROS.down` rearma el tipo con la lista de antes de los dos, así que esa baja antes y sube después.
 */
const CREDENCIALES = migracionDelTramo(migracionesEntre("_credenciales_de_mercado_pago", "_credenciales_de_mercado_pago"), "_credenciales_de_mercado_pago");
const VALOR_DE_LAS_CREDENCIALES = "cobros.configurarCredenciales";
/**
 * Los permisos de altas (D71) suman `altas.ver` y `altas.administrar` al mismo tipo, al final: `COBROS.down` lo rearma con la lista de antes, así que esa
 * baja primera, antes que las credenciales, y sube última.
 */
const ALTAS = migracionDelTramo(migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"), "_permisos_de_altas_valores");
const VALORES_DE_ALTAS = ["altas.ver", "altas.administrar"];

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
  return JSON.stringify({ columnas, valores });
}

async function valoresDelTipo(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_perfiles_permisos' ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

async function filasConClavesNuevas(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM perfiles_permisos
    WHERE value::text LIKE 'cobros.%' OR value::text IN ('precios.editar', 'cupones.editar')`);
  return Number(rows[0]?.["total"]);
}

describe("la migración de los permisos de cobros", () => {
  it("va después de la nota de la pasarela y antes de las listas de precios y los cupones, los parámetros de cobros, las suscripciones y los cobros, la cortesía de las clientas, los datos del pagador, el link de los cobros, la resolución de las transferencias, los avisos que no salieron, los intentos de cancelar, el diseño empezado, los pedidos de arrepentimiento y el registro del contenido borrado y la del molde de Axs y la de los bloques de Axs, que es la última registrada", () => {
    expect(migrations.at(-29)?.name).toBe(COBROS.name);
    expect(migrations.at(-30)?.name.endsWith("_decants_pasarela_nota")).toBe(true);
    expect(migrations.at(-28)?.name.endsWith("_listas_y_cupones")).toBe(true);
    expect(migrations.at(-27)?.name.endsWith("_parametros_de_cobros")).toBe(true);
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

  it("el tipo de los permisos tiene los siete valores nuevos, detrás de los que ya tenía", async () => {
    const valores = (await valoresDelTipo()).filter((valor) => valor !== VALOR_DE_LAS_CREDENCIALES && !VALORES_DE_ALTAS.includes(valor));

    expect(valores.slice(-VALORES_EN_ORDEN.length)).toEqual(VALORES_EN_ORDEN);
    expect(valores.slice(0, -VALORES_EN_ORDEN.length).some((valor) => CLAVES_NUEVAS.includes(valor))).toBe(false);
  });

  it("la comprobación mira cada columna que usa el tipo de los permisos, con los siete valores", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name = 'enum_perfiles_permisos'`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase.length).toBeGreaterThan(0);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
    expect(COLUMNAS_CON_VALORES_NUEVOS.every(({ valores }) => [...valores].sort().join() === CLAVES_NUEVAS.join())).toBe(true);
  });

  it("revertir sin ningún perfil que use un valor nuevo quita los siete, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    expect(await filasConClavesNuevas()).toBe(0);

    await ALTAS.down(argumentos);
    await CREDENCIALES.down(argumentos);
    await COBROS.down(argumentos);
    let revertido: string[];
    try {
      revertido = await valoresDelTipo();
    } finally {
      await COBROS.up(argumentos);
      await CREDENCIALES.up(argumentos);
      await ALTAS.up(argumentos);
    }

    expect(revertido.filter((valor) => CLAVES_NUEVAS.includes(valor))).toEqual([]);
    expect(revertido).toContain("parametros.editar");
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con un perfil que usa cobros.ver se niega sin cambiar nada", async () => {
    const perfil = await crearPerfil({ tipo: "clienta", nombre: "Mira los cobros", permisos: ["clientas.ver", "cobros.ver"] });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      expect(await filasConClavesNuevas()).toBe(1);
      await expect(COBROS.down(argumentos)).rejects.toThrow(
        "No se pueden revertir los permisos de cobros: la tabla «perfiles_permisos» usa el valor «cobros.ver» en «value», que agregó esta migración. Cambiá esas filas a mano antes de revertir: la migración no borra nada.",
      );

      expect(await esquema()).toEqual(antes);
      expect(await filasConClavesNuevas()).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("revertir con un perfil que usa uno de plataforma, como precios.editar, también se niega y no borra la fila", async () => {
    const perfil = await crearPerfil({ tipo: "axs", nombre: "Edita los precios", permisos: ["parametros.ver", "precios.editar"] });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(COBROS.down(argumentos)).rejects.toThrow("usa el valor «precios.editar» en «value»");

      expect(await esquema()).toEqual(antes);
      expect(await filasConClavesNuevas()).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("la comprobación de valores en uso se niega sola, sin la de la tanda, con cualquiera de los siete y sin ninguna fila no hace nada", async () => {
    const { db } = await argumentosDeMigracion(payload);
    await expect(comprobarQueNingunaFilaUsaLosValoresNuevos(db)).resolves.toBeUndefined();
    const perfil = await crearPerfil({ tipo: "axs", nombre: "Confirma las transferencias", permisos: ["cobros.confirmarTransferencias"] });

    try {
      // Pide también lo requerido: la comprobación mira cada valor, no solo el primero.
      await expect(comprobarQueNingunaFilaUsaLosValoresNuevos(db)).rejects.toThrow(/usa el valor «cobros\.(ver|administrar|confirmarTransferencias)» en «value»/);
      expect(await filasConClavesNuevas()).toBe(3);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("empieza por las negativas de la tanda: con un producto cargado se niega por él, antes de tocar el tipo de los permisos", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      // Ningún perfil usa un valor nuevo: sin la comprobación de la tanda, el `down()` bajaría los siete valores.
      expect(await filasConClavesNuevas()).toBe(0);
      await expect(COBROS.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
