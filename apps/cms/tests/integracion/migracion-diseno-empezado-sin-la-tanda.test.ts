import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearSuscripcion, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración del diseño empezado tiene dos barreras contra soltar la columna con una fecha escrita: la negativa de la
 * tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la propia, que es la que protege la fecha cuando la tanda no la corre.
 * `migracion-diseno-empezado.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea la propia: sin ella,
 * el `down()` soltaría la columna y un arrepentimiento después de volver a subir devolvería un diseño que Axs ya empezó.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const DISENO = migracionDelTramo(migracionesEntre("_diseno_empezado", "_diseno_empezado"), "_diseno_empezado");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function existeLaColumnaDelDiseno(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'suscripciones' AND column_name = 'diseno_empezado_en'`);
  return Number(rows[0]?.["total"]) === 1;
}

describe("el down del diseño empezado sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con una suscripción que tiene el diseño empezado se niega por su propia comprobación y deja la columna con la fecha", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const empezado = new Date("2027-03-08T09:00:00-03:00").toISOString();
    const suscripcion = await crearSuscripcion(clienta, { plan: "aMedida", disenoEmpezadoEn: empezado });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(DISENO.down(argumentos)).rejects.toThrow(
        "No se puede revertir el diseño empezado: la tabla «suscripciones» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await existeLaColumnaDelDiseno()).toBe(true);
      const guardada = await payload.findByID({ collection: "suscripciones", id: suscripcion.id, depth: 0, overrideAccess: true });
      expect(guardada.disenoEmpezadoEn).toBe(empezado);
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await quitarCobrosYSuscripcionesDe(clienta);
        await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      });
    }
  });
});
