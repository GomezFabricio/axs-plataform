import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { crearClienta, crearCobro, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de las suscripciones y los cobros tiene dos barreras contra un libro con filas: la negativa de la
 * tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la suya propia, que es la que protege las tablas cuando la tanda no
 * la corre. `migracion-suscripciones-y-cobros.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que
 * se vea la propia: sin ella, el `down()` soltaría el libro de cobros con las filas puestas.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const COBROS = migracionDelTramo(migracionesEntre("_suscripciones_y_cobros", "_suscripciones_y_cobros"), "_suscripciones_y_cobros");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function existeLaTabla(tabla: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

describe("el down de las suscripciones y los cobros sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con un cobro se niega por su propia comprobación y deja las tablas como estaban", async () => {
    const cobro = await crearCobro(await crearClienta());
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(COBROS.down(argumentos)).rejects.toThrow(
        "No se puede revertir las suscripciones y los cobros: la tabla «cobros» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await existeLaTabla("cobros")).toBe(true);
      expect(await existeLaTabla("suscripciones")).toBe(true);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cobros", where: { id: { equals: cobro.id } } }));
    }
  });
});
