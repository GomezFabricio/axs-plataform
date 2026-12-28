import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los pedidos de arrepentimiento tiene dos barreras contra soltar la tabla con pedidos guardados: la
 * negativa de la tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera) y la propia, que es la que protege los pedidos cuando la tanda
 * no la corre. `migracion-pedidos-de-arrepentimiento.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se
 * vea la propia: sin ella, el `down()` borraría el registro de los pedidos que la norma pide guardar.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const PEDIDOS = migracionDelTramo(migracionesEntre("_pedidos_de_arrepentimiento", "_pedidos_de_arrepentimiento"), "_pedidos_de_arrepentimiento");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function pedidosGuardados(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM "pedidos_de_arrepentimiento"`);
  return Number(rows[0]?.["total"]);
}

describe("el down de los pedidos de arrepentimiento sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con un pedido guardado se niega por su propia comprobación y deja la tabla con el pedido", async () => {
    const pedido = await payload.create({
      collection: "pedidos-de-arrepentimiento",
      data: { correo: "lucia@ejemplo.invalid", sitio: "Lucía Benítez", codigo: "SINTANDA", pedidoEn: new Date().toISOString() },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await expect(PEDIDOS.down(argumentos)).rejects.toThrow(
        "No se puede revertir los pedidos de arrepentimiento: la tabla «pedidos_de_arrepentimiento» tiene datos. Revertir borraría cobros o registros.",
      );
      expect(await pedidosGuardados()).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "pedidos-de-arrepentimiento", where: { id: { equals: pedido.id } } }));
    }
  });
});
