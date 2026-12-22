import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { crearClienta, crearProducto, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración que suelta el `NOT NULL` del género y la familia de `productos` (tarea 4 del sitio de decants, H3 del preflight): va
 * junto con el `required` de la colección, que ahora lo reemplaza una regla de cada guardado según el molde del sitio. Ninguna fila
 * de antes cambia. `down()` vuelve a poner `NOT NULL`, y se niega antes de tocar nada si algún producto tiene el género o la
 * familia sin elegir, y dice cuántos productos (el patrón de D53 y D55 del molde de perfumerías). Como todas las de la tanda, corre
 * toda la tanda al bajar: con un producto cargado, que sea el único motivo, se niega la de productos.
 *
 * Los tests corren en orden sobre la base de este archivo: primero sin productos, después con ellos.
 */

const GENERO_Y_FAMILIA = migracionDelTramo(migracionesEntre("_decants_genero_y_familia", "_decants_genero_y_familia"), "_decants_genero_y_familia");
const NOMBRE = GENERO_Y_FAMILIA.name;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo, su valor por defecto y si admite nulo. */
async function esquema(): Promise<string> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  return JSON.stringify(rows);
}

/** Si la columna admite nulo, tal como la ve Postgres (`YES` o `NO`). */
async function admiteNulo(columna: "genero" | "familia"): Promise<string | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'productos' AND column_name = ${columna}`);
  return rows[0]?.["is_nullable"] as string | undefined;
}

function mensaje(quienes: string): string {
  return `No se puede revertir «${NOMBRE}»: ${quienes} el género o la familia sin elegir (volverían a ser obligatorios). Elegilos a mano antes de revertir: la migración no inventa ningún valor.`;
}

describe("la migración del género y la familia opcionales", () => {
  it("está registrada antes de la del catálogo extendido, que es la última y la primera que baja", () => {
    const nombres = migrations.map((migracion) => migracion.name);

    expect(nombres.indexOf(NOMBRE)).toBeGreaterThan(-1);
    expect(nombres.indexOf(NOMBRE)).toBeLessThan(nombres.findIndex((nombre) => nombre.endsWith("_decants_catalogo")));
  });

  it("las dos columnas admiten nulo, y el género y la familia de un producto de antes siguen como estaban", async () => {
    const producto = await crearProducto(await crearClienta(), { genero: "femenino", familia: "floral" });
    try {
      expect([await admiteNulo("genero"), await admiteNulo("familia")]).toEqual(["YES", "YES"]);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT genero::text AS genero, familia::text AS familia FROM productos WHERE id = ${producto.id}`);
      expect(rows[0]).toEqual({ genero: "femenino", familia: "floral" });
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("sin productos, baja y vuelve a subir con el mismo esquema, y sin ella las dos columnas son obligatorias", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await GENERO_Y_FAMILIA.down(argumentos);
    const revertido = [await admiteNulo("genero"), await admiteNulo("familia")];
    await GENERO_Y_FAMILIA.up(argumentos);

    expect(revertido).toEqual(["NO", "NO"]);
    expect([await admiteNulo("genero"), await admiteNulo("familia")]).toEqual(["YES", "YES"]);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con un género nulo se niega, sin cambiar nada, y dice cuántos productos", async () => {
    const clienta = await crearClienta();
    const uno = await crearProducto(clienta);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = NULL WHERE id = ${uno.id}`);
    const otros = [uno.id];

    try {
      await expect(GENERO_Y_FAMILIA.down(argumentos)).rejects.toThrow(mensaje("1 producto tiene"));
      expect(await esquema()).toEqual(antes);

      // Uno con la familia nula y otro con los dos datos: cuentan los productos, no los campos.
      const otro = await crearProducto(clienta);
      const completo = await crearProducto(clienta);
      otros.push(otro.id, completo.id);
      await payload.db.drizzle.execute(sql`UPDATE productos SET familia = NULL WHERE id = ${otro.id}`);
      await expect(GENERO_Y_FAMILIA.down(argumentos)).rejects.toThrow(mensaje("2 productos tienen"));
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(async () => {
        for (const id of otros) await payload.delete({ collection: "productos", id, overrideAccess: true });
      });
    }
  });

  it("revertir con una familia nula se niega, aunque el género esté", async () => {
    const producto = await crearProducto(await crearClienta());
    const argumentos = await argumentosDeMigracion(payload);
    await payload.db.drizzle.execute(sql`UPDATE productos SET familia = NULL WHERE id = ${producto.id}`);

    try {
      await expect(GENERO_Y_FAMILIA.down(argumentos)).rejects.toThrow(mensaje("1 producto tiene"));
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("con un producto completo, la tanda se niega por el producto, antes de tocar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(GENERO_Y_FAMILIA.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto.");
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
