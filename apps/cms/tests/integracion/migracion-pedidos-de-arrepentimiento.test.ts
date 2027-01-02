import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNoHayPedidosDeArrepentimiento } from "@/migrations/20261228_201500_pedidos_de_arrepentimiento";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los pedidos de arrepentimiento sin sesión (tarea 21b del proyecto de suscripciones y cobros, D55, D88): la tabla
 * `pedidos_de_arrepentimiento` y, en `parametros`, los tres textos de la página del enlace y el asunto y el cuerpo del correo
 * `arrepentimientoFueraDePlazo`, con sus valores iniciales. Es la última registrada, la primera que baja: su `down()` corre las negativas de
 * toda la tanda (que trae la suya primera) y después la propia, y se niega, sin tocar nada, si hay un pedido o un texto nuevo que ya no es el
 * inicial (D52). La negativa propia, sin la de la tanda, se prueba en `migracion-pedidos-de-arrepentimiento-sin-la-tanda.test.ts`.
 */

const PEDIDOS = migracionDelTramo(migracionesEntre("_pedidos_de_arrepentimiento", "_pedidos_de_arrepentimiento"), "_pedidos_de_arrepentimiento");
const MENSAJE_DE_LA_TABLA =
  "No se puede revertir los pedidos de arrepentimiento: la tabla «pedidos_de_arrepentimiento» tiene datos. Revertir borraría cobros o registros.";
const MENSAJE_DE_LOS_TEXTOS = "No se puede revertir los pedidos de arrepentimiento: la tabla «parametros» tiene datos. Revertir borraría cobros o registros.";

const COLUMNAS_DE_PARAMETROS = [
  "cobros_correos_arrepentimiento_fuera_de_plazo_asunto",
  "cobros_correos_arrepentimiento_fuera_de_plazo_cuerpo",
  "cobros_pagina_del_arrepentimiento_boton",
  "cobros_pagina_del_arrepentimiento_explicacion",
  "cobros_pagina_del_arrepentimiento_hecho",
];

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function esquema(): Promise<string> {
  const { rows: columnas } = await payload.db.drizzle.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: indices } = await payload.db.drizzle.execute(sql`
    SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename, indexname`);
  return JSON.stringify({ columnas, indices });
}

async function existeLaTabla(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass('public.pedidos_de_arrepentimiento') IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

async function columnasEnParametros(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'parametros'
      AND (column_name LIKE 'cobros\_pagina\_del\_arrepentimiento\_%' OR column_name LIKE 'cobros\_correos\_arrepentimiento\_fuera\_de\_plazo\_%')
    ORDER BY column_name`);
  return rows.map((fila) => String(fila["column_name"]));
}

/** Un pedido guardado por el sistema. Devuelve cómo quitarlo (directo de la base: por la API no se borra). */
async function unPedido(): Promise<() => Promise<void>> {
  const pedido = await payload.create({
    collection: "pedidos-de-arrepentimiento",
    data: { correo: "lucia@ejemplo.invalid", sitio: "Lucía Benítez", codigo: "MIGRA234", pedidoEn: new Date().toISOString() },
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  return async () => {
    await payload.db.deleteOne({ collection: "pedidos-de-arrepentimiento", where: { id: { equals: pedido.id } } });
  };
}

/** Una fila del global con sus valores por defecto, quitada después: la base de cada archivo no trae ninguna hasta que alguien guarda. */
async function conUnaFilaDelGlobal(cambio: (id: number) => Promise<void>, prueba: () => Promise<void>): Promise<void> {
  const { rows } = await payload.db.drizzle.execute(sql`INSERT INTO "parametros" DEFAULT VALUES RETURNING "id"`);
  const id = Number(rows[0]?.["id"]);
  try {
    await cambio(id);
    await prueba();
  } finally {
    await limpiarSinTaparElFallo(async () => {
      await payload.db.drizzle.execute(sql`DELETE FROM "parametros" WHERE "id" = ${id}`);
    });
  }
}

describe("la migración de los pedidos de arrepentimiento", () => {
  it("va después del diseño empezado y antes del registro del contenido borrado y la del molde de Axs y la de los bloques de Axs, que es la última registrada", () => {
    expect(migrations.at(-18)?.name).toBe(PEDIDOS.name);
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
    expect(migrations.at(-19)?.name.endsWith("_diseno_empezado")).toBe(true);
  });

  it("crea la tabla vacía y las cinco columnas de texto de `parametros` con su valor inicial", async () => {
    expect(await existeLaTabla()).toBe(true);
    expect(await columnasEnParametros()).toEqual(COLUMNAS_DE_PARAMETROS);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM "pedidos_de_arrepentimiento"`);
    expect(Number(rows[0]?.["total"])).toBe(0);
  });

  it("revertir sin datos suelta la tabla y las columnas, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await PEDIDOS.down(argumentos);
    let sinNada: [boolean, string[]];
    try {
      sinNada = [await existeLaTabla(), await columnasEnParametros()];
    } finally {
      await PEDIDOS.up(argumentos);
    }

    expect(sinNada).toEqual([false, []]);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con un pedido guardado se niega sin cambiar nada (D52)", async () => {
    const quitar = await unPedido();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(PEDIDOS.down(argumentos)).rejects.toThrow(MENSAJE_DE_LA_TABLA);
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(quitar);
    }
  });

  it("revertir con un texto nuevo que Axs cambió se niega sin cambiar nada; con los iniciales, la comprobación deja pasar", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    await conUnaFilaDelGlobal(
      async () => undefined,
      () => expect(comprobarQueNoHayPedidosDeArrepentimiento(argumentos.db)).resolves.toBeUndefined(),
    );

    await conUnaFilaDelGlobal(
      async (id) => {
        await payload.db.drizzle.execute(sql`UPDATE "parametros" SET "cobros_pagina_del_arrepentimiento_boton" = 'Confirmar' WHERE "id" = ${id}`);
      },
      async () => {
        const antes = await esquema();
        await expect(PEDIDOS.down(argumentos)).rejects.toThrow(MENSAJE_DE_LOS_TEXTOS);
        expect(await esquema()).toEqual(antes);
      },
    );
  });
});
