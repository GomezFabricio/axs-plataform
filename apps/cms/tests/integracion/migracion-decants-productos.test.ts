import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { crearClienta, crearProducto, obtenerPayloadDeTest, subirMedio } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los campos de decants de `productos` (tarea 1 del sitio de decants): las tablas de las notas simples, de los
 * momentos y de las estaciones, y las columnas de la frase, el número de botella y la foto de prueba. `down()` las suelta con lo
 * que tengan, así que se niega antes de tocar nada si algún producto tiene un dato y dice cuántos productos y qué datos (el
 * patrón de D53 y D55 del molde de perfumerías). También corre toda la tanda: con un producto cargado, que sea el único motivo,
 * se niega la de productos.
 *
 * Los tests corren en orden sobre la base de este archivo: primero sin productos, después con ellos.
 */

const DECANTS = migracionDelTramo(migracionesEntre("_decants_productos", "_decants_productos"), "_decants_productos");
const NOMBRE = DECANTS.name;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo y cada valor de cada tipo enumerado. */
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

async function existe(tabla: string, columna?: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(
    columna
      ? sql`SELECT count(*)::int AS total FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ${tabla} AND column_name = ${columna}`
      : sql`SELECT count(*)::int AS total FROM information_schema.tables WHERE table_schema = 'public' AND table_name = ${tabla}`,
  );
  return Number(rows[0]?.["total"]) === 1;
}

async function esNulable(tabla: string, columna: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(
    sql`SELECT is_nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ${tabla} AND column_name = ${columna}`,
  );
  return rows[0]?.["is_nullable"] === "YES";
}

function mensajeDeDatos(quienes: string, queHay: string): string {
  return `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (${queHay}). Cambialos a mano antes de revertir: la migración no borra nada.`;
}

describe("la migración de los campos de decants de productos", () => {
  it("está registrada antes de la de las fotos y de la del género y la familia de decants, que bajan antes que ella", () => {
    const nombres = migrations.map((migracion) => migracion.name);
    expect(nombres.indexOf(NOMBRE)).toBeGreaterThan(-1);
    expect(nombres.indexOf(NOMBRE)).toBeLessThan(nombres.findIndex((nombre) => nombre.endsWith("_decants_medios")));
    expect(nombres.indexOf(NOMBRE)).toBeLessThan(nombres.findIndex((nombre) => nombre.endsWith("_decants_genero_y_familia")));
  });

  it("sin productos, baja y vuelve a subir con el mismo esquema, y sin las columnas nuevas queda el de antes", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    expect(await existe("productos", "numero_de_botella")).toBe(true);
    expect(await existe("productos_notas_simples")).toBe(true);

    await DECANTS.down(argumentos);
    const sinLoNuevo = {
      notas: await existe("productos_notas_simples"),
      momentos: await existe("productos_para_cuando_momentos"),
      estaciones: await existe("productos_para_cuando_estaciones"),
      frase: await existe("productos", "para_cuando_frase"),
      numero: await existe("productos", "numero_de_botella"),
      prueba: await existe("productos", "imagen_de_prueba_id"),
      // `genero` y `familia` no los toca esta migración: siguen como los dejó la del género y la familia (tarea 4, H3 del preflight).
      generoNulable: await esNulable("productos", "genero"),
      familiaNulable: await esNulable("productos", "familia"),
    };
    await DECANTS.up(argumentos);

    expect(sinLoNuevo).toEqual({
      notas: false,
      momentos: false,
      estaciones: false,
      frase: false,
      numero: false,
      prueba: false,
      generoNulable: true,
      familiaNulable: true,
    });
    expect(await esquema()).toEqual(antes);
  });

  it("un producto con notas simples: se niega sin cambiar nada y dice cuántos", async () => {
    const producto = await crearProducto(await crearClienta(), { notasSimples: [{ nota: "ciruela" }, { nota: "cacao" }] });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(DECANTS.down(argumentos)).rejects.toThrow(mensajeDeDatos("1 producto tiene", "notas simples"));

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM productos_notas_simples WHERE _parent_id = ${producto.id}`);
      expect(Number(rows[0]?.["total"])).toBe(2);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("dos productos con datos distintos: cuenta los productos y nombra cada dato una vez", async () => {
    const clienta = await crearClienta();
    const prueba = await subirMedio(clienta, "Decant junto a la botella");
    const conMomentos = await crearProducto(clienta, { paraCuando: { momentos: ["dia"], estaciones: ["verano"] } });
    const conBotella = await crearProducto(clienta, { numeroDeBotella: "B07", imagenDePrueba: prueba.id });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(DECANTS.down(argumentos)).rejects.toThrow(
        mensajeDeDatos("2 productos tienen", "momentos, estaciones, número de botella, foto de prueba"),
      );
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.delete({ collection: "productos", id: conMomentos.id, overrideAccess: true });
        await payload.delete({ collection: "productos", id: conBotella.id, overrideAccess: true });
      });
    }
  });

  it("un producto con solo la frase de «para cuándo» también se niega", async () => {
    const producto = await crearProducto(await crearClienta(), { paraCuando: { frase: "Día · oficina" } });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(DECANTS.down(argumentos)).rejects.toThrow(mensajeDeDatos("1 producto tiene", "frase de «para cuándo»"));
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("un producto sin datos nuevos no frena la de decants, pero la tanda se niega por el producto, antes de tocar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(DECANTS.down(argumentos)).rejects.toThrow(
        "No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto.",
      );
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
