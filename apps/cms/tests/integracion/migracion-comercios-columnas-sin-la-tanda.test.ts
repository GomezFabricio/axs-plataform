import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de las columnas de comercios tiene dos barreras contra lo guardado: las negativas de la tanda
 * (`comprobarQueLaTandaPuedeBajar`, cuya primera es justamente `comprobarQueNadaUsaLasColumnasDeComercios`) y su propia llamada a esa
 * comprobación, que es la que la protege cuando la tanda no la corre. `migracion-comercios-columnas.test.ts` prueba las dos juntas; este
 * archivo deja la de la tanda en blanco para que se vea la propia (tarea 9 del molde de comercios, D24: sin él, quitar la llamada propia
 * no lo notaba ningún test), como `migracion-comercios-valores-sin-la-tanda.test.ts` hace con la de los valores.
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

const COLUMNAS = migracionDelTramo(migracionesEntre("_comercios_columnas", "_comercios_columnas"), "_comercios_columnas");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo, si admite nulos y su valor por defecto, y cada valor de cada tipo enumerado. */
async function esquema(): Promise<string> {
  const db = payload.db.drizzle;
  const { rows: columnas } = await db.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: valores } = await db.execute(sql`
    SELECT t.typname, e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    ORDER BY t.typname, e.enumsortorder`);
  return JSON.stringify({ columnas, valores });
}

describe("el down de las columnas de comercios sin las negativas de la tanda", () => {
  it("sin la tanda, la migración baja sola cuando nada la frena, y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await COLUMNAS.down(argumentos);
    let revertido: string;
    try {
      revertido = await esquema();
    } finally {
      await COLUMNAS.up(argumentos);
    }

    expect(revertido).not.toEqual(antes);
    expect(await esquema()).toEqual(antes);
  });

  it("con un producto sin marca se niega por su propia comprobación y deja el esquema como estaba", async () => {
    const clienta = await crearClienta();
    await crearSitio(clienta, { publicado: false, datos: { ...(await contenidoMinimoDeMarcaPersonal(clienta)), molde: "comercios", paleta: "lapacho" } });
    const producto = await crearProducto(clienta, { casa: null, genero: null, familia: null });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(COLUMNAS.down(argumentos)).rejects.toThrow(`No se puede revertir «${COLUMNAS.name}»: 1 producto no tiene marca`);
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
