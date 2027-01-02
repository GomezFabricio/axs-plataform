import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunTextoDeLaMaquetaTengaDatos } from "@/migrations/20270101_194202_axs_garantia_y_cierres";
import type { Sitio } from "@/payload-types";
import { crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los textos de la maqueta del sitio de Axs que no tenían campo (D3 del cierre del sitio de Axs): la garantía, el texto de
 * su enlace y la nota de los extras en los planes, y el cierre de la página en los planes y en «A medida», cada uno en el bloque y en sus
 * versiones, todos nulables. Es la última registrada, la primera que baja. `down()` se niega sin cambiar nada si algún bloque tiene uno de
 * esos textos escrito (soltar la columna lo perdería); vacío, en blanco o nulo no cuentan. Su negativa es la primera de la tanda
 * (`lib/tandaDeMigraciones.ts`).
 *
 * Los tests corren en orden sobre la base de este archivo: primero la migración sin filas que la traben, después con ellas.
 */

const MAQUETA = migracionDelTramo(migracionesEntre("_axs_garantia_y_cierres", "_axs_garantia_y_cierres"), "_axs_garantia_y_cierres");
const NOMBRE = MAQUETA.name;

const DEL_CIERRE = ["cierre_texto", "cierre_texto_del_boton", "cierre_texto_del_secundario", "cierre_titulo"];
const DE_LOS_PLANES = [...DEL_CIERRE, "textos_garantia", "textos_nota_de_los_extras", "textos_texto_del_enlace_de_la_garantia"].sort();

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

/** Las columnas que suma la migración, por tabla, con su tipo, si admiten nulos y su valor por defecto. */
async function columnasDeLaMaqueta(): Promise<Record<string, string[]>> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT table_name, column_name, udt_name, is_nullable, column_default FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN ('sitios_blocks_axs_planes', '_sitios_v_blocks_axs_planes', 'sitios_blocks_axs_a_medida', '_sitios_v_blocks_axs_a_medida')
      AND (column_name LIKE 'cierre\\_%' OR column_name IN ('textos_garantia', 'textos_texto_del_enlace_de_la_garantia', 'textos_nota_de_los_extras'))
    ORDER BY table_name, column_name`);
  const porTabla: Record<string, string[]> = {};
  for (const fila of rows) {
    const tabla = String(fila["table_name"]);
    expect(`${fila["udt_name"]} ${fila["is_nullable"]} ${fila["column_default"]}`, `${tabla}.${fila["column_name"]}`).toBe("varchar YES null");
    (porTabla[tabla] ??= []).push(String(fila["column_name"]));
  }
  return porTabla;
}

function mensaje(cuantos: string, tabla: string): string {
  return `No se puede revertir «${NOMBRE}»: ${cuantos} textos que se perderían (la garantía, la nota de los extras o el cierre de la página, en la tabla «${tabla}»). Vacialos a mano antes de revertir: la migración no borra nada.`;
}

/** Un sitio de Axs en borrador con esas secciones, guardadas en el bloque y en su versión. */
async function sitioConSecciones(secciones: Array<Record<string, unknown>>): Promise<Sitio> {
  return crearSitio(await crearClienta(), { publicado: false, datos: { molde: "axs", paleta: "axsDia", secciones } });
}

async function borrarSitio(sitio: Sitio): Promise<void> {
  await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
}

describe("la migración de los textos de la maqueta de Axs", () => {
  it("va después de las dos de comercios, y es la última registrada y la primera que baja", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-3)).toEqual(["comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-1)?.name).toBe(NOMBRE);
    expect(NOMBRE > migrations.at(-2)!.name).toBe(true);
  });

  it("sube con los tres textos de los planes y los cuatro del cierre, en el bloque y en sus versiones, todos texto nulable sin valor por defecto", async () => {
    expect(await columnasDeLaMaqueta()).toEqual({
      _sitios_v_blocks_axs_a_medida: DEL_CIERRE,
      _sitios_v_blocks_axs_planes: DE_LOS_PLANES,
      sitios_blocks_axs_a_medida: DEL_CIERRE,
      sitios_blocks_axs_planes: DE_LOS_PLANES,
    });
  });

  it("sin nada que lo frene, baja y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await MAQUETA.down(argumentos);
    let revertido: Record<string, string[]>;
    try {
      revertido = await columnasDeLaMaqueta();
    } finally {
      await MAQUETA.up(argumentos);
    }

    expect(revertido).toEqual({});
    expect(await esquema()).toEqual(antes);
  });

  it("un bloque guardado sin los textos los deja nulos, y nulos, vacíos o en blanco no frenan su negativa", async () => {
    // Con una sección de planes guardada la tanda no baja (la frena la de los bloques de Axs): acá se mira la negativa de esta sola.
    const sitio = await sitioConSecciones([
      { blockType: "axsPlanes", variante: "dosPlanes", visible: false, textos: { garantia: "", notaDeLosExtras: "   " } },
      { blockType: "axsAMedida", variante: "encargo", visible: false },
    ]);

    try {
      const { rows } = await payload.db.drizzle.execute(sql`SELECT cierre_titulo, textos_texto_del_enlace_de_la_garantia FROM sitios_blocks_axs_planes`);
      expect(rows).toEqual([{ cierre_titulo: null, textos_texto_del_enlace_de_la_garantia: null }]);
      const { rows: deAMedida } = await payload.db.drizzle.execute(sql`SELECT cierre_titulo, cierre_texto FROM sitios_blocks_axs_a_medida`);
      expect(deAMedida).toEqual([{ cierre_titulo: null, cierre_texto: null }]);

      await expect(comprobarQueNingunTextoDeLaMaquetaTengaDatos(payload.db.drizzle)).resolves.toBeUndefined();
    } finally {
      await borrarSitio(sitio);
    }
  });

  it("revertir con la garantía escrita se niega sin cambiar nada, y lo dice del bloque y de sus versiones", async () => {
    const sitio = await sitioConSecciones([{ blockType: "axsPlanes", variante: "dosPlanes", visible: false, textos: { garantia: "Tenés {plazo} para arrepentirte." } }]);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(MAQUETA.down(argumentos)).rejects.toThrow(mensaje("1 bloque tiene", "sitios_blocks_axs_planes"));
      // Sin el del bloque, el de las versiones alcanza.
      await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_axs_planes SET textos_garantia = NULL`);
      await expect(MAQUETA.down(argumentos)).rejects.toThrow(mensaje("1 bloque tiene", "_sitios_v_blocks_axs_planes"));

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT textos_garantia FROM _sitios_v_blocks_axs_planes`);
      expect(rows).toEqual([{ textos_garantia: "Tenés {plazo} para arrepentirte." }]);
    } finally {
      await borrarSitio(sitio);
    }
  });

  it("revertir con cualquiera de los otros textos escrito se niega, y con dos bloques dice cuántos", async () => {
    const sitio = await sitioConSecciones([{ blockType: "axsPlanes", variante: "dosPlanes", visible: false }]);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      for (const columna of DE_LOS_PLANES) {
        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_axs_planes SET ${sql.identifier(columna)} = 'Algo'`);
        await expect(MAQUETA.down(argumentos), columna).rejects.toThrow(mensaje("1 bloque tiene", "sitios_blocks_axs_planes"));
        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_axs_planes SET ${sql.identifier(columna)} = NULL`);
      }
      const otro = await sitioConSecciones([{ blockType: "axsPlanes", variante: "dosPlanes", visible: false }]);
      try {
        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_axs_planes SET cierre_titulo = 'Miralo antes de pagar.'`);
        await expect(MAQUETA.down(argumentos)).rejects.toThrow(mensaje("2 bloques tienen", "sitios_blocks_axs_planes"));
      } finally {
        await borrarSitio(otro);
      }

      expect(await esquema()).toEqual(antes);
    } finally {
      await borrarSitio(sitio);
    }
  });

  it("revertir con el cierre de «A medida» escrito se niega", async () => {
    const sitio = await sitioConSecciones([
      { blockType: "axsAMedida", variante: "encargo", visible: false, cierre: { titulo: "Contanos qué vendés." } },
    ]);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(MAQUETA.down(argumentos)).rejects.toThrow(mensaje("1 bloque tiene", "sitios_blocks_axs_a_medida"));
      await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_axs_a_medida SET cierre_titulo = NULL`);
      await expect(MAQUETA.down(argumentos)).rejects.toThrow(mensaje("1 bloque tiene", "_sitios_v_blocks_axs_a_medida"));

      expect(await esquema()).toEqual(antes);
    } finally {
      await borrarSitio(sitio);
    }
  });
});
