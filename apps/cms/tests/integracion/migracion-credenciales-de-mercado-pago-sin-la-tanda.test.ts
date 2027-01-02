import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { MENSAJE_DE_LAS_CREDENCIALES_GUARDADAS } from "@/migrations/20261228_235500_credenciales_de_mercado_pago";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de las credenciales de Mercado Pago tiene dos barreras contra lo guardado: las negativas de la tanda
 * (`comprobarQueLaTandaPuedeBajar`, que las trae primeras) y las propias, que son las que protegen la tabla y los tipos cuando la tanda no las
 * corre. `migracion-credenciales-de-mercado-pago.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vean
 * las propias: sin ellas, el `down()` soltaría la tabla con las credenciales o fallaría a medias con un valor puesto.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const CREDENCIALES = migracionDelTramo(migracionesEntre("_credenciales_de_mercado_pago", "_credenciales_de_mercado_pago"), "_credenciales_de_mercado_pago");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function cifradosGuardados(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM "credenciales_de_mercado_pago" WHERE "access_token_cifrado" IS NOT NULL`);
  return Number(rows[0]?.["total"] ?? 0);
}

async function valoresDelTipo(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_cambios_de_parametros_objeto' ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

describe("el down de las credenciales de Mercado Pago sin las negativas de la tanda", () => {
  it("con credenciales guardadas se niega por su propia comprobación y deja la tabla como estaba", async () => {
    await payload.db.drizzle.execute(sql`INSERT INTO "credenciales_de_mercado_pago" ("access_token_cifrado") VALUES ('v1.iv.etiqueta.datos')`);
    const argumentos = await argumentosDeMigracion(payload);
    try {
      await expect(CREDENCIALES.down(argumentos)).rejects.toThrow(MENSAJE_DE_LAS_CREDENCIALES_GUARDADAS);
      expect(await cifradosGuardados()).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`DELETE FROM "credenciales_de_mercado_pago"`));
    }
  });

  it("con una entrada de las credenciales en el registro se niega por su propia comprobación y deja el tipo como estaba", async () => {
    const entrada = await payload.db.create({
      collection: "cambios-de-parametros",
      data: { objeto: "credencialesDeMercadoPago", campo: "secretoDeAvisos", antes: null, despues: "…8e0a", porSistema: false, en: new Date().toISOString() },
    });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await valoresDelTipo();
    try {
      await expect(CREDENCIALES.down(argumentos)).rejects.toThrow("la tabla «cambios_de_parametros» tiene datos");
      expect(await valoresDelTipo()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cambios-de-parametros", where: { id: { equals: entrada.id } } }));
    }
  });
});
