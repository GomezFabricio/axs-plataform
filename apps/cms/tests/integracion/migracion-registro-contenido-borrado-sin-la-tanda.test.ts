import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración del registro del contenido borrado tiene dos barreras contra una entrada `contenidoBorrado`: la negativa de la
 * tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la propia, que es la que protege el tipo cuando la tanda no la corre.
 * `migracion-registro-contenido-borrado.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea la propia:
 * sin ella, el `down()` rearmaría el tipo y fallaría a medias con la entrada puesta.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const REGISTRO = migracionDelTramo(migracionesEntre("_registro_contenido_borrado", "_registro_contenido_borrado"), "_registro_contenido_borrado");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function valoresDelTipo(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_cambios_de_acceso_accion' ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

describe("el down del registro del contenido borrado sin la negativa de la tanda", () => {
  it("con una entrada contenidoBorrado se niega por su propia comprobación y deja el tipo como estaba", async () => {
    const entrada = await payload.db.create({ collection: "cambios-de-acceso", data: { accion: "contenidoBorrado", porSistema: false, despues: { clienta: 1 } } });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await valoresDelTipo();

    try {
      await expect(REGISTRO.down(argumentos)).rejects.toThrow(
        "No se puede revertir el registro del contenido borrado: la tabla «cambios_de_acceso» tiene datos. Revertir borraría cobros o registros.",
      );
      expect(await valoresDelTipo()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cambios-de-acceso", where: { id: { equals: entrada.id } } }));
    }
  });
});
