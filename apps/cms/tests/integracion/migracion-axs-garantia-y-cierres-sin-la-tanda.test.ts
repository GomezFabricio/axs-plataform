import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los textos de la maqueta de Axs tiene dos barreras contra lo guardado: las negativas de la tanda
 * (`comprobarQueLaTandaPuedeBajar`, cuya primera es justamente `comprobarQueNingunTextoDeLaMaquetaTengaDatos`) y su propia llamada a esa
 * comprobación, que es la que la protege cuando la tanda no la corre. `migracion-axs-garantia-y-cierres.test.ts` prueba las dos juntas;
 * este archivo deja la de la tanda en blanco para que se vea la propia, como `migracion-comercios-columnas-sin-la-tanda.test.ts`.
 *
 * Los tests corren en orden sobre la base de este archivo: primero sin filas que la traben, después con una.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const MAQUETA = migracionDelTramo(migracionesEntre("_axs_garantia_y_cierres", "_axs_garantia_y_cierres"), "_axs_garantia_y_cierres");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo, si admite nulos y su valor por defecto. */
async function esquema(): Promise<string> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  return JSON.stringify(rows);
}

describe("el down de los textos de la maqueta de Axs sin las negativas de la tanda", () => {
  it("sin la tanda, la migración baja sola cuando nada la frena, y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await MAQUETA.down(argumentos);
    let revertido: string;
    try {
      revertido = await esquema();
    } finally {
      await MAQUETA.up(argumentos);
    }

    expect(revertido).not.toEqual(antes);
    expect(await esquema()).toEqual(antes);
  });

  it("con el cierre de una página escrito se niega por su propia comprobación y deja el esquema como estaba", async () => {
    const planes = { blockType: "axsPlanes", variante: "dosPlanes", visible: false, cierre: { titulo: "Miralo antes de pagar." } };
    const sitio = await crearSitio(await crearClienta(), { publicado: false, datos: { molde: "axs", paleta: "axsDia", secciones: [planes] } });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(MAQUETA.down(argumentos)).rejects.toThrow(`No se puede revertir «${MAQUETA.name}»: 1 bloque tiene textos que se perderían`);
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });
});
