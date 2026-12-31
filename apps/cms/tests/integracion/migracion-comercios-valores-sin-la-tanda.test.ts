import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los valores de comercios tiene dos barreras contra lo guardado: las negativas de la tanda
 * (`comprobarQueLaTandaPuedeBajar`) y la propia, que es la que protege los tipos cuando la tanda no la corre.
 * `migracion-comercios-valores.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea la propia: sin
 * ella, el `down()` fallaría a medias con un valor puesto, o bajaría solo cuando no hay nada que lo frene.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const VALORES = migracionDelTramo(migracionesEntre("_comercios_valores", "_comercios_valores"), "_comercios_valores");

const TIPOS = ["enum_sitios_molde", "enum__sitios_v_version_molde", "enum_altas_rubro", "enum_parametros_altas_rubros_abiertos", "enum_sitios_blocks_axs_rubros_rubros_rubro", "enum__sitios_v_blocks_axs_rubros_rubros_rubro", "enum_sitios_blocks_catalogo_grupos_de_filtros", "enum__sitios_v_blocks_catalogo_grupos_de_filtros"];

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function valoresDe(tipo: string): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = ${tipo} ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

async function losOchoTipos(): Promise<string[][]> {
  return Promise.all(TIPOS.map(valoresDe));
}

describe("el down de los valores de comercios sin las negativas de la tanda", () => {
  it("con un sitio del molde comercios se niega por su propia comprobación y deja los tipos como estaban", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'comercios' WHERE id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await losOchoTipos();
    try {
      await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «comercios» en «molde»");
      expect(await losOchoTipos()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'sabrina' WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("sin la tanda, la migración baja sola cuando nada usa sus valores, y vuelve a subir", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await losOchoTipos();

    await VALORES.down(argumentos);
    let revertido: string[][];
    try {
      revertido = await losOchoTipos();
    } finally {
      await VALORES.up(argumentos);
    }

    expect(revertido).toEqual(antes.map((valores) => valores.filter((valor) => valor !== "comercios" && valor !== "categoria")));
    expect(await losOchoTipos()).toEqual(antes);
  });
});
