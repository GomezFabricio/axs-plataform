import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { COLUMNAS_CON_VALORES_NUEVOS, TABLAS_DE_LAS_SECCIONES_DE_AXS } from "@/migrations/20261229_214028_bloques_de_axs_1";
import { crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, bajarLasUltimas, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre, subirLasUltimas } from "../soporte/migraciones";

/**
 * La migración de los bloques de Axs (tarea 3 del sitio de Axs): crea las tablas de la portada, el panel, «A medida», el lujo y el
 * cierre, con sus versiones y sus listas, y suma `axsPortada`, `axsPanel`, `axsAMedida`, `axsLujo` y `axsCierre` al destino de una
 * acción (`enum_accion_destino`). Es la última registrada, así que es la primera que baja. Antes de tocar nada se niega si alguna de
 * las cinco secciones está guardada (soltar sus tablas borraría lo que Axs escribió en su vidriera) o si una acción lleva a una de
 * ellas (Postgres no quita un valor de un tipo enumerado: `down()` rearma el tipo, y eso no se puede con un valor puesto): el patrón
 * de D55 del proyecto 4 y D43 del sitio de Axs. Su negativa va primera en la tanda (`lib/tandaDeMigraciones.ts`, D62 y D64), y
 * `migracion-bloques-de-axs-1-sin-la-tanda.test.ts` prueba la propia sin la tanda.
 *
 * Los tests corren en orden sobre la base de este archivo: primero la migración sin filas que la traben, después con ellas.
 */

const MIGRACION = migracionDelTramo(migracionesEntre("_bloques_de_axs_1", "_bloques_de_axs_1"), "_bloques_de_axs_1");
const NOMBRE = MIGRACION.name;
/** La de los rubros, los planes y los legales (tarea 4): va después y baja antes. Agrega tres valores al mismo tipo, así que baja y sube con esta. */
const SIGUIENTE = migracionDelTramo(migracionesEntre("_bloques_de_axs_2", "_bloques_de_axs_2"), "_bloques_de_axs_2");

const DESTINOS_NUEVOS = ["axsPortada", "axsPanel", "axsAMedida", "axsLujo", "axsCierre"];

/** Las tablas que crea la migración: las cinco secciones, sus listas y sus versiones (no las de los rubros, los planes y los legales, de la siguiente). */
const TABLAS_NUEVAS = /^_?sitios(_v)?_blocks_axs_(portada|panel|a_medida|lujo|cierre)/;

/** Cada sección con la tabla de su bloque. */
const TABLA_DE = {
  axsPortada: "sitios_blocks_axs_portada",
  axsPanel: "sitios_blocks_axs_panel",
  axsAMedida: "sitios_blocks_axs_a_medida",
  axsLujo: "sitios_blocks_axs_lujo",
  axsCierre: "sitios_blocks_axs_cierre",
} as const;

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

async function destinos(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'enum_accion_destino' ORDER BY e.enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

async function tablas(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`);
  return rows.map((fila) => String(fila["table_name"]));
}

function mensajeDeLasSecciones(tabla: string, cuantas: number): string {
  const guardadas = cuantas === 1 ? "tiene 1 sección guardada. Quitala" : `tiene ${cuantas} secciones guardadas. Quitalas`;
  return `No se pueden revertir las secciones de Axs: la tabla «${tabla}» ${guardadas} a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.`;
}

/** Un borrador del molde axs con la sección de ese tipo, oculta (un borrador puede quedar a medias). */
async function sitioConLaSeccion(tipo: keyof typeof TABLA_DE, variante: string) {
  const clienta = await crearClienta();
  const seccion = { blockType: tipo, variante, visible: false };
  return crearSitio(clienta, { publicado: false, datos: { molde: "axs", paleta: "axsDia", secciones: [seccion] } });
}

const VARIANTE_DE = { axsPortada: "muestrario", axsPanel: "celulares", axsAMedida: "encargo", axsLujo: "grabacion", axsCierre: "llamado" } as const;

describe("la migración de los bloques de Axs", () => {
  it("va después de la del molde y las paletas de Axs y antes de la de los rubros, los planes y los legales, que baja antes", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-6)).toEqual(["molde_axs_valores", "bloques_de_axs_1", "bloques_de_axs_2", "comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-5)?.name).toBe(NOMBRE);
    expect(migrations.at(-4)?.name).toBe(SIGUIENTE.name);
    expect(NOMBRE > migrations.at(-6)!.name).toBe(true);
  });

  it("la comprobación de los valores mira cada columna que usa el destino de una acción, con los cinco que suma", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND udt_name = 'enum_accion_destino'`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase.length).toBeGreaterThan(30);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
    for (const { valores } of COLUMNAS_CON_VALORES_NUEVOS) expect(valores).toEqual(DESTINOS_NUEVOS);
  });

  it("la de las secciones mira las diez tablas de las cinco secciones y de sus versiones, que son las de la base", async () => {
    const enLaBase = (await tablas()).filter((tabla) => TABLAS_NUEVAS.test(tabla));

    expect([...TABLAS_DE_LAS_SECCIONES_DE_AXS].sort()).toEqual(enLaBase.filter((tabla) => /axs_(portada|panel|a_medida|lujo|cierre)$/.test(tabla)).sort());
    expect(TABLAS_DE_LAS_SECCIONES_DE_AXS).toHaveLength(10);
    // Más las listas de adentro (las capturas del panel, y los puntos y los ejemplos de «A medida»), con sus versiones.
    expect(enLaBase).toHaveLength(16);
  });

  it("sube con los cinco destinos antes de la pasarela de productos, en el orden de las claves del catálogo (con los tres de la tarea 4 en sus lugares)", async () => {
    const valores = await destinos();

    // Los cinco, en su orden relativo, y todos antes de la pasarela; los tres de la siguiente migración se intercalan donde pide DP2.
    expect(valores.filter((valor) => DESTINOS_NUEVOS.includes(valor))).toEqual(DESTINOS_NUEVOS);
    expect(valores.slice(-10)).toEqual(["axsPortada", "axsRubros", "axsPanel", "axsPlanes", "axsAMedida", "axsLujo", "axsCierre", "axsLegales", "pasarelaDeProductos", "productoEstrella"]);
  });

  it("la migración sube, baja y vuelve a subir: sin filas que la traben, el esquema queda igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    // La siguiente baja primero y sube al final: las dos rearman y completan el mismo tipo, y una sola que subiera sola lo dejaría sin los de la otra.
    // Las de comercios, antes todavía: suman un rubro y una columna a las tablas de los rubros, que la siguiente suelta.
    await bajarLasUltimas(argumentos);
    await SIGUIENTE.down(argumentos);
    await MIGRACION.down(argumentos);
    const revertido = { destinos: await destinos(), tablas: (await tablas()).filter((tabla) => TABLAS_NUEVAS.test(tabla)) };
    await MIGRACION.up(argumentos);
    await SIGUIENTE.up(argumentos);
    await subirLasUltimas(argumentos);

    for (const destino of DESTINOS_NUEVOS) expect(revertido.destinos).not.toContain(destino);
    expect(revertido.destinos.slice(-3)).toEqual(["decantsCombos", "pasarelaDeProductos", "productoEstrella"]);
    expect(revertido.tablas).toEqual([]);
    expect(await esquema()).toEqual(antes);
  });

  it("revertirla con una acción que lleva a «Lujo» se niega sin cambiar nada, y la fila queda", async () => {
    const sitio = await crearSitio(await crearClienta(), {
      publicado: false,
      datos: { cabecera: { boton: { texto: "Ver el lujo", accion: { tipo: "seccion", destino: "axsLujo" } } } },
    });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(MIGRACION.down(argumentos)).rejects.toThrow(
        `No se puede revertir «${NOMBRE}»: la tabla «sitios» usa el valor «axsLujo» en «cabecera_boton_accion_destino». Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      );

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT cabecera_boton_accion_destino::text AS destino FROM sitios WHERE id = ${sitio.id}`);
      expect(rows[0]).toEqual({ destino: "axsLujo" });
    } finally {
      // Deja de trabar la migración para el test que sigue.
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("también con la acción de una versión: la fila de las versiones alcanza", async () => {
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_bandera_accion_destino = 'axsCierre' WHERE parent_id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(MIGRACION.down(argumentos)).rejects.toThrow("la tabla «_sitios_v» usa el valor «axsCierre» en «version_bandera_accion_destino»");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it.each(Object.entries(TABLA_DE) as Array<[keyof typeof TABLA_DE, string]>)(
    "revertirla con una fila real en una tabla de axs se niega sin cambiar nada: %s",
    async (tipo, tabla) => {
      const sitio = await sitioConLaSeccion(tipo, VARIANTE_DE[tipo]);
      const argumentos = await argumentosDeMigracion(payload);
      const antes = await esquema();

      try {
        await expect(MIGRACION.down(argumentos)).rejects.toThrow(mensajeDeLasSecciones(tabla, 1));

        expect(await esquema()).toEqual(antes);
        const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)} WHERE _parent_id = ${sitio.id}`);
        expect(Number(rows[0]?.["total"])).toBe(1);
        const versiones = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(`_${tabla}`.replace("_sitios_blocks", "_sitios_v_blocks"))}`);
        expect(Number(versiones.rows[0]?.["total"])).toBeGreaterThanOrEqual(1);
      } finally {
        await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
      }
    },
  );

  it("dice cuántas secciones hay, y con las de las versiones solas también se niega", async () => {
    const uno = await sitioConLaSeccion("axsCierre", "llamado");
    const otro = await sitioConLaSeccion("axsCierre", "llamado");
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(MIGRACION.down(argumentos)).rejects.toThrow(mensajeDeLasSecciones("sitios_blocks_axs_cierre", 2));

      // Sin las de la tabla principal, las de las versiones alcanzan.
      await payload.db.drizzle.execute(sql`DELETE FROM sitios_blocks_axs_cierre`);
      await expect(MIGRACION.down(argumentos)).rejects.toThrow(mensajeDeLasSecciones("_sitios_v_blocks_axs_cierre", 2));

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: uno.id, overrideAccess: true }));
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: otro.id, overrideAccess: true }));
    }
  });

  it("con un producto cargado, se niega por la tanda antes de tocar nada: un lote con todo el molde no queda a medio revertir", async () => {
    // La comprobación de los productos (D57 del molde de perfumerías) vive en la tanda, que corre primero.
    const producto = await crearProducto(await crearClienta(), { nombre: "Ámbar Wadi" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const MENSAJE =
      "No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto. Pasalo a mano a otro lado o borralo antes de revertir: la migración no borra productos.";

    try {
      await expect(MIGRACION.down(argumentos)).rejects.toThrow(MENSAJE);

      expect(await esquema()).toEqual(antes);
    } finally {
      await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
    }
  });
});
