import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COLUMNAS_DEL_GRUPO_ALTAS, comprobarQueLosParametrosDelAltaSonLosIniciales } from "@/migrations/20261229_042435_parametros_de_altas";
import { migrations } from "@/migrations";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearProducto, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, bajarLasDeComercios, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre, subirLasDeComercios } from "../soporte/migraciones";

/**
 * La migración de los parámetros del alta (tarea 4 del proyecto del alta con vista previa, sección 17 del diseño, D71): las columnas
 * del grupo `altas` del global `parametros` y la tabla de los rubros abiertos. Entra en la tanda, así que su `down()` empieza por las
 * negativas de toda la tanda y después por la suya, y se niega, antes de tocar nada, si algún parámetro del alta no tiene su valor
 * inicial (D55): soltar la columna perdería lo que Axs eligió, y no vuelve al subir de nuevo. La negativa propia, sin la de la tanda,
 * se prueba aparte en `migracion-parametros-de-altas-sin-la-tanda.test.ts`.
 */

const PARAMETROS_DE_ALTAS = migracionDelTramo(migracionesEntre("_parametros_de_altas", "_parametros_de_altas"), "_parametros_de_altas");
const MENSAJE = "Los parámetros del alta cambiaron: esta migración no se revierte.";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/**
 * Cambiar un parámetro deja su entrada en el registro, y con una entrada la tanda no baja (D52 del proyecto de cobros): lo que acá se
 * prueba es la negativa de esta migración, así que cada test empieza con el registro vacío. La negativa del registro tiene sus tests.
 */
beforeEach(async () => {
  await payload.db.drizzle.execute(sql`DELETE FROM cambios_de_parametros`);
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

async function columnasDeAltas(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'parametros' AND column_name LIKE 'altas\_%' ORDER BY column_name`);
  return rows.map((fila) => String(fila["column_name"]));
}

async function rubrosGuardados(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT value::text AS value FROM parametros_altas_rubros_abiertos ORDER BY parent_id, "order"`);
  return rows.map((fila) => String(fila["value"]));
}

/**
 * Guarda el global como el sistema, con lo que Payload llena el resto con los valores iniciales: así hay una fila que la migración tiene
 * que respetar. Los rubros abiertos, si el test no dice otros, son los iniciales de esta migración: el de comercios llegó después y en
 * una base que ya existe nace cerrado (molde de comercios), y con él guardado la tanda no baja.
 */
async function guardarComoSistema(altas: Record<string, unknown>): Promise<void> {
  const data = { altas: { rubrosAbiertos: ["marcaPersonal", "perfumes"], ...altas } };
  await payload.updateGlobal({ slug: "parametros", data: data as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

/** Cada parámetro del alta con su valor por defecto, que es el inicial: lo que un test cambió vuelve a ser lo que era. */
async function volverALosIniciales(): Promise<void> {
  const asignaciones = COLUMNAS_DEL_GRUPO_ALTAS.map((columna) => sql`${sql.identifier(columna)} = DEFAULT`);
  await payload.db.drizzle.execute(sql`UPDATE parametros SET ${sql.join(asignaciones, sql`, `)}`);
  await guardarComoSistema({ rubrosAbiertos: ["marcaPersonal", "perfumes"] });
}

describe("la migración de los parámetros del alta", () => {
  it("va después de la de los permisos de altas y antes de la colección de altas y de las cinco del rediseño de los sitios, que bajan antes", () => {
    expect(migrations.at(-12)?.name).toBe(PARAMETROS_DE_ALTAS.name);
    expect(migrations.at(-13)?.name.endsWith("_permisos_de_altas_valores")).toBe(true);
    expect(migrations.at(-11)?.name.endsWith("_coleccion_de_altas")).toBe(true);
    expect(migrations.at(-10)?.name.endsWith("_rediseno_productos")).toBe(true);
    expect(migrations.at(-9)?.name.endsWith("_rediseno_valores")).toBe(true);
    expect(migrations.at(-8)?.name.endsWith("_rediseno_portada")).toBe(true);
    expect(migrations.at(-7)?.name.endsWith("_rediseno_secciones")).toBe(true);
    expect(migrations.at(-6)?.name.endsWith("_rediseno_contador")).toBe(true);
    expect(migrations.at(-4)?.name.endsWith("_bloques_de_axs_1")).toBe(true);
    expect(migrations.at(-3)?.name.endsWith("_bloques_de_axs_2")).toBe(true);
    expect(migrations.at(-5)?.name.endsWith("_molde_axs_valores")).toBe(true);
    expect(PARAMETROS_DE_ALTAS.name > migrations.at(-13)!.name).toBe(true);
  });

  it("crea las 24 columnas del grupo altas en `parametros` y la tabla de los rubros abiertos", async () => {
    // La casilla del alta sola, 8 números, las condiciones y 14 textos de correo.
    expect(await columnasDeAltas()).toHaveLength(1 + 8 + 1 + 14);
    expect(await columnasDeAltas()).toEqual([...COLUMNAS_DEL_GRUPO_ALTAS].sort());
    expect(await existeLaTabla("parametros_altas_rubros_abiertos")).toBe(true);
  });

  it("revertir con los valores iniciales suelta las columnas y la tabla, y volver a aplicar deja el esquema como estaba", async () => {
    await guardarComoSistema({});
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    // Las de comercios bajan antes y suben después: suman un valor al tipo de los rubros abiertos, que esta suelta y vuelve a crear.
    // Guardar el global dejó su entrada en el registro, y con ella la tanda no baja (D52 del proyecto de cobros).
    await payload.db.drizzle.execute(sql`DELETE FROM cambios_de_parametros`);
    await bajarLasDeComercios(argumentos);
    await PARAMETROS_DE_ALTAS.down(argumentos);
    let sinNada: [boolean, string[]];
    try {
      sinNada = [await existeLaTabla("parametros_altas_rubros_abiertos"), await columnasDeAltas()];
    } finally {
      await PARAMETROS_DE_ALTAS.up(argumentos);
      await subirLasDeComercios(argumentos);
    }

    expect(sinNada).toEqual([false, []]);
    expect(await esquema()).toEqual(antes);
  });

  it("al volver a aplicar, la fila que ya existía recibe todos los rubros, una sola vez cada uno, y los valores iniciales", async () => {
    await guardarComoSistema({});
    const argumentos = await argumentosDeMigracion(payload);

    // Guardar el global dejó su entrada en el registro, y con ella la tanda no baja (D52 del proyecto de cobros).
    await payload.db.drizzle.execute(sql`DELETE FROM cambios_de_parametros`);
    await bajarLasDeComercios(argumentos);
    await PARAMETROS_DE_ALTAS.down(argumentos);
    await PARAMETROS_DE_ALTAS.up(argumentos);
    await subirLasDeComercios(argumentos);

    expect(await rubrosGuardados()).toEqual(["marcaPersonal", "perfumes"]);
    const { altas } = await payload.findGlobal({ slug: "parametros", overrideAccess: true });
    expect(altas.rubrosAbiertos).toEqual(["marcaPersonal", "perfumes"]);
    expect([altas.altaSolaAbierta, altas.diasDeLaVistaPrevia, altas.vistasPreviasAbiertasMaximas]).toEqual([true, 7, 300]);
  });

  it("revertir con un parámetro del alta cambiado se niega sin cambiar nada: un número, una casilla, un texto y los rubros", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const casos: Array<{ cambio: Record<string, unknown>; mensaje: string }> = [
      { cambio: { diasDeLaVistaPrevia: 9 }, mensaje: `${MENSAJE} El valor de «altas_dias_de_la_vista_previa» no es el inicial` },
      { cambio: { altaSolaAbierta: false }, mensaje: `${MENSAJE} El valor de «altas_alta_sola_abierta» no es el inicial` },
      { cambio: { condiciones: "a".repeat(250) }, mensaje: `${MENSAJE} El valor de «altas_condiciones» no es el inicial` },
      {
        cambio: { correos: { enlaceDeAlta: { asunto: "Tu enlace" } } },
        mensaje: `${MENSAJE} El valor de «altas_correos_enlace_de_alta_asunto» no es el inicial`,
      },
      { cambio: { rubrosAbiertos: ["perfumes"] }, mensaje: `${MENSAJE} Los rubros abiertos no son todos los iniciales` },
    ];

    for (const caso of casos) {
      await guardarComoSistema(caso.cambio);
      const antes = await esquema();
      const rubrosAntes = await rubrosGuardados();
      try {
        await expect(PARAMETROS_DE_ALTAS.down(argumentos), JSON.stringify(caso.cambio)).rejects.toThrow(caso.mensaje);

        expect(await esquema(), JSON.stringify(caso.cambio)).toEqual(antes);
        expect(await rubrosGuardados(), JSON.stringify(caso.cambio)).toEqual(rubrosAntes);
      } finally {
        await limpiarSinTaparElFallo(volverALosIniciales);
      }
    }
    // Con todo de vuelta en su valor inicial (y el registro vacío: cada cambio dejó su entrada), la migración baja sin frenarse y se vuelve a subir.
    await payload.db.drizzle.execute(sql`DELETE FROM cambios_de_parametros`);
    await bajarLasDeComercios(argumentos);
    await PARAMETROS_DE_ALTAS.down(argumentos);
    await PARAMETROS_DE_ALTAS.up(argumentos);
    await subirLasDeComercios(argumentos);
  });

  it("la comprobación sola deja pasar los valores iniciales y se niega con uno cambiado o con un rubro de menos", async () => {
    await guardarComoSistema({});
    const { db } = await argumentosDeMigracion(payload);
    await expect(comprobarQueLosParametrosDelAltaSonLosIniciales(db)).resolves.toBeUndefined();

    await guardarComoSistema({ horasDeLaClaveDeLosAccesos: 48 });
    try {
      await expect(comprobarQueLosParametrosDelAltaSonLosIniciales(db)).rejects.toThrow(`${MENSAJE} El valor de «altas_horas_de_la_clave_de_los_accesos» no es el inicial`);
    } finally {
      await limpiarSinTaparElFallo(() => guardarComoSistema({ horasDeLaClaveDeLosAccesos: 72 }));
    }
    await guardarComoSistema({ rubrosAbiertos: ["marcaPersonal"] });
    try {
      await expect(comprobarQueLosParametrosDelAltaSonLosIniciales(db)).rejects.toThrow(`${MENSAJE} Los rubros abiertos no son todos los iniciales`);
    } finally {
      await limpiarSinTaparElFallo(() => guardarComoSistema({ rubrosAbiertos: ["marcaPersonal", "perfumes"] }));
    }
    await expect(comprobarQueLosParametrosDelAltaSonLosIniciales(db)).resolves.toBeUndefined();
  });

  it("los rubros en otro orden son los mismos rubros: la comprobación no los cuenta como un cambio", async () => {
    await guardarComoSistema({ rubrosAbiertos: ["perfumes", "marcaPersonal"] });
    const { db } = await argumentosDeMigracion(payload);
    try {
      await expect(comprobarQueLosParametrosDelAltaSonLosIniciales(db)).resolves.toBeUndefined();
    } finally {
      await limpiarSinTaparElFallo(() => guardarComoSistema({ rubrosAbiertos: ["marcaPersonal", "perfumes"] }));
    }
  });

  it("empieza por las negativas de la tanda: con un producto cargado se niega por él, antes de soltar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Cedrón de Formosa" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      // Con los valores iniciales, sin la comprobación de la tanda el `down()` soltaría las columnas y la tabla.
      await expect(comprobarQueLosParametrosDelAltaSonLosIniciales(argumentos.db)).resolves.toBeUndefined();
      await expect(PARAMETROS_DE_ALTAS.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
