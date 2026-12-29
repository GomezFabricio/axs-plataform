import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los parámetros del alta tiene dos barreras contra lo guardado: las negativas de la tanda
 * (`comprobarQueLaTandaPuedeBajar`, que trae la suya primera) y la propia, que es la que protege los valores cuando la tanda no la
 * corre. `migracion-parametros-de-altas.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea la
 * propia: sin ella, el `down()` soltaría las columnas con lo que Axs eligió adentro.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const PARAMETROS_DE_ALTAS = migracionDelTramo(migracionesEntre("_parametros_de_altas", "_parametros_de_altas"), "_parametros_de_altas");
const MENSAJE = "Los parámetros del alta cambiaron: esta migración no se revierte.";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function existeLaTabla(tabla: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

async function guardarComoSistema(altas: Record<string, unknown>): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { altas } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

describe("el down de los parámetros del alta sin las negativas de la tanda", () => {
  it("con un número cambiado se niega por su propia comprobación y deja las columnas como estaban", async () => {
    await guardarComoSistema({ consultasPorDireccionPorDia: 9 });
    const argumentos = await argumentosDeMigracion(payload);
    try {
      await expect(PARAMETROS_DE_ALTAS.down(argumentos)).rejects.toThrow(MENSAJE);
      expect(await existeLaTabla("parametros_altas_rubros_abiertos")).toBe(true);
      const { altas } = await payload.findGlobal({ slug: "parametros", overrideAccess: true });
      expect(altas.consultasPorDireccionPorDia).toBe(9);
    } finally {
      await limpiarSinTaparElFallo(() => guardarComoSistema({ consultasPorDireccionPorDia: 5 }));
    }
  });

  it("con un rubro cerrado se niega por su propia comprobación y deja la tabla como estaba", async () => {
    await guardarComoSistema({ rubrosAbiertos: ["perfumes"] });
    const argumentos = await argumentosDeMigracion(payload);
    try {
      await expect(PARAMETROS_DE_ALTAS.down(argumentos)).rejects.toThrow(MENSAJE);
      expect(await existeLaTabla("parametros_altas_rubros_abiertos")).toBe(true);
      const { altas } = await payload.findGlobal({ slug: "parametros", overrideAccess: true });
      expect(altas.rubrosAbiertos).toEqual(["perfumes"]);
    } finally {
      await limpiarSinTaparElFallo(() => guardarComoSistema({ rubrosAbiertos: ["marcaPersonal", "perfumes"] }));
    }
  });

  it("sin la tanda, la migración baja sola cuando todo tiene su valor inicial, y vuelve a subir", async () => {
    await guardarComoSistema({});
    const argumentos = await argumentosDeMigracion(payload);

    await PARAMETROS_DE_ALTAS.down(argumentos);
    let existia: boolean;
    try {
      existia = await existeLaTabla("parametros_altas_rubros_abiertos");
    } finally {
      await PARAMETROS_DE_ALTAS.up(argumentos);
    }

    expect(existia).toBe(false);
    expect(await existeLaTabla("parametros_altas_rubros_abiertos")).toBe(true);
    const { altas } = await payload.findGlobal({ slug: "parametros", overrideAccess: true });
    expect(altas.rubrosAbiertos).toEqual(["marcaPersonal", "perfumes"]);
  });
});
