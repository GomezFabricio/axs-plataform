import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { COLUMNAS_CON_VALORES_NUEVOS, comprobarQueNingunaEntradaEsDeContenidoBorrado } from "@/migrations/20261228_221500_registro_contenido_borrado";
import { crearClienta, crearProducto, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración del registro del contenido borrado (tarea 22b del proyecto de suscripciones y cobros, G8 del preflight): suma al tipo
 * enumerado de la acción del registro de cambios de acceso el valor `contenidoBorrado`, y nada más (el cliente va en `despues`). Es la
 * última registrada: su `down()` corre las negativas de toda la tanda (que trae la suya primera) y después la propia, y se niega, sin
 * tocar nada, si alguna entrada del registro usa el valor (D52; el registro no se edita ni se borra). La negativa propia, sin la de la
 * tanda, se prueba en `migracion-registro-contenido-borrado-sin-la-tanda.test.ts`.
 */

const REGISTRO = migracionDelTramo(migracionesEntre("_registro_contenido_borrado", "_registro_contenido_borrado"), "_registro_contenido_borrado");
/** Suma `correoDePersona` al mismo tipo (D73): `REGISTRO.down` lo rearma con la lista de antes, así que la de los permisos de altas baja antes y sube después. */
const ALTAS = migracionDelTramo(migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"), "_permisos_de_altas_valores");
const MENSAJE = "No se puede revertir el registro del contenido borrado: la tabla «cambios_de_acceso» tiene datos. Revertir borraría cobros o registros.";
const VALORES_DE_ANTES = ["perfilCreado", "perfilEditado", "perfilBorrado", "perfilesDePersona", "alcanceDePersona", "claveProvisoria"];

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
    WHERE pg_type.typname = 'enum_cambios_de_acceso_accion' ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

/** Una entrada `contenidoBorrado`, escrita directo como la escribe el borrado. Devuelve cómo quitarla (por la API no se puede). */
async function unaEntrada(): Promise<() => Promise<void>> {
  const entrada = await payload.db.create({ collection: "cambios-de-acceso", data: { accion: "contenidoBorrado", porSistema: false, despues: { clienta: 1 } } });
  return async () => {
    await payload.db.deleteOne({ collection: "cambios-de-acceso", where: { id: { equals: entrada.id } } });
  };
}

describe("la migración del registro del contenido borrado", () => {
  it("va después de los pedidos de arrepentimiento y antes de la franja del débito sin autorizar, que baja antes", () => {
    expect(migrations.at(-17)?.name).toBe(REGISTRO.name);
    expect(migrations.at(-18)?.name.endsWith("_pedidos_de_arrepentimiento")).toBe(true);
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

  it("el tipo de la acción suma contenidoBorrado detrás de los que ya tenía", async () => {
    // La de los permisos de altas suma `correoDePersona` detrás de él.
    expect((await valoresDelTipo()).filter((valor) => valor !== "correoDePersona")).toEqual([...VALORES_DE_ANTES, "contenidoBorrado"]);
  });

  it("la comprobación mira cada columna que usa el tipo de la acción", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name = 'enum_cambios_de_acceso_accion'`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase.length).toBeGreaterThan(0);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
  });

  it("revertir sin entradas quita el valor, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await ALTAS.down(argumentos);
    await REGISTRO.down(argumentos);
    let revertido: string[];
    try {
      revertido = await valoresDelTipo();
    } finally {
      await REGISTRO.up(argumentos);
      await ALTAS.up(argumentos);
    }

    expect(revertido).toEqual(VALORES_DE_ANTES);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con una entrada contenidoBorrado se niega sin cambiar nada", async () => {
    const quitar = await unaEntrada();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(REGISTRO.down(argumentos)).rejects.toThrow(MENSAJE);
      expect(await esquema()).toEqual(antes);
      const { totalDocs } = await payload.count({ collection: "cambios-de-acceso", where: { accion: { equals: "contenidoBorrado" } }, overrideAccess: true });
      expect(totalDocs).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(quitar);
    }
  });

  it("la comprobación sola no cuenta las entradas de otras acciones", async () => {
    const { db } = await argumentosDeMigracion(payload);
    const otra = await payload.db.create({ collection: "cambios-de-acceso", data: { accion: "claveProvisoria", porSistema: true, despues: null } });
    try {
      await expect(comprobarQueNingunaEntradaEsDeContenidoBorrado(db)).resolves.toBeUndefined();
    } finally {
      await payload.db.deleteOne({ collection: "cambios-de-acceso", where: { id: { equals: otra.id } } });
    }
  });

  it("empieza por las negativas de la tanda: con un producto cargado se niega por él, antes de tocar el tipo", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(REGISTRO.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos");
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
