import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración que suma el texto del enlace de cada reel (tarea 13, D84): una columna en la sección de reels y en la
 * de sus versiones, y las filas que ya existían quedan con el texto que el sitio escribía hasta hoy («Ver en
 * Instagram»), así un sitio ya copiado no pierde el enlace de sus reels.
 */

const MIGRACION = migracionDelTramo(migracionesEntre("_textos_de_reels", "_textos_de_reels"), "_textos_de_reels");
const TABLAS = ["sitios_blocks_sabrina_reels", "_sitios_v_blocks_sabrina_reels"];

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function tablasConLaColumna(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'texto_del_enlace' AND table_name LIKE '%sabrina_reels' ORDER BY table_name`);
  return rows.map((fila) => String(fila["table_name"]));
}

/** Revierte la migración, corre `durante` y la deja aplicada aunque falle. */
async function conLaMigracionRevertida(durante: () => Promise<void>): Promise<void> {
  const argumentos = await argumentosDeMigracion(payload);
  await MIGRACION.down(argumentos);
  try {
    await durante();
  } finally {
    if ((await tablasConLaColumna()).length === 0) await MIGRACION.up(argumentos);
  }
}

describe("migración del texto del enlace de los reels", () => {
  it("agrega la columna a la sección y a sus versiones, y revertirla la saca", async () => {
    expect(await tablasConLaColumna()).toEqual([...TABLAS].sort());

    await conLaMigracionRevertida(async () => {
      expect(await tablasConLaColumna()).toEqual([]);
    });

    expect(await tablasConLaColumna()).toEqual([...TABLAS].sort());
  });

  it("las secciones de reels que ya existían quedan con «Ver en Instagram», también las de las versiones", async () => {
    await conLaMigracionRevertida(async () => {
      const db = payload.db.drizzle;
      const { rows: sitios } = await db.execute(sql`INSERT INTO sitios DEFAULT VALUES RETURNING id`);
      const { rows: versiones } = await db.execute(sql`INSERT INTO _sitios_v DEFAULT VALUES RETURNING id`);
      const sitio = Number(sitios[0]?.["id"]);
      const version = Number(versiones[0]?.["id"]);
      try {
        await db.execute(sql`INSERT INTO sitios_blocks_sabrina_reels (_order, _parent_id, _path, id) VALUES (1, ${sitio}, 'secciones', 'texto-de-prueba')`);
        await db.execute(sql`INSERT INTO _sitios_v_blocks_sabrina_reels (_order, _parent_id, _path) VALUES (1, ${version}, 'version.secciones')`);

        await MIGRACION.up(await argumentosDeMigracion(payload));

        const { rows: guardada } = await db.execute(sql`SELECT texto_del_enlace FROM sitios_blocks_sabrina_reels WHERE id = 'texto-de-prueba'`);
        const { rows: deLaVersion } = await db.execute(sql`SELECT texto_del_enlace FROM _sitios_v_blocks_sabrina_reels WHERE _parent_id = ${version}`);
        expect(guardada[0]?.["texto_del_enlace"]).toBe("Ver en Instagram");
        expect(deLaVersion[0]?.["texto_del_enlace"]).toBe("Ver en Instagram");
      } finally {
        await db.execute(sql`DELETE FROM sitios WHERE id = ${sitio}`);
        await db.execute(sql`DELETE FROM _sitios_v WHERE id = ${version}`);
      }
    });
  });
});
