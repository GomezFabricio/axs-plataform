import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunCatalogoTengaElContadorCambiado } from "@/migrations/20261229_121654_rediseno_contador";
import { contenidoMinimoDeDecants, crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { Seccion } from "../soporte/guardadoDeSitios";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración del contador de la vitrina (ronda 1 de la tarea 10 del rediseño de los sitios): dos textos del catálogo,
 * `textos_contador` («Se ven {n} perfumes») y `textos_contador_de_uno` («Se ve 1 perfume»), en la tabla publicada y en la de las
 * versiones. `down()` los suelta con lo que tengan, así que se niega antes de tocar nada si un catálogo tiene uno distinto del de la
 * migración, y dice cuántos y de qué tabla. El texto de partida, el vacío y el nulo no cuentan: Postgres pone el de partida en toda
 * fila. Cuando se escribió era la última registrada, la primera que baja; hoy le sigue la del molde de Axs (tarea 2 del sitio de Axs), cuya
 * negativa va primera en la tanda y esta segunda.
 */

const CONTADOR = migracionDelTramo(migracionesEntre("_rediseno_contador", "_rediseno_contador"), "_rediseno_contador");
const NOMBRE = CONTADOR.name;
const CATALOGO = ["sitios_blocks_catalogo", "_sitios_v_blocks_catalogo"] as const;
const TEXTOS = [
  ["textos_contador", "Se ven {n} perfumes"],
  ["textos_contador_de_uno", "Se ve 1 perfume"],
] as const;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo, su valor por defecto y si admite nulo, y cada índice y clave foránea. */
async function esquema(): Promise<string> {
  const db = payload.db.drizzle;
  const { rows: columnas } = await db.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: indices } = await db.execute(sql`SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' ORDER BY indexname`);
  const { rows: claves } = await db.execute(sql`
    SELECT constraint_name, delete_rule FROM information_schema.referential_constraints WHERE constraint_schema = 'public' ORDER BY constraint_name`);
  return JSON.stringify({ columnas, indices, claves });
}

async function laColumna(tabla: string, columna: string): Promise<{ udt_name: string; column_default: string | null } | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT udt_name, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ${tabla} AND column_name = ${columna}`);
  return rows[0] as { udt_name: string; column_default: string | null } | undefined;
}

function mensaje(quienes: string): string {
  return `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (un texto del contador de la vitrina cambiado). Cambialos a mano antes de revertir: la migración no borra nada.`;
}

/** Un sitio de decants con un catálogo (y el perfume que pide), con su fila publicada y su fila de versión, como nació. Lo crea el sistema. */
async function sitioConCatalogo(): Promise<number> {
  const clienta = await crearClienta();
  await crearProducto(clienta);
  const base = await contenidoMinimoDeDecants(clienta);
  const secciones: Seccion[] = [
    ...(base["secciones"] as Seccion[]),
    {
      blockType: "catalogo",
      variante: "grilla",
      visible: true,
      titulo: "Los perfumes",
      accion: { tipo: "whatsapp", mensaje: null },
      mensajeDeConsulta: "Hola, ¿tienen {producto}?",
      textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada", consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" },
    },
  ];
  return (await crearSitio(clienta, { datos: { ...base, secciones } })).id;
}

/** Cambia una columna de la tabla de ese sitio (la publicada, o la de sus versiones). */
async function enLa(tabla: string, sitio: number, cambio: ReturnType<typeof sql>): Promise<void> {
  const donde = tabla.startsWith("_") ? sql`_parent_id IN (SELECT id FROM _sitios_v WHERE parent_id = ${sitio})` : sql`_parent_id = ${sitio}`;
  await payload.db.drizzle.execute(sql`UPDATE ${sql.identifier(tabla)} SET ${cambio} WHERE ${donde}`);
}

async function borrarSitio(id: number): Promise<void> {
  await limpiarSinTaparElFallo(async () => {
    for (const tabla of CATALOGO) {
      const textos = TEXTOS.map(([columna, texto]) => sql`${sql.identifier(columna)} = ${texto}`);
      await enLa(tabla, id, sql.join(textos, sql`, `));
    }
    await payload.delete({ collection: "sitios", id, overrideAccess: true });
  });
}

describe("la migración del contador de la vitrina", () => {
  it("va después de la de las secciones del rediseño y antes de la del molde de Axs y las de los bloques de Axs, las dos del molde de comercios y la de los textos de la maqueta de Axs, la última registrada y la primera que baja", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-8)).toEqual(["rediseno_secciones", "rediseno_contador", "molde_axs_valores", "bloques_de_axs_1", "bloques_de_axs_2", "comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-7)?.name).toBe(NOMBRE);
    expect(NOMBRE > migrations.at(-8)!.name).toBe(true);
    // Fechada en la junta con cobros y el alta (nota a D12): las cinco del rediseño van después de la última de cobros y del alta.
    expect(NOMBRE > migrations.find((migracion) => migracion.name.endsWith("_coleccion_de_altas"))!.name).toBe(true);
  });

  it("cada tabla del catálogo tiene los dos textos, con el de partida como valor por defecto", async () => {
    for (const tabla of CATALOGO) {
      for (const [columna, texto] of TEXTOS) {
        const definicion = await laColumna(tabla, columna);
        expect(definicion?.udt_name, `${tabla}.${columna}`).toBe("varchar");
        expect(definicion?.column_default, `${tabla}.${columna}`).toBe(`'${texto}'::character varying`);
      }
    }
  });

  it("revertir sin datos suelta las cuatro columnas, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await CONTADOR.down(argumentos);
    const revertido = await Promise.all(CATALOGO.flatMap((tabla) => TEXTOS.map(([columna]) => laColumna(tabla, columna))));
    await CONTADOR.up(argumentos);

    expect(revertido.filter((columna) => columna !== undefined)).toEqual([]);
    expect(await esquema()).toEqual(antes);
  });

  it("si las columnas ya no están, la negativa no mira nada y no falla", async () => {
    const argumentos = await argumentosDeMigracion(payload);

    await CONTADOR.down(argumentos);
    try {
      await expect(comprobarQueNingunCatalogoTengaElContadorCambiado(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await CONTADOR.up(argumentos);
    }
  });

  it("un catálogo como nació, con los textos de partida, no cuenta; vacío y nulo tampoco", async () => {
    const sitio = await sitioConCatalogo();
    const argumentos = await argumentosDeMigracion(payload);

    try {
      for (const tabla of CATALOGO) {
        const { rows } = await payload.db.drizzle.execute(sql`SELECT textos_contador, textos_contador_de_uno FROM ${sql.identifier(tabla)} LIMIT 1`);
        expect(rows[0], tabla).toEqual({ textos_contador: "Se ven {n} perfumes", textos_contador_de_uno: "Se ve 1 perfume" });
      }
      await expect(comprobarQueNingunCatalogoTengaElContadorCambiado(argumentos.db)).resolves.toBeUndefined();

      await enLa(CATALOGO[0], sitio, sql`textos_contador = '', textos_contador_de_uno = NULL`);
      await expect(comprobarQueNingunCatalogoTengaElContadorCambiado(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await borrarSitio(sitio);
    }
  });

  it.each(TEXTOS.map(([columna]) => columna))("revertir con el texto «%s» cambiado se niega, sin cambiar nada, y dice cuántos y de qué tabla", async (columna) => {
    const sitio = await sitioConCatalogo();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await enLa(CATALOGO[0], sitio, sql`${sql.identifier(columna)} = 'Hay {n} para probar'`);

      await expect(CONTADOR.down(argumentos)).rejects.toThrow(mensaje("1 catálogo de la tabla «sitios_blocks_catalogo» tiene"));
      expect(await esquema()).toEqual(antes);
    } finally {
      await borrarSitio(sitio);
    }
  });

  it("también mira la tabla de las versiones", async () => {
    const sitio = await sitioConCatalogo();
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await enLa(CATALOGO[1], sitio, sql`textos_contador_de_uno = 'Hay uno'`);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM _sitios_v_blocks_catalogo WHERE textos_contador_de_uno = 'Hay uno'`);
      const cuantos = Number(rows[0]?.["total"]);
      expect(cuantos).toBeGreaterThan(0);

      await expect(CONTADOR.down(argumentos)).rejects.toThrow(mensaje(`${cuantos} ${cuantos === 1 ? "catálogo" : "catálogos"} de la tabla «_sitios_v_blocks_catalogo» ${cuantos === 1 ? "tiene" : "tienen"}`));
    } finally {
      await borrarSitio(sitio);
    }
  });

  it("su negativa va en la tanda, después de la del molde de Axs: la migración anterior, al bajar, también se niega", async () => {
    const sitio = await sitioConCatalogo();
    const argumentos = await argumentosDeMigracion(payload);
    const ANTERIOR = migrations.at(-8)!;

    try {
      await enLa(CATALOGO[0], sitio, sql`textos_contador = 'Hay {n} para probar'`);

      await expect(ANTERIOR.down(argumentos)).rejects.toThrow(mensaje("1 catálogo de la tabla «sitios_blocks_catalogo» tiene"));
    } finally {
      await borrarSitio(sitio);
    }
  });
});
