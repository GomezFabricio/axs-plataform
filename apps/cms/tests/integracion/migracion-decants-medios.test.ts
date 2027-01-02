import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearProducto, obtenerPayloadDeTest, subirMedio } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de la marca «Foto ilustrativa» de las fotos (tarea 2 del sitio de decants): una columna booleana en `medios`,
 * apagada por defecto, así que toda foto de antes queda sin marcar. `down()` la suelta con lo que tenga, así que se niega antes
 * de tocar nada si alguna foto está marcada y dice cuántas (el patrón de D53 y D55 del molde de perfumerías). Como corre toda la
 * tanda al bajar, con un producto cargado, que sea el único motivo, se niega la de productos.
 *
 * Los tests corren en orden sobre la base de este archivo: primero sin fotos marcadas, después con ellas.
 */

const MEDIOS = migracionDelTramo(migracionesEntre("_decants_medios", "_decants_medios"), "_decants_medios");
const NOMBRE = MEDIOS.name;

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

async function laColumna(): Promise<{ udt_name: string; column_default: string | null; is_nullable: string } | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'medios' AND column_name = 'es_ilustrativa'`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

function mensajeDeFotos(quienes: string): string {
  return `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (la marca «Foto ilustrativa»). Cambialos a mano antes de revertir: la migración no borra nada.`;
}

describe("la migración de la marca de foto ilustrativa", () => {
  it("está registrada antes de la del género y la familia, que es la que ahora baja primero", () => {
    const nombres = migrations.map((migracion) => migracion.name);

    expect(nombres.indexOf(NOMBRE)).toBeGreaterThan(-1);
    expect(nombres.indexOf(NOMBRE)).toBeLessThan(nombres.findIndex((nombre) => nombre.endsWith("_decants_genero_y_familia")));
  });

  it("la columna es un booleano que arranca apagado", async () => {
    expect(await laColumna()).toEqual({ udt_name: "bool", column_default: "false", is_nullable: "YES" });
  });

  it("toda foto de antes queda sin marcar: baja, la foto sigue y al volver a subir está apagada", async () => {
    const foto = await subirMedio(await crearClienta(), "Foto de antes");
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await MEDIOS.down(argumentos);
    const sinLaColumna = await laColumna();
    const { rows: sigue } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM medios WHERE id = ${foto.id}`);
    await MEDIOS.up(argumentos);

    expect(sinLaColumna).toBeUndefined();
    expect(Number(sigue[0]?.["total"])).toBe(1);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT es_ilustrativa FROM medios WHERE id = ${foto.id}`);
    expect(rows[0]?.["es_ilustrativa"]).toBe(false);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con una foto marcada se niega, sin cambiar nada, y dice cuántas", async () => {
    const clienta = await crearClienta();
    const una = await subirMedio(clienta, "Marcada una", { esIlustrativa: true });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(MEDIOS.down(argumentos)).rejects.toThrow(mensajeDeFotos("1 foto tiene"));
      expect(await esquema()).toEqual(antes);

      const otra = await subirMedio(clienta, "Marcada otra", { esIlustrativa: true });
      await subirMedio(clienta, "Sin marcar");
      await expect(MEDIOS.down(argumentos)).rejects.toThrow(mensajeDeFotos("2 fotos tienen"));
      expect(await esquema()).toEqual(antes);
      await payload.update({ collection: "medios", id: otra.id, data: { esIlustrativa: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    } finally {
      await limpiarSinTaparElFallo(() =>
        payload.update({ collection: "medios", id: una.id, data: { esIlustrativa: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
      );
    }
  });

  it("sin fotos marcadas y con un producto, se niega la tanda por el producto, antes de tocar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(MEDIOS.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto.");
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
