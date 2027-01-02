import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { crearCupon, crearListaDePrecios, obtenerPayloadDeTest, quitarListaDePrecios } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de las listas de precios y los cupones tiene dos barreras contra las listas y los cupones de una
 * persona: la negativa de la tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la suya propia, que es la que protege
 * las tablas cuando la tanda no la corre. `migracion-listas-y-cupones.test.ts` prueba las dos juntas; este archivo deja la de la
 * tanda en blanco para que se vea la propia: sin ella, el `down()` soltaría las tablas con los datos puestos.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const LISTAS = migracionDelTramo(migracionesEntre("_listas_y_cupones", "_listas_y_cupones"), "_listas_y_cupones");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function existeLaTabla(tabla: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

describe("el down de las listas de precios y los cupones sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con un cupón se niega por su propia comprobación y deja las tablas como estaban", async () => {
    const cupon = await crearCupon({ codigo: "PROPIA2027" });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(LISTAS.down(argumentos)).rejects.toThrow(
        "No se pueden revertir las listas de precios y los cupones: la tabla «cupones» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await existeLaTabla("cupones")).toBe(true);
      expect(await existeLaTabla("listas_de_precios")).toBe(true);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cupones", where: { id: { equals: cupon.id } } }));
    }
  });

  it("con una lista de una persona se niega por su propia comprobación y deja las tablas como estaban", async () => {
    const lista = await crearListaDePrecios({ vigenteDesde: "2027-03-01T12:00:00.000Z" });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(LISTAS.down(argumentos)).rejects.toThrow("la tabla «listas_de_precios» tiene datos");

      expect(await existeLaTabla("listas_de_precios")).toBe(true);
      expect(await existeLaTabla("cupones")).toBe(true);
    } finally {
      await limpiarSinTaparElFallo(() => quitarListaDePrecios(lista));
    }
  });
});
