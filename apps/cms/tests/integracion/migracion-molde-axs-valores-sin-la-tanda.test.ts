import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, bajarLasDeComercios, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre, subirLasDeComercios } from "../soporte/migraciones";

/**
 * El `down()` de la migración del molde y de las paletas de Axs tiene dos barreras contra lo guardado: las negativas de la tanda
 * (`comprobarQueLaTandaPuedeBajar`, que trae la suya primera) y la propia, que es la que protege los tipos cuando la tanda no la corre.
 * `migracion-molde-axs-valores.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea la propia:
 * sin ella, el `down()` fallaría a medias con un valor puesto, o bajaría solo cuando no hay nada que lo frene.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const AXS = migracionDelTramo(migracionesEntre("_molde_axs_valores", "_molde_axs_valores"), "_molde_axs_valores");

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

async function losCuatroTipos(): Promise<string[][]> {
  return Promise.all(["enum_sitios_molde", "enum_sitios_paleta", "enum__sitios_v_version_molde", "enum__sitios_v_version_paleta"].map(valoresDe));
}

describe("el down del molde y las paletas de Axs sin las negativas de la tanda", () => {
  it("con un sitio del molde axs se niega por su propia comprobación y deja los tipos como estaban", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'axs' WHERE id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await losCuatroTipos();
    try {
      await expect(AXS.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «axs» en «molde»");
      expect(await losCuatroTipos()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'sabrina' WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con un sitio con la paleta axsNoche se niega por su propia comprobación y deja los tipos como estaban", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET paleta = 'axsNoche' WHERE id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await losCuatroTipos();
    try {
      await expect(AXS.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «axsNoche» en «paleta»");
      expect(await losCuatroTipos()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET paleta = 'sabrinaRosa' WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("sin la tanda, la migración baja sola cuando nada usa sus valores, y vuelve a subir", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await losCuatroTipos();

    // Las de comercios bajan antes y suben después: su `comercios` está en el tipo del molde que esta rearma.
    await bajarLasDeComercios(argumentos);
    await AXS.down(argumentos);
    let revertido: string[][];
    try {
      revertido = await losCuatroTipos();
    } finally {
      await AXS.up(argumentos);
      await subirLasDeComercios(argumentos);
    }

    expect(revertido).toEqual([
      antes[0]!.filter((valor) => valor !== "axs" && valor !== "comercios"),
      antes[1]!.filter((valor) => !valor.startsWith("axs")),
      antes[2]!.filter((valor) => valor !== "axs" && valor !== "comercios"),
      antes[3]!.filter((valor) => !valor.startsWith("axs")),
    ]);
    expect(await losCuatroTipos()).toEqual(antes);
  });
});
