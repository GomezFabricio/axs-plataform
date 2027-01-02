import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearSuscripcion, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los intentos de cancelar tiene dos barreras contra soltar la columna con un débito que lleva intentos: la
 * negativa de la tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la propia, que es la que protege la cuenta cuando la tanda
 * no la corre. `migracion-intentos-de-cancelar.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea
 * la propia: sin ella, el `down()` soltaría la columna y la cuenta de cinco volvería a empezar.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const INTENTOS = migracionDelTramo(migracionesEntre("_intentos_de_cancelar", "_intentos_de_cancelar"), "_intentos_de_cancelar");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function existeLaColumnaDeIntentos(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'suscripciones_debitos' AND column_name = 'intentos_de_cancelar'`);
  return Number(rows[0]?.["total"]) === 1;
}

describe("el down de los intentos de cancelar sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con un débito que lleva cancelaciones que no entraron se niega por su propia comprobación y deja la columna con la cuenta", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta, {
      debitos: [{ idDelDebito: "debito-sin-la-tanda", intento: 1, estado: "cancelando", vigente: false, intentosDeCancelar: 3 }],
    });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(INTENTOS.down(argumentos)).rejects.toThrow(
        "No se puede revertir los intentos de cancelar: la tabla «suscripciones_debitos» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await existeLaColumnaDeIntentos()).toBe(true);
      const guardada = await payload.findByID({ collection: "suscripciones", id: suscripcion.id, depth: 0, overrideAccess: true });
      expect(guardada.debitos?.[0]?.intentosDeCancelar).toBe(3);
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await quitarCobrosYSuscripcionesDe(clienta);
        await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      });
    }
  });
});
