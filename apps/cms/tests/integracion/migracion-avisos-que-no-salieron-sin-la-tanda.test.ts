import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los avisos que no salieron tiene dos barreras contra soltar la columna con un aviso marcado: la negativa
 * de la tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la propia, que es la que protege la marca cuando la tanda no la
 * corre. `migracion-avisos-que-no-salieron.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea la
 * propia: sin ella, el `down()` soltaría la columna y el aviso pasaría por rechazado.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const AVISOS = migracionDelTramo(migracionesEntre("_avisos_que_no_salieron", "_avisos_que_no_salieron"), "_avisos_que_no_salieron");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function existeLaColumnaNoSalio(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'avisos_enviados' AND column_name = 'no_salio'`);
  return Number(rows[0]?.["total"]) === 1;
}

describe("el down de los avisos que no salieron sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con un aviso que no salió se niega por su propia comprobación y deja la columna con la marca", async () => {
    const fila = await payload.create({
      collection: "avisos-enviados",
      data: { tipo: "aumento", objeto: "suscripcion:1", momento: "lista:1", noSalio: true },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(AVISOS.down(argumentos)).rejects.toThrow(
        "No se puede revertir los avisos que no salieron: la tabla «avisos_enviados» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await existeLaColumnaNoSalio()).toBe(true);
      const guardada = await payload.findByID({ collection: "avisos-enviados", id: fila.id, depth: 0, overrideAccess: true });
      expect(guardada.noSalio).toBe(true);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "avisos-enviados", where: { id: { equals: fila.id } } }));
    }
  });
});
