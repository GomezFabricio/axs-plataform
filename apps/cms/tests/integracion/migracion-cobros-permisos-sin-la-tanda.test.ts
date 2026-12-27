import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearPerfil, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los permisos de cobros tiene dos barreras contra un perfil que usa uno de sus valores: la
 * negativa de la tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la suya propia, que es la que protege el tipo cuando
 * la tanda no la corre. `migracion-cobros-permisos.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para
 * que se vea la propia: sin ella, el `down()` rearmaría el tipo y fallaría a medias con la fila puesta.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const COBROS = migracionDelTramo(migracionesEntre("_cobros_permisos_valores", "_cobros_permisos_valores"), "_cobros_permisos_valores");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function valoresDelTipo(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_perfiles_permisos' ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

describe("el down de los permisos de cobros sin la negativa de la tanda", () => {
  it("con un perfil que usa cobros.pagar se niega por su propia comprobación y deja el tipo como estaba", async () => {
    const perfil = await crearPerfil({ tipo: "clienta", nombre: "Paga la suscripción", permisos: ["clientas.ver", "cobros.ver", "cobros.pagar"] });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await valoresDelTipo();

    try {
      await expect(COBROS.down(argumentos)).rejects.toThrow(/^No se pueden revertir los permisos de cobros: la tabla «perfiles_permisos» usa el valor «cobros\.(ver|pagar)» en «value»/);

      expect(await valoresDelTipo()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });
});
