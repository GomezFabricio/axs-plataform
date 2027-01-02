import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearSuscripcion, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los datos del pagador tiene dos barreras contra soltar las columnas con un correo guardado: la negativa
 * de la tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la propia, que es la que protege los datos cuando la tanda no la
 * corre. `migracion-datos-del-pagador.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea la
 * propia: sin ella, el `down()` soltaría las columnas con el correo puesto.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const DATOS = migracionDelTramo(migracionesEntre("_datos_del_pagador", "_datos_del_pagador"), "_datos_del_pagador");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function columnasDelPagador(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'suscripciones' AND column_name IN ('correo_del_pagador', 'url_de_retorno')`);
  return Number(rows[0]?.["total"]);
}

describe("el down de los datos del pagador sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con un correo guardado se niega por su propia comprobación y deja las dos columnas", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta, { estado: "pendiente", pagadoHasta: null, correoDelPagador: "pagadora@ejemplo.invalid" });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(DATOS.down(argumentos)).rejects.toThrow(
        "No se puede revertir los datos del pagador: la tabla «suscripciones» tiene datos. Revertir borraría cobros o registros.",
      );

      expect(await columnasDelPagador()).toBe(2);
      const guardada = await payload.findByID({ collection: "suscripciones", id: suscripcion.id, depth: 0, overrideAccess: true });
      expect(guardada.correoDelPagador).toBe("pagadora@ejemplo.invalid");
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await quitarCobrosYSuscripcionesDe(clienta);
        await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      });
    }
  });
});
