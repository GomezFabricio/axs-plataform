import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunProductoTengaFotoDelDecant } from "@/migrations/20261229_063105_rediseno_productos";
import { crearClienta, crearProducto, obtenerPayloadDeTest, subirMedio } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de la foto del decant (tarea 1 del rediseño de los sitios, DP5): una columna `imagen_del_decant_id` opcional en
 * `productos`, con su clave foránea a `medios` (`ON DELETE set null`) y su índice. `productos` no tiene tabla de versiones. `down()`
 * la suelta con lo que tenga, así que se niega antes de tocar nada si algún producto tiene una foto del decant y dice cuántos (el
 * patrón de D53 y D55 del molde de perfumerías). Le sigue la de las variantes del rediseño (tarea 2), que baja antes: la de los productos de la tanda (D57)
 * también corre, pero la de la foto del decant va antes que ella, así que con una foto puesta el motivo que se dice es ese.
 *
 * Los tests corren en orden sobre la base de este archivo: primero sin productos, después con ellos.
 */

const REDISENO = migracionDelTramo(migracionesEntre("_rediseno_productos", "_rediseno_productos"), "_rediseno_productos");
const NOMBRE = REDISENO.name;
/** Las últimas de la tanda, de la del molde de decants a la del contador (con las de cobros y del alta entre la de la nota de la pasarela y esta), en el orden en que se aplican. */
const LAS_ULTIMAS = migracionesEntre("_decants_valores", "_molde_axs_valores");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo, su valor por defecto y si admite nulo, y cada índice y clave foránea. */
async function esquema(): Promise<string> {
  const db = payload.db.drizzle;
  const { rows: columnas } = await db.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: indices } = await db.execute(sql`SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' ORDER BY indexname`);
  const { rows: claves } = await db.execute(sql`
    SELECT constraint_name, delete_rule FROM information_schema.referential_constraints WHERE constraint_schema = 'public' ORDER BY constraint_name`);
  return JSON.stringify({ columnas, indices, claves });
}

async function laColumna(): Promise<{ udt_name: string; column_default: string | null; is_nullable: string } | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'productos' AND column_name = 'imagen_del_decant_id'`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

function mensajeDeFotos(quienes: string): string {
  return `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (la foto del decant). Cambialos a mano antes de revertir: la migración no borra nada.`;
}

async function borrarProductos(ids: readonly number[]): Promise<void> {
  await limpiarSinTaparElFallo(async () => {
    for (const id of ids) await payload.delete({ collection: "productos", id, overrideAccess: true });
  });
}

describe("la migración de la foto del decant", () => {
  it("va después de la de la colección de altas (la última de cobros y del alta, nota a D12 del rediseño) y antes de la de las variantes, la de la portada, la de las secciones y la del contador y la del molde de Axs y las de los bloques de Axs, las dos del molde de comercios y la de los textos de la maqueta de Axs, la última registrada y la primera que baja", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-12)).toEqual(["coleccion_de_altas", "rediseno_productos", "rediseno_valores", "rediseno_portada", "rediseno_secciones", "rediseno_contador", "molde_axs_valores", "bloques_de_axs_1", "bloques_de_axs_2", "comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-11)?.name).toBe(NOMBRE);
  });

  it("la columna es un entero que admite nulo y no tiene valor por defecto: los productos que ya estaban no cambian", async () => {
    expect(await laColumna()).toEqual({ udt_name: "int4", column_default: null, is_nullable: "YES" });
  });

  it("la clave foránea va a medios y borra a null, y el índice es de la columna", async () => {
    const { rows: claves } = await payload.db.drizzle.execute(sql`
      SELECT rc.delete_rule, ccu.table_name AS tabla FROM information_schema.referential_constraints rc
      JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = rc.constraint_name AND ccu.constraint_schema = rc.constraint_schema
      WHERE rc.constraint_name = 'productos_imagen_del_decant_id_medios_id_fk'`);
    const { rows: indices } = await payload.db.drizzle.execute(sql`SELECT indexdef FROM pg_indexes WHERE indexname = 'productos_imagen_del_decant_idx'`);

    expect(claves).toEqual([{ delete_rule: "SET NULL", tabla: "medios" }]);
    expect(String(indices[0]?.["indexdef"])).toContain('ON public.productos USING btree (imagen_del_decant_id)');
  });

  it("revertir sin fotos del decant baja la columna, la clave y el índice, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await REDISENO.down(argumentos);
    const revertido = { columna: await laColumna(), esquema: await esquema() };
    await REDISENO.up(argumentos);

    expect(revertido.columna).toBeUndefined();
    expect(revertido.esquema).not.toContain("imagen_del_decant");
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con un producto sin foto del decant pasa por la negativa de los productos de la tanda, no por la de la foto", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Sin foto del decant" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(comprobarQueNingunProductoTengaFotoDelDecant(argumentos.db)).resolves.toBeUndefined();
      await expect(REDISENO.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto.");
      expect(await esquema()).toEqual(antes);
    } finally {
      await borrarProductos([producto.id]);
    }
  });

  it("revertir con un producto que tiene foto del decant se niega, sin cambiar nada, y dice cuántos: va antes que la de los productos en la tanda", async () => {
    const clienta = await crearClienta();
    const decant = await subirMedio(clienta, "Decant que se perdería");
    const uno = await crearProducto(clienta, { nombre: "Con foto del decant", imagenDelDecant: decant.id });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const otros: number[] = [];

    try {
      // Hay un producto con datos de la tanda y también la tabla de productos con filas: el motivo que se dice es la foto.
      await expect(REDISENO.down(argumentos)).rejects.toThrow(mensajeDeFotos("1 producto tiene"));
      expect(await esquema()).toEqual(antes);

      otros.push((await crearProducto(clienta, { nombre: "Otro con foto del decant", imagenDelDecant: decant.id })).id);
      otros.push((await crearProducto(clienta, { nombre: "Y otro más", imagenDelDecant: decant.id })).id);
      // Uno sin foto del decant no cuenta.
      otros.push((await crearProducto(clienta, { nombre: "Sin foto del decant" })).id);
      await expect(REDISENO.down(argumentos)).rejects.toThrow(mensajeDeFotos("3 productos tienen"));
      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT imagen_del_decant_id FROM productos WHERE id = ${uno.id}`);
      expect(rows[0]?.["imagen_del_decant_id"]).toBe(decant.id);
    } finally {
      await borrarProductos([uno.id, ...otros]);
    }
  });

  it("cada migración de la tanda que baja después se niega por la foto del decant antes de tocar nada", async () => {
    const clienta = await crearClienta();
    const decant = await subirMedio(clienta, "Decant en la tanda");
    const producto = await crearProducto(clienta, { nombre: "Con decant en la tanda", imagenDelDecant: decant.id });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      for (const migracion of [...LAS_ULTIMAS].reverse()) {
        await expect(migracion.down(argumentos), migracion.name).rejects.toThrow(mensajeDeFotos("1 producto tiene"));
        expect(await esquema(), migracion.name).toEqual(antes);
      }
    } finally {
      await borrarProductos([producto.id]);
    }
  });

  it("borrar la foto saltando la guardia deja al producto sin foto del decant (ON DELETE set null) y no lo borra", async () => {
    const clienta = await crearClienta();
    const decant = await subirMedio(clienta, "Decant que se borra por SQL");
    const producto = await crearProducto(clienta, { nombre: "Con decant que se borra", imagenDelDecant: decant.id });

    try {
      await payload.db.drizzle.execute(sql`DELETE FROM medios WHERE id = ${decant.id}`);

      const { rows } = await payload.db.drizzle.execute(sql`SELECT imagen_del_decant_id FROM productos WHERE id = ${producto.id}`);
      expect(rows).toEqual([{ imagen_del_decant_id: null }]);
    } finally {
      await borrarProductos([producto.id]);
    }
  });

  it("si la columna ya no está (la de los productos bajó antes), la negativa de la foto no mira nada y no falla", async () => {
    const argumentos = await argumentosDeMigracion(payload);

    await REDISENO.down(argumentos);
    try {
      await expect(comprobarQueNingunProductoTengaFotoDelDecant(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await REDISENO.up(argumentos);
    }
  });
});
