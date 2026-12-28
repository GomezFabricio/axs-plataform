import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearCobro, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración del link de los cobros tiene dos barreras contra soltar las columnas con un link guardado: la negativa de
 * la tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la propia, que es la que protege los datos cuando la tanda no la
 * corre. `migracion-link-de-los-cobros.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea la
 * propia: sin ella, el `down()` soltaría las columnas con el link puesto.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const LINK = migracionDelTramo(migracionesEntre("_link_de_los_cobros", "_link_de_los_cobros"), "_link_de_los_cobros");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function columnasDelLink(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'cobros' AND column_name IN ('id_del_link', 'url_de_pago')`);
  return Number(rows[0]?.["total"]);
}

describe("el down del link de los cobros sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con un link guardado se niega por su propia comprobación y deja las dos columnas", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cobro = await crearCobro(clienta, { concepto: "extra", extra: "dominio", monto: 15000, urlDePago: "https://pago.ejemplo.invalid/pagar/1" });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(LINK.down(argumentos)).rejects.toThrow(
        "No se puede revertir el link de los cobros: la tabla «cobros» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await columnasDelLink()).toBe(2);
      const guardado = await payload.findByID({ collection: "cobros", id: cobro.id, depth: 0, overrideAccess: true });
      expect(guardado.urlDePago).toBe("https://pago.ejemplo.invalid/pagar/1");
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await quitarCobrosYSuscripcionesDe(clienta);
        await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      });
    }
  });
});
