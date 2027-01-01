import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { migrations } from "@/migrations";
import {
  COLUMNAS_CON_VALORES_NUEVOS,
  MENSAJE_DE_LAS_CREDENCIALES_GUARDADAS,
  comprobarQueNingunaFilaUsaLosValoresNuevos,
  comprobarQueNoHayCredencialesGuardadas,
} from "@/migrations/20261228_235500_credenciales_de_mercado_pago";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearPerfil, crearProducto, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de las credenciales de Mercado Pago de Axs (tarea 25 del proyecto de suscripciones y cobros, D92): la tabla del global
 * `credenciales-de-mercado-pago`, el permiso `cobros.configurarCredenciales` en el tipo de los permisos y el objeto
 * `credencialesDeMercadoPago` en el del registro de parámetros. Es la última registrada, la primera que baja: su `down()` corre las
 * negativas de toda la tanda (que trae las suyas primeras) y después las propias, y se niega sin tocar nada con credenciales guardadas, un
 * perfil con el permiso o una entrada del registro (D52, D55). Las negativas propias, sin la de la tanda, se prueban en
 * `migracion-credenciales-de-mercado-pago-sin-la-tanda.test.ts`.
 */

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const CREDENCIALES = migracionDelTramo(migracionesEntre("_credenciales_de_mercado_pago", "_credenciales_de_mercado_pago"), "_credenciales_de_mercado_pago");
const FRANJA = migracionDelTramo(migracionesEntre("_franja_del_debito_sin_autorizar", "_franja_del_debito_sin_autorizar"), "_franja_del_debito_sin_autorizar");
/** Los permisos de altas (D71) suman valores al mismo tipo, al final: `CREDENCIALES.down` lo rearma con la lista de antes, así que esa baja antes y sube después. */
const ALTAS = migracionDelTramo(migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"), "_permisos_de_altas_valores");
const PERMISOS_DE_ALTAS = ["altas.ver", "altas.administrar"];
const PERMISOS_DE_ANTES_AL_FINAL = ["cobros.administrar", "cobros.confirmarTransferencias", "precios.editar", "cupones.editar"];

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

async function valoresDe(tipo: string): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = ${tipo} ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

async function existeLaTabla(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass('public.credenciales_de_mercado_pago') IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

/** Una fila del global con un cifrado puesto (el valor da igual: la migración no lo lee), quitada después. */
async function conCredencialesGuardadas(prueba: () => Promise<void>): Promise<void> {
  await payload.db.drizzle.execute(sql`INSERT INTO "credenciales_de_mercado_pago" ("access_token_cifrado") VALUES ('v1.iv.etiqueta.datos')`);
  try {
    await prueba();
  } finally {
    await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`DELETE FROM "credenciales_de_mercado_pago"`));
  }
}

describe("la migración de las credenciales de Mercado Pago", () => {
  it("va después de la franja del débito sin autorizar y antes de los permisos de altas, la última registrada, que baja antes", () => {
    expect(migrations.at(-15)?.name).toBe(CREDENCIALES.name);
    expect(migrations.at(-16)?.name).toBe(FRANJA.name);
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

  it("crea la tabla del global y suma el permiso y el objeto del registro a sus tipos", async () => {
    expect(await existeLaTabla()).toBe(true);
    const permisos = (await valoresDe("enum_perfiles_permisos")).filter((valor) => !PERMISOS_DE_ALTAS.includes(valor));
    expect(permisos.slice(-5)).toEqual(["cobros.administrar", "cobros.confirmarTransferencias", "cobros.configurarCredenciales", "precios.editar", "cupones.editar"]);
    expect(await valoresDe("enum_cambios_de_parametros_objeto")).toEqual(["parametros", "listaDePrecios", "credencialesDeMercadoPago"]);
  });

  it("la comprobación de valores mira cada columna que usa cada tipo", async () => {
    for (const { tipo } of COLUMNAS_CON_VALORES_NUEVOS) {
      const { rows } = await payload.db.drizzle.execute(sql`
        SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND udt_name = ${tipo}`);
      const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();
      expect(enLaBase.length, tipo).toBeGreaterThan(0);
      expect(
        COLUMNAS_CON_VALORES_NUEVOS.filter((columna) => columna.tipo === tipo)
          .map(({ tabla, columna }) => `${tabla}.${columna}`)
          .sort(),
        tipo,
      ).toEqual(enLaBase);
    }
  });

  it("revertir sin datos suelta la tabla y quita los valores, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await ALTAS.down(argumentos);
    await CREDENCIALES.down(argumentos);
    let revertido: { tabla: boolean; permisos: string[]; objetos: string[] };
    try {
      revertido = { tabla: await existeLaTabla(), permisos: await valoresDe("enum_perfiles_permisos"), objetos: await valoresDe("enum_cambios_de_parametros_objeto") };
    } finally {
      await CREDENCIALES.up(argumentos);
      await ALTAS.up(argumentos);
    }

    expect(revertido.tabla).toBe(false);
    expect(revertido.permisos.slice(-4)).toEqual(PERMISOS_DE_ANTES_AL_FINAL);
    expect(revertido.permisos).not.toContain("cobros.configurarCredenciales");
    expect(revertido.objetos).toEqual(["parametros", "listaDePrecios"]);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con credenciales guardadas se niega con el mensaje de D92 sin cambiar nada", async () => {
    expect(MENSAJE_DE_LAS_CREDENCIALES_GUARDADAS).toBe("No se puede revertir: ya se guardaron credenciales de Mercado Pago desde el panel.");
    const argumentos = await argumentosDeMigracion(payload);
    await conCredencialesGuardadas(async () => {
      const antes = await esquema();
      await expect(CREDENCIALES.down(argumentos)).rejects.toThrow(MENSAJE_DE_LAS_CREDENCIALES_GUARDADAS);
      expect(await esquema()).toEqual(antes);
      // Su negativa está en la tanda: la anterior también se niega antes de soltar nada.
      await expect(FRANJA.down(argumentos)).rejects.toThrow(MENSAJE_DE_LAS_CREDENCIALES_GUARDADAS);
      expect(await esquema()).toEqual(antes);
    });
  });

  it("una fila del global sin ningún cifrado (las dos borradas desde el panel) no frena", async () => {
    const { db } = await argumentosDeMigracion(payload);
    await payload.db.drizzle.execute(sql`INSERT INTO "credenciales_de_mercado_pago" ("access_token_terminacion", "access_token_cambiado_por") VALUES (NULL, 'lucia@ejemplo.invalid')`);
    try {
      await expect(comprobarQueNoHayCredencialesGuardadas(db)).resolves.toBeUndefined();
    } finally {
      await payload.db.drizzle.execute(sql`DELETE FROM "credenciales_de_mercado_pago"`);
    }
  });

  it("revertir con un perfil que tiene el permiso nuevo se niega sin cambiar nada", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["cobros.configurarCredenciales"] });
    const argumentos = await argumentosDeMigracion(payload);
    try {
      const antes = await esquema();
      await expect(CREDENCIALES.down(argumentos)).rejects.toThrow("la tabla «perfiles_permisos» usa el valor «cobros.configurarCredenciales» en «value»");
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("revertir con una entrada de las credenciales en el registro de parámetros se niega sin cambiar nada", async () => {
    const entrada = await payload.db.create({
      collection: "cambios-de-parametros",
      data: { objeto: "credencialesDeMercadoPago", campo: "accessToken", antes: null, despues: "…4821", porSistema: false, en: new Date().toISOString() },
    });
    const argumentos = await argumentosDeMigracion(payload);
    try {
      const antes = await esquema();
      await expect(CREDENCIALES.down(argumentos)).rejects.toThrow(
        "No se pueden revertir las credenciales de Mercado Pago: la tabla «cambios_de_parametros» tiene datos. Revertir borraría cobros o registros.",
      );
      expect(await esquema()).toEqual(antes);
      // La comprobación sola no cuenta las entradas de otros objetos.
      await payload.db.deleteOne({ collection: "cambios-de-parametros", where: { id: { equals: entrada.id } } });
      const otra = await payload.db.create({
        collection: "cambios-de-parametros",
        data: { objeto: "parametros", campo: "horasDeClaveProvisoria", antes: 24, despues: 48, porSistema: true, en: new Date().toISOString() },
      });
      await expect(comprobarQueNingunaFilaUsaLosValoresNuevos(argumentos.db)).resolves.toBeUndefined();
      await payload.db.deleteOne({ collection: "cambios-de-parametros", where: { id: { equals: otra.id } } });
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteMany({ collection: "cambios-de-parametros", where: { id: { equals: entrada.id } } }));
    }
  });

  it("empieza por las negativas de la tanda: con un producto cargado se niega por él, antes de tocar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    try {
      await expect(CREDENCIALES.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos");
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
