import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los bloques de Axs tiene dos barreras contra lo guardado: las negativas de la tanda
 * (`comprobarQueLaTandaPuedeBajar`, que trae las suyas primeras) y las propias, que son las que protegen las tablas y el tipo cuando la
 * tanda no las corre. `migracion-bloques-de-axs-1.test.ts` prueba las dos juntas; este archivo deja las de la tanda en blanco para que
 * se vean las propias: sin ellas, el `down()` soltaría las tablas con las secciones adentro, o fallaría a medias con un valor puesto.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const AXS = migracionDelTramo(migracionesEntre("_bloques_de_axs_1", "_bloques_de_axs_1"), "_bloques_de_axs_1");
/** La de los rubros, los planes y los legales: va después y baja antes. Completa el mismo tipo del destino, así que baja y sube con esta. */
const SIGUIENTE = migracionDelTramo(migracionesEntre("_bloques_de_axs_2", "_bloques_de_axs_2"), "_bloques_de_axs_2");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function destinos(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_accion_destino' ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

async function lasTablasDeAxs(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name ~ '^_?sitios(_v)?_blocks_axs_(portada|panel|a_medida|lujo|cierre)' ORDER BY table_name`);
  return rows.map((fila) => String(fila["table_name"]));
}

describe("el down de los bloques de Axs sin las negativas de la tanda", () => {
  it("con una sección guardada se niega por su propia comprobación y deja las tablas y el tipo como estaban", async () => {
    const seccion = { blockType: "axsPanel", variante: "celulares", visible: false };
    const sitio = await crearSitio(await crearClienta(), { publicado: false, datos: { molde: "axs", paleta: "axsDia", secciones: [seccion] } });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = { destinos: await destinos(), tablas: await lasTablasDeAxs() };
    try {
      await expect(AXS.down(argumentos)).rejects.toThrow("la tabla «sitios_blocks_axs_panel» tiene 1 sección guardada");
      expect({ destinos: await destinos(), tablas: await lasTablasDeAxs() }).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con una acción que lleva a «A medida» se niega por su propia comprobación y deja las tablas y el tipo como estaban", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET bandera_accion_destino = 'axsAMedida' WHERE id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = { destinos: await destinos(), tablas: await lasTablasDeAxs() };
    try {
      await expect(AXS.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «axsAMedida» en «bandera_accion_destino»");
      expect({ destinos: await destinos(), tablas: await lasTablasDeAxs() }).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET bandera_accion_destino = NULL WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("sin la tanda, la migración baja sola cuando nada usa sus valores ni sus tablas, y vuelve a subir", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = { destinos: await destinos(), tablas: await lasTablasDeAxs() };

    await SIGUIENTE.down(argumentos);
    await AXS.down(argumentos);
    let revertido: { destinos: string[]; tablas: string[] };
    try {
      revertido = { destinos: await destinos(), tablas: await lasTablasDeAxs() };
    } finally {
      await AXS.up(argumentos);
      await SIGUIENTE.up(argumentos);
    }

    expect(revertido.tablas).toEqual([]);
    expect(revertido.destinos).toEqual(antes.destinos.filter((valor) => !valor.startsWith("axs")));
    expect({ destinos: await destinos(), tablas: await lasTablasDeAxs() }).toEqual(antes);
  });
});
