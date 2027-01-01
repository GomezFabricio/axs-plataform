import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { VARIANTES, type Molde } from "@axs/cms-client";
import { migrations } from "@/migrations";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261226_185037_decants_secciones_valores";
import { TABLAS_DE_LAS_SECCIONES_DE_DECANTS } from "@/migrations/20261226_185038_decants_secciones_bloques";
import { contenidoMinimoDeSitio, crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";
import { conLosTiposEnElMolde } from "../soporte/moldeSinTipo";

/**
 * Las dos migraciones de las secciones exclusivas del sitio de decants (tarea 11 del sitio de decants): la de valores suma
 * `decantsQueEs`, `decantsComoPedir` y `decantsCombos` al destino de una acción (`enum_accion_destino`), y la de bloques crea las
 * tablas de las tres secciones. Revertir la tanda baja primero la de bloques, cada una en su transacción. Las dos se niegan antes
 * de tocar nada si una fila usa un destino nuevo, y la de bloques también si hay alguna de las tres secciones guardada: así la
 * tanda no queda a medio revertir y no se borra lo que escribió el cliente (el patrón de D55 del proyecto 4). La última registrada es
 * la del molde y las paletas de decants (tarea 12): es la primera que baja y corre la negativa de los productos (D57 del molde de
 * perfumerías, ruling H2). Estas dos conservan su propia comprobación por si quedaron en lotes distintos.
 *
 * Los tests corren en orden sobre la base de este archivo: primero la tanda sin filas que la traben, después con ellas.
 */

const TRAMO = migracionesEntre("_decants_secciones_valores", "_decants_secciones_bloques");
const VALORES = migracionDelTramo(TRAMO, "_decants_secciones_valores");
const BLOQUES = migracionDelTramo(TRAMO, "_decants_secciones_bloques");
const SECCIONES_DEL_REDISENO = migracionDelTramo(migracionesEntre("_rediseno_secciones", "_rediseno_secciones"), "_rediseno_secciones");
/**
 * Los bloques de Axs (tareas 3 y 4 del sitio de Axs) suman ocho destinos que la de valores de decants suelta al rearmar el tipo: bajan
 * antes (la más nueva primero) y suben después. Las dos de comercios, que les suman un rubro y una columna a las tablas de los rubros de
 * Axs, y la de los textos de la maqueta de Axs, que les suma columnas a los planes y a «A medida», bajan antes que ellas y suben después.
 */
const BLOQUES_DE_AXS = migracionesEntre("_bloques_de_axs_1", "_axs_garantia_y_cierres");

const DESTINOS_NUEVOS = ["decantsQueEs", "decantsComoPedir", "decantsCombos"];
/** Los que suman los bloques de Axs: van antes de la pasarela, después de los de decants, en el orden de `TIPOS_DE_AXS`. */
const DESTINOS_DE_AXS = ["axsPortada", "axsRubros", "axsPanel", "axsPlanes", "axsAMedida", "axsLujo", "axsCierre", "axsLegales"];

/** Las tablas que crea la de bloques: las tres secciones, sus listas y sus versiones. */
const TABLAS_NUEVAS = /^_?sitios(_v)?_blocks_decants_/;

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

describe("las migraciones de las secciones exclusivas de decants", () => {
  it("son las dos que anteceden a las veinticinco últimas registradas (la del molde, la de la nota de la pasarela, la de los permisos de cobros, la de las listas de precios y los cupones, la de los parámetros de cobros, la de las suscripciones y los cobros, la de la cortesía de las clientas, la de los datos del pagador, la del link de los cobros, la de la resolución de las transferencias, la de los avisos que no salieron, la de los intentos de cancelar, las que siguen de cobros y del alta, y las cinco del rediseño), la de valores antes que la de bloques", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-33)).toEqual([
      "decants_secciones_valores",
      "decants_secciones_bloques",
      "decants_valores",
      "decants_pasarela_nota",
      "cobros_permisos_valores",
      "listas_y_cupones",
      "parametros_de_cobros",
      "suscripciones_y_cobros",
      "cortesia_de_las_clientas",
      "datos_del_pagador",
      "link_de_los_cobros",
      "resolucion_de_las_transferencias",
      "avisos_que_no_salieron",
      "intentos_de_cancelar",
      "diseno_empezado",
      "pedidos_de_arrepentimiento",
      "registro_contenido_borrado",
      "franja_del_debito_sin_autorizar",
      "credenciales_de_mercado_pago",
      "permisos_de_altas_valores",
      "parametros_de_altas",
      "coleccion_de_altas",
      "rediseno_productos",
      "rediseno_valores",
      "rediseno_portada",
      "rediseno_secciones",
      "rediseno_contador",
      "molde_axs_valores",
      "bloques_de_axs_1",
      "bloques_de_axs_2",
      "comercios_valores",
      "comercios_columnas",
      "axs_garantia_y_cierres",
    ]);
    expect(migrations.at(-32)?.name).toBe(BLOQUES.name);
  });

  it("la comprobación mira cada columna que usa el destino de una acción, también las de los tres bloques nuevos", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND udt_name = 'enum_accion_destino'`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase.length).toBeGreaterThan(30);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
    for (const { valores } of COLUMNAS_CON_VALORES_NUEVOS) expect(valores).toEqual(DESTINOS_NUEVOS);
  });

  it("la de bloques mira las tablas de las tres secciones y las de sus versiones, con las de sus listas", async () => {
    const enLaBase = (await tablas()).filter((tabla) => TABLAS_NUEVAS.test(tabla));

    expect([...TABLAS_DE_LAS_SECCIONES_DE_DECANTS].sort()).toEqual(enLaBase.filter((tabla) => /decants_(que_es|como_pedir|combos)$/.test(tabla)).sort());
    expect(TABLAS_DE_LAS_SECCIONES_DE_DECANTS).toHaveLength(6);
    // Más sus dos listas (los pasos y los combos), con sus versiones, y las dos de las medidas de «Qué es» que suma el rediseño (tarea 4).
    expect(enLaBase).toHaveLength(12);
  });

  it("sin filas que la traben, la tanda baja entera y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    // Las medidas de «Qué es» (tarea 4 del rediseño) cuelgan de la tabla de la sección: su migración baja antes y sube después. Los
    // bloques de Axs, las últimas registradas, bajan primero y suben últimas.
    for (const migracion of [...BLOQUES_DE_AXS].reverse()) await migracion.down(argumentos);
    await SECCIONES_DEL_REDISENO.down(argumentos);
    await BLOQUES.down(argumentos);
    await VALORES.down(argumentos);
    const revertido = { destinos: await destinos(), tablas: (await tablas()).filter((tabla) => TABLAS_NUEVAS.test(tabla)) };
    await VALORES.up(argumentos);
    await BLOQUES.up(argumentos);
    await SECCIONES_DEL_REDISENO.up(argumentos);
    for (const migracion of BLOQUES_DE_AXS) await migracion.up(argumentos);

    for (const destino of DESTINOS_NUEVOS) expect(revertido.destinos).not.toContain(destino);
    expect(revertido.destinos).toContain("productoEstrella");
    expect(revertido.destinos).toContain("sabrinaReels");
    expect(revertido.tablas).toEqual([]);
    expect(await destinos()).toEqual([...revertido.destinos.slice(0, -2), ...DESTINOS_NUEVOS, ...DESTINOS_DE_AXS, "pasarelaDeProductos", "productoEstrella"]);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir la tanda con una acción que lleva a «Cómo pedir» se niega sin cambiar nada, y la fila queda", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, {
      publicado: false,
      datos: { cabecera: { boton: { texto: "Cómo pedir", accion: { tipo: "seccion", destino: "decantsComoPedir" } } } },
    });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const MENSAJE =
      "No se pueden revertir las secciones de decants: la tabla «sitios» usa el valor «decantsComoPedir» en «cabecera_boton_accion_destino», que agregó esta migración. Cambiá esas filas a mano antes de revertir: la migración no borra nada.";

    try {
      await expect(BLOQUES.down(argumentos)).rejects.toThrow(MENSAJE);
      await expect(VALORES.down(argumentos)).rejects.toThrow(MENSAJE);

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT cabecera_boton_accion_destino::text AS destino FROM sitios WHERE id = ${sitio.id}`);
      expect(rows[0]).toEqual({ destino: "decantsComoPedir" });
    } finally {
      // Deja de trabar la tanda para el test que sigue.
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("también con la acción de una versión: la fila de las versiones alcanza", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_bandera_accion_destino = 'decantsCombos' WHERE parent_id = ${sitio.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(BLOQUES.down(argumentos)).rejects.toThrow("la tabla «_sitios_v» usa el valor «decantsCombos» en «version_bandera_accion_destino»");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con una sección de decants guardada, la de bloques se niega sin borrar nada y dice la tabla y cuántas", async () => {
    // Un «Qué es un decant» oculto en un borrador de Sabrina, con el molde de prueba ofreciéndolo: así ninguna fila usa un valor
    // nuevo y la que frena es la de las secciones.
    const clienta = await crearClienta();
    const base = await contenidoMinimoDeSitio(clienta);
    const queEs = { blockType: "decantsQueEs", variante: "definicion", visible: false, titulo: "Qué es un decant", explicacion: "Un poco de perfume en un frasquito." };
    const sitio = await conLosTiposEnElMolde("sabrina", { decantsQueEs: VARIANTES.decantsQueEs } as Molde["tipos"], () =>
      crearSitio(clienta, { publicado: false, datos: { secciones: [...(base["secciones"] as unknown[]), queEs] } }),
    );
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(BLOQUES.down(argumentos)).rejects.toThrow(
        "No se pueden revertir las secciones de decants: la tabla «sitios_blocks_decants_que_es» tiene 1 sección guardada. Quitala a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.",
      );

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM _sitios_v_blocks_decants_que_es`);
      expect(Number(rows[0]?.["total"])).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("con un producto cargado, la primera que baja se niega antes de tocar nada: un lote con todo el molde no queda a medio revertir", async () => {
    // La primera que baja es la última registrada (la del molde de decants); estas dos, que bajan después, también se niegan.
    const producto = await crearProducto(await crearClienta(), { nombre: "Ámbar Wadi" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const MENSAJE =
      "No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto. Pasalo a mano a otro lado o borralo antes de revertir: la migración no borra productos.";

    try {
      await expect(migrations.at(-6)!.down(argumentos)).rejects.toThrow(MENSAJE);
      // Y si quedaron en lotes distintos, la de bloques y la de valores, que bajan después, también se niegan.
      await expect(BLOQUES.down(argumentos)).rejects.toThrow(MENSAJE);
      await expect(VALORES.down(argumentos)).rejects.toThrow(MENSAJE);

      expect(await esquema()).toEqual(antes);
    } finally {
      await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
    }
  });
});
