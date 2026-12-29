import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearFilaDeAlta, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de la colección de altas tiene dos barreras contra lo guardado: las negativas de la tanda
 * (`comprobarQueLaTandaPuedeBajar`, que trae la suya primera) y la propia, que es la que protege las altas y los clientes en alta
 * cuando la tanda no la corre. `migracion-coleccion-de-altas.test.ts` prueba las dos juntas; este archivo deja la de la tanda en
 * blanco para que se vea la propia: sin ella, el `down()` soltaría la tabla con las altas adentro.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const COLECCION_DE_ALTAS = migracionDelTramo(migracionesEntre("_coleccion_de_altas", "_coleccion_de_altas"), "_coleccion_de_altas");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function existeLaTabla(tabla: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

describe("el down de la colección de altas sin las negativas de la tanda", () => {
  it("con una fila en altas se niega por su propia comprobación y deja la tabla como estaba", async () => {
    const alta = await crearFilaDeAlta({ correo: "ana@example.com" });
    const argumentos = await argumentosDeMigracion(payload);
    try {
      await expect(COLECCION_DE_ALTAS.down(argumentos)).rejects.toThrow("Hay altas guardadas: esta migración no se revierte.");
      expect(await existeLaTabla("altas")).toBe(true);
      expect((await payload.findByID({ collection: "altas", id: alta.id, overrideAccess: true, depth: 0 })).correo).toBe("ana@example.com");
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`DELETE FROM altas`));
    }
  });

  it("con un cliente en alta se niega por su propia comprobación y deja la columna como estaba", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await payload.update({ collection: "clientas", id: clienta.id, data: { enAlta: true }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    const argumentos = await argumentosDeMigracion(payload);
    try {
      await expect(COLECCION_DE_ALTAS.down(argumentos)).rejects.toThrow("Hay clientes en alta: esta migración no se revierte.");
      expect(await existeLaTabla("altas")).toBe(true);
      expect((await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true, depth: 0 })).enAlta).toBe(true);
    } finally {
      await limpiarSinTaparElFallo(() => payload.update({ collection: "clientas", id: clienta.id, data: { enAlta: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("sin la tanda, la migración baja sola cuando no hay nada guardado, y vuelve a subir", async () => {
    const argumentos = await argumentosDeMigracion(payload);

    await COLECCION_DE_ALTAS.down(argumentos);
    let existia: boolean;
    try {
      existia = await existeLaTabla("altas");
    } finally {
      await COLECCION_DE_ALTAS.up(argumentos);
    }

    expect(existia).toBe(false);
    expect(await existeLaTabla("altas")).toBe(true);
  });
});
