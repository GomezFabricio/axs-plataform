import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import * as tanda from "@/lib/tandaDeMigraciones";
import type { Clienta } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearCobro, crearCortesia, crearSuscripcion, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de la cortesía tiene dos barreras contra quitar una cortesía que ya tiene un cobro: la negativa de la
 * tanda (`comprobarQueLaTandaPuedeBajar`, que la trae primera entre las suyas) y la propia, que es la que protege esos cobros cuando
 * la tanda no la corre. `migracion-cortesia-de-las-clientas.test.ts` prueba las dos juntas; este archivo deja la de la tanda en
 * blanco para que se vea la propia: sin ella, el `down()` quitaría la cortesía con su cobro puesto.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const CORTESIA = migracionDelTramo(migracionesEntre("_cortesia_de_las_clientas", "_cortesia_de_las_clientas"), "_cortesia_de_las_clientas");

let payload: Payload;
let creadas: Clienta[] = [];

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(async () => {
  for (const clienta of creadas.splice(0)) {
    await quitarCobrosYSuscripcionesDe(clienta);
    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  }
});

async function conCortesia(): Promise<{ clienta: Clienta; id: number }> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  creadas.push(clienta);
  return { clienta, id: (await crearCortesia(clienta)).id };
}

async function cuantasSuscripciones(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM "suscripciones"`);
  return Number(rows[0]?.["total"]);
}

describe("el down de la cortesía de las clientas sin la negativa de la tanda", () => {
  it("la negativa de la tanda está en blanco en este archivo: sin eso el test no prueba nada", () => {
    expect(Object.keys(tanda).sort()).toEqual(["comprobarQueLaTandaPuedeBajar", "existeLaColumna", "existeLaTabla"]);
  });

  it("con una cortesía que tiene un cobro se niega por su propia comprobación y no quita nada", async () => {
    const { clienta, id } = await conCortesia();
    await crearCobro(clienta, { suscripcion: id });
    const otra = await conCortesia();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await cuantasSuscripciones();

    await expect(CORTESIA.down(argumentos)).rejects.toThrow(
      "No se puede revertir la cortesía de las clientas: 1 cortesía tiene cobros. Revertir dejaría cobros sin su suscripción.",
    );

    expect(await cuantasSuscripciones()).toBe(antes);
    expect((await payload.findByID({ collection: "suscripciones", id: otra.id, overrideAccess: true, depth: 0 })).medio).toBe("cortesia");
  });

  it("una cortesía con otro motivo no es la de la migración: no la quita", async () => {
    const otra = await crearClienta({ sinSuscripcion: true });
    creadas.push(otra);
    const deOtroMotivo = await crearCortesia(otra, { motivoDeCortesia: "Una demostración" });
    const sinMotivo = await crearClienta({ sinSuscripcion: true });
    creadas.push(sinMotivo);
    const sinNada = await payload.db.create({
      collection: "suscripciones",
      data: { clienta: sinMotivo.id, plan: "generico", periodicidad: "mensual", medio: "cortesia", estado: "activa", monto: 0, montoSinCupon: 0, referencia: "dddddddddddddddddddddddd" },
    });
    const { id } = await conCortesia();
    const argumentos = await argumentosDeMigracion(payload);

    await CORTESIA.down(argumentos);

    const quedan = (await payload.find({ collection: "suscripciones", limit: 100, depth: 0, overrideAccess: true })).docs.map((s) => s.id);
    expect(quedan).toEqual(expect.arrayContaining([deOtroMotivo.id, sinNada.id]));
    expect(quedan).not.toContain(id);
  });

  it("sin cobros quita las cortesías de la migración y deja la suscripción de pago", async () => {
    const { id } = await conCortesia();
    const paga = await crearClienta({ sinSuscripcion: true });
    creadas.push(paga);
    const pago = await crearSuscripcion(paga);
    const argumentos = await argumentosDeMigracion(payload);

    await CORTESIA.down(argumentos);

    const quedan = (await payload.find({ collection: "suscripciones", limit: 100, depth: 0, overrideAccess: true })).docs.map((s) => s.id);
    expect(quedan).toContain(pago.id);
    expect(quedan).not.toContain(id);
  });
});
