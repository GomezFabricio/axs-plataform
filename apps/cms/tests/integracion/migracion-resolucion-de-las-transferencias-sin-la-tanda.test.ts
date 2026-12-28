import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearCobro, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de la resolución de las transferencias tiene dos barreras contra soltar las columnas con una resolución
 * guardada: la negativa de la tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la propia, que es la que protege los datos
 * cuando la tanda no la corre. `migracion-resolucion-de-las-transferencias.test.ts` prueba las dos juntas; este archivo deja la de la
 * tanda en blanco para que se vea la propia: sin ella, el `down()` soltaría las columnas con el correo de quien confirmó.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const RESOLUCION = migracionDelTramo(
  migracionesEntre("_resolucion_de_las_transferencias", "_resolucion_de_las_transferencias"),
  "_resolucion_de_las_transferencias",
);

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function columnasDeLaResolucion(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'cobros'
      AND column_name IN ('transferencia_correo_de_quien_resolvio', 'transferencia_motivo_del_rechazo')`);
  return Number(rows[0]?.["total"]);
}

describe("el down de la resolución de las transferencias sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con el correo de quien confirmó se niega por su propia comprobación y deja las dos columnas", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cobro = await crearCobro(clienta, {
      concepto: "mitadDelDiseno",
      medio: "transferencia",
      estado: "aprobado",
      monto: 150000,
      transferencia: { correoDeQuienResolvio: "confirma@axs.invalid" },
    });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(RESOLUCION.down(argumentos)).rejects.toThrow(
        "No se puede revertir la resolución de las transferencias: la tabla «cobros» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await columnasDeLaResolucion()).toBe(2);
      const guardado = await payload.findByID({ collection: "cobros", id: cobro.id, depth: 0, overrideAccess: true });
      expect(guardado.transferencia?.correoDeQuienResolvio).toBe("confirma@axs.invalid");
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await quitarCobrosYSuscripcionesDe(clienta);
        await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      });
    }
  });
});
