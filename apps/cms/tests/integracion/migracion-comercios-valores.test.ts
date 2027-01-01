import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261231_060619_comercios_valores";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los valores del molde de comercios (tarea 1 del molde de comercios, diseño 5.8): suma `comercios` al molde de un sitio
 * y de sus versiones, al rubro de un alta, a los rubros abiertos y al rubro de la sección de rubros de Axs (y de sus versiones), y
 * `categoria` a los grupos de filtros del catálogo (y de sus versiones). Postgres no quita un valor de un tipo enumerado: `down()` rearma
 * cada tipo sin ellos, y eso no se puede hacer si una fila los usa. Por eso se niega antes de tocar nada y dice qué tabla y qué valor
 * (el patrón de D55 del proyecto 4). Su negativa va en la tanda (`lib/tandaDeMigraciones.ts`), después de la de las columnas de
 * comercios, y `migracion-comercios-valores-sin-la-tanda.test.ts` prueba la propia sin la tanda.
 *
 * Los tests corren en orden sobre la base de este archivo: primero la migración sin filas que la traben, después con ellas.
 */

const VALORES = migracionDelTramo(migracionesEntre("_comercios_valores", "_comercios_valores"), "_comercios_valores");
const NOMBRE = VALORES.name;

/** Los ocho tipos que suman un valor, con los valores que tenían antes de esta migración. */
const TIPOS_DE_ANTES: Readonly<Record<string, readonly string[]>> = {
  enum_sitios_molde: ["sabrina", "marcaPersonal", "perfumes", "casaBenitez", "decants", "axs"],
  enum__sitios_v_version_molde: ["sabrina", "marcaPersonal", "perfumes", "casaBenitez", "decants", "axs"],
  enum_altas_rubro: ["marcaPersonal", "perfumes"],
  enum_parametros_altas_rubros_abiertos: ["marcaPersonal", "perfumes"],
  enum_sitios_blocks_axs_rubros_rubros_rubro: ["marcaPersonal", "perfumes"],
  enum__sitios_v_blocks_axs_rubros_rubros_rubro: ["marcaPersonal", "perfumes"],
  enum_sitios_blocks_catalogo_grupos_de_filtros: ["genero", "familia", "casa", "momento", "estacion"],
  enum__sitios_v_blocks_catalogo_grupos_de_filtros: ["genero", "familia", "casa", "momento", "estacion"],
};

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo y cada valor de cada tipo enumerado. */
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

async function valoresDe(tipo: string): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = ${tipo} ORDER BY e.enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

async function losOchoTipos(): Promise<Record<string, string[]>> {
  const tipos: Record<string, string[]> = {};
  for (const tipo of Object.keys(TIPOS_DE_ANTES)) tipos[tipo] = await valoresDe(tipo);
  return tipos;
}

function mensaje(tabla: string, valor: string, columna: string): string {
  return `No se puede revertir «${NOMBRE}»: la tabla «${tabla}» usa el valor «${valor}» en «${columna}». Cambiá esas filas a mano antes de revertir: la migración no borra nada.`;
}

/**
 * Un borrador de comercios con un catálogo que filtra por esos grupos, pasado a mano a perfumes (en el sitio y en sus versiones): así
 * la única fila con un valor nuevo es la del grupo, y el molde `comercios` no habla antes.
 */
async function sitioConCatalogo(grupos: readonly string[]) {
  const clienta = await crearClienta();
  const base = await contenidoMinimoDeMarcaPersonal(clienta);
  const [portada] = base["secciones"] as unknown[];
  const catalogo = { blockType: "catalogo", variante: "grilla", visible: false, titulo: "Lo que hay", gruposDeFiltros: grupos };
  const sitio = await crearSitio(clienta, { publicado: false, datos: { ...base, molde: "comercios", paleta: "lapacho", secciones: [portada, catalogo] } });
  await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'perfumes' WHERE id = ${sitio.id}`);
  await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_molde = 'perfumes' WHERE parent_id = ${sitio.id}`);
  return sitio;
}

describe("la migración de los valores del molde de comercios", () => {
  it("va después de la de los rubros, los planes y los legales de Axs", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-4)).toEqual(["bloques_de_axs_2", "comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-3)?.name).toBe(NOMBRE);
    expect(NOMBRE > migrations.at(-4)!.name).toBe(true);
  });

  it("la comprobación mira cada columna que usa un valor nuevo", async () => {
    const tipos = Object.keys(TIPOS_DE_ANTES);
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name IN (${sql.join(tipos.map((tipo) => sql`${tipo}`), sql`, `)})`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase).toHaveLength(8);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
    for (const { tabla, valores } of COLUMNAS_CON_VALORES_NUEVOS) {
      expect(valores, tabla).toEqual(tabla.includes("grupos_de_filtros") ? ["categoria"] : ["comercios"]);
    }
  });

  it("sube con cada valor al final de su tipo", async () => {
    const tipos = await losOchoTipos();

    for (const [tipo, antes] of Object.entries(TIPOS_DE_ANTES)) {
      expect(tipos[tipo], tipo).toEqual([...antes, tipo.includes("grupos_de_filtros") ? "categoria" : "comercios"]);
    }
  });

  it("sin filas que los usen, baja y vuelve a subir con el mismo esquema", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await VALORES.down(argumentos);
    let revertido: Record<string, string[]>;
    try {
      revertido = await losOchoTipos();
    } finally {
      await VALORES.up(argumentos);
    }

    expect(revertido).toEqual(TIPOS_DE_ANTES);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con un sitio de molde comercios se niega sin cambiar nada", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'comercios' WHERE id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(VALORES.down(argumentos)).rejects.toThrow(mensaje("sitios", "comercios", "molde"));

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT molde::text AS molde FROM sitios WHERE id = ${sitio.id}`);
      expect(rows[0]).toEqual({ molde: "comercios" });
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'sabrina' WHERE id = ${sitio.id}`));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("revertir con un catálogo que filtra por categoría se niega sin cambiar nada", async () => {
    const sitio = await sitioConCatalogo(["categoria", "casa"]);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(VALORES.down(argumentos)).rejects.toThrow(mensaje("sitios_blocks_catalogo_grupos_de_filtros", "categoria", "value"));
      // Sin el de la tabla principal, el de las versiones alcanza.
      await payload.db.drizzle.execute(sql`DELETE FROM sitios_blocks_catalogo_grupos_de_filtros WHERE value::text = 'categoria'`);
      await expect(VALORES.down(argumentos)).rejects.toThrow(mensaje("_sitios_v_blocks_catalogo_grupos_de_filtros", "categoria", "value"));

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("revertir con comercios entre los rubros abiertos se niega sin cambiar nada", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    await payload.updateGlobal({ slug: "parametros", data: { altas: { rubrosAbiertos: ["marcaPersonal", "comercios"] } } as never, overrideAccess: true });

    try {
      await expect(VALORES.down(argumentos)).rejects.toThrow(mensaje("parametros_altas_rubros_abiertos", "comercios", "value"));

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() =>
        payload.updateGlobal({ slug: "parametros", data: { altas: { rubrosAbiertos: ["marcaPersonal", "perfumes"] } } as never, overrideAccess: true }),
      );
    }
  });
});
