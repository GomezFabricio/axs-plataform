import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los parámetros de cobros tiene dos barreras contra un registro con entradas: la negativa de la
 * tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la suya propia, que es la que protege las tablas cuando la tanda no
 * la corre. `migracion-parametros-de-cobros.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que
 * se vea la propia: sin ella, el `down()` soltaría el registro con las entradas puestas.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const PARAMETROS = migracionDelTramo(migracionesEntre("_parametros_de_cobros", "_parametros_de_cobros"), "_parametros_de_cobros");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function existeLaTabla(tabla: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

describe("el down de los parámetros de cobros sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con una entrada se niega por su propia comprobación y deja las columnas y la tabla como estaban", async () => {
    const creada = await payload.create({
      collection: "cambios-de-parametros",
      data: { objeto: "parametros", campo: "cobros.diasDeGracia", antes: 7, despues: 9, en: new Date().toISOString() },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(PARAMETROS.down(argumentos)).rejects.toThrow(
        "No se puede revertir el registro de cambios de parámetros: la tabla «cambios_de_parametros» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await existeLaTabla("cambios_de_parametros")).toBe(true);
      const { rows } = await payload.db.drizzle.execute(sql`
        SELECT count(*)::int AS total FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'parametros' AND column_name = 'cobros_dias_de_gracia'`);
      expect(Number(rows[0]?.["total"])).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cambios-de-parametros", where: { id: { equals: creada.id } } }));
    }
  });
});
