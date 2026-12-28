import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de la franja del débito sin autorizar tiene dos barreras contra soltar la columna con un texto que escribió
 * Axs: la negativa de la tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la propia, que es la que protege el texto cuando la
 * tanda no la corre. `migracion-franja-del-debito-sin-autorizar.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco
 * para que se vea la propia: sin ella, el `down()` soltaría la columna y se perdería el texto.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const FRANJA = migracionDelTramo(migracionesEntre("_franja_del_debito_sin_autorizar", "_franja_del_debito_sin_autorizar"), "_franja_del_debito_sin_autorizar");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function textoGuardado(id: number): Promise<string | null> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT "cobros_textos_de_la_franja_debito_sin_autorizar" AS texto FROM "parametros" WHERE "id" = ${id}`);
  return rows[0] === undefined ? null : String(rows[0]["texto"]);
}

describe("el down de la franja del débito sin autorizar sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con el texto que cambió Axs se niega por su propia comprobación y deja la columna con el texto", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`INSERT INTO "parametros" DEFAULT VALUES RETURNING "id"`);
    const id = Number(rows[0]?.["id"]);
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await payload.db.drizzle.execute(sql`UPDATE "parametros" SET "cobros_textos_de_la_franja_debito_sin_autorizar" = 'Autorizá tu débito.' WHERE "id" = ${id}`);

      await expect(FRANJA.down(argumentos)).rejects.toThrow(
        "No se puede revertir la franja del débito sin autorizar: la tabla «parametros» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await textoGuardado(id)).toBe("Autorizá tu débito.");
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.db.drizzle.execute(sql`DELETE FROM "parametros" WHERE "id" = ${id}`);
      });
    }
  });
});
