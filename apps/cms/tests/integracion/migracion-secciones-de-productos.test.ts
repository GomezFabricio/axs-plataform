import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { VARIANTES, type Molde } from "@axs/cms-client";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261219_214626_perfumes_secciones_valores";
import { TABLAS_DE_LAS_SECCIONES } from "@/migrations/20261219_214627_perfumes_secciones_bloques";
import { migrations } from "@/migrations";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";
import { conLosTiposEnElMolde } from "../soporte/moldeSinTipo";

// Cada `down()` de la tanda corre todas sus negativas y cada test compara el esquema entero: con la suite completa en paralelo, los
// tests de este archivo pasaban los 30 segundos (lo anotó el cierre del proyecto de cobros). El tope de este archivo es más alto.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

/**
 * Las dos migraciones de las secciones de productos del molde de perfumes (tarea 4 del proyecto 4b): la de valores suma
 * `catalogo`, `destacados`, `promociones` y `local` al destino de una acción (`enum_accion_destino`), y la de bloques crea sus
 * tablas y las relaciones de los destacados. Revertir la tanda baja primero la de bloques, cada una en su transacción. Las dos
 * se niegan antes de tocar nada si una fila usa un destino nuevo, y la de bloques también si hay alguna sección de productos
 * guardada: así la tanda no queda a medio revertir y no se borra lo que cargó un cliente (el patrón de D55 del proyecto 4).
 *
 * Los tests corren en orden sobre la base de este archivo: primero la tanda sin filas que la traben, después con ellas.
 */

const TRAMO = migracionesEntre("_perfumes_secciones_valores", "_perfumes_secciones_bloques");
const VALORES = migracionDelTramo(TRAMO, "_perfumes_secciones_valores");
const BLOQUES = migracionDelTramo(TRAMO, "_perfumes_secciones_bloques");

/** Las tablas que crea la de bloques: las cuatro secciones, sus listas, sus versiones y las relaciones. */
const TABLAS_NUEVAS = /^_?sitios(_v)?_(blocks_(catalogo|destacados|promociones|local)|rels)/;

/**
 * Las dos de las secciones de lujo (tarea 6 del molde de perfumerías) vinieron después: sus tablas tienen columnas del destino de
 * una acción, así que la de valores de esta tanda no puede rearmar el tipo con ellas puestas. Bajan antes y suben después, y sus
 * tablas tampoco son «de antes» (la pasarela lleva `dbName`: `sitios_pasarela` y `_sitios_pasarela_v`). La de la paleta oscura de
 * Sabrina (tarea 15b del molde de marca personal) vino después de ellas: no toca estas tablas, pero la de valores de lujo rearma la
 * paleta sin su valor, así que baja antes y sube después. La de los campos de decants de los productos (tarea 1 del sitio de decants)
 * baja antes que las de perfumes, y la de la marca de las fotos (tarea 2), también, y la del género y la familia (tarea 4). La del
 * catálogo extendido (tarea 5) suma tablas y columnas al bloque de catálogo que la de bloques de esta tanda crea. Las dos de las
 * secciones exclusivas de decants (tarea 11) suman tres destinos y tres bloques con una columna del destino de una acción. La del
 * molde y las paletas de decants (tarea 12) suma el molde `decants` y dos paletas a los tipos de `sitios`. La de la nota de la
 * pasarela (tarea 17) suma una columna a las tablas de la pasarela que crea la de bloques de lujo. La de la foto del decant (tarea 1 del
 * rediseño de los sitios) suma una columna a `productos`. La de las variantes del rediseño (tarea 2) suma valores a los tipos de la
 * variante de las tablas que crean las de bloques de catálogo y de lujo. La de la portada con giro (tarea 3) suma columnas a las tablas
 * de la portada y una clave foránea a `productos`: es la última registrada, la primera que baja, pues corre la comprobación de toda
 * la tanda.
 */
const POSTERIORES = [
  ...migracionesEntre("_lujo_valores", "_lujo_bloques"),
  ...migracionesEntre("_paleta_oscura_de_sabrina", "_paleta_oscura_de_sabrina"),
  ...migracionesEntre("_decants_productos", "_axs_garantia_y_cierres"),
];
/** La de bloques de las secciones de lujo, la primera que baja de su tanda. */
const BLOQUES_DE_LUJO = migracionDelTramo(POSTERIORES, "_lujo_bloques");
const TABLAS_POSTERIORES = /^_?sitios(_v)?_blocks_(producto_estrella|decants_)|^_?sitios_pasarela/;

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

describe("las migraciones de las secciones de productos", () => {
  it("la comprobación mira cada columna de las tablas de antes que usa el destino de una acción", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name = 'enum_accion_destino'`);
    const enLaBase = rows
      .filter((fila) => !TABLAS_NUEVAS.test(String(fila["table_name"])) && !TABLAS_POSTERIORES.test(String(fila["table_name"])))
      .map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`)
      .sort();

    expect(enLaBase.length).toBeGreaterThan(0);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
  });

  it("la de bloques mira las tablas de las cuatro secciones y las de sus versiones", async () => {
    const enLaBase = (await tablas()).filter((tabla) => /^_?sitios(_v)?_blocks_(catalogo|destacados|promociones|local)$/.test(tabla));

    expect([...TABLAS_DE_LAS_SECCIONES].sort()).toEqual(enLaBase.sort());
    expect(enLaBase).toHaveLength(8);
  });

  it("sin filas que la traben, la tanda baja entera y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    for (const posterior of [...POSTERIORES].reverse()) await posterior.down(argumentos);
    await BLOQUES.down(argumentos);
    await VALORES.down(argumentos);
    const destinosRevertidos = await destinos();
    const tablasRevertidas = (await tablas()).filter((tabla) => TABLAS_NUEVAS.test(tabla));
    await VALORES.up(argumentos);
    await BLOQUES.up(argumentos);
    for (const posterior of POSTERIORES) await posterior.up(argumentos);

    expect(destinosRevertidos).not.toContain("catalogo");
    expect(destinosRevertidos).not.toContain("local");
    expect(destinosRevertidos).toContain("contenidos");
    expect(tablasRevertidas).toEqual([]);
    expect(await esquema()).toEqual(antes);
  });

  it("revertir la tanda con una acción que lleva a «catalogo» se niega sin cambiar nada", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, {
      publicado: false,
      datos: { cabecera: { boton: { texto: "Ver perfumes", accion: { tipo: "seccion", destino: "catalogo" } } } },
    });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await expect(BLOQUES.down(argumentos)).rejects.toThrow(
      "No se pueden revertir las secciones de productos: la tabla «sitios» usa el valor «catalogo» en «cabecera_boton_accion_destino», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no borra nada.",
    );
    await expect(VALORES.down(argumentos)).rejects.toThrow("la tabla «sitios» usa el valor «catalogo» en «cabecera_boton_accion_destino»");

    expect(await esquema()).toEqual(antes);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT cabecera_boton_accion_destino::text AS destino FROM sitios WHERE id = ${sitio.id}`);
    expect(rows[0]).toEqual({ destino: "catalogo" });
    // La fila deja de trabar la tanda para el test que sigue.
    await payload.db.drizzle.execute(sql`UPDATE sitios SET cabecera_boton_accion_destino = NULL WHERE id = ${sitio.id}`);
    await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_cabecera_boton_accion_destino = NULL WHERE parent_id = ${sitio.id}`);
  });

  it("con una sección de productos guardada, la de bloques se niega sin borrar nada", async () => {
    const clienta = await crearClienta();
    const base = await contenidoMinimoDeMarcaPersonal(clienta);
    const local = {
      blockType: "local",
      variante: "datos",
      visible: true,
      titulo: "Dónde estamos",
      direccion: "Centro de Formosa",
      horarios: [{ dias: "Lunes a viernes", horas: "9 a 21" }],
      boton: { texto: "Cómo llegar", accion: { tipo: "enlace", url: "https://example.com/mapa" } },
    };
    const sitio = await conLosTiposEnElMolde("perfumes", { local: VARIANTES.local } as Molde["tipos"], () =>
      crearSitio(clienta, {
        publicado: false,
        datos: { ...base, molde: "perfumes", paleta: "azahar", secciones: [...(base["secciones"] as unknown[]), local] },
      }),
    );
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(BLOQUES.down(argumentos)).rejects.toThrow(
        "No se pueden revertir las secciones de productos: la tabla «sitios_blocks_local» tiene 1 sección guardada. Quitala a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.",
      );

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM _sitios_v_blocks_local`);
      expect(Number(rows[0]?.["total"])).toBeGreaterThan(0);
    } finally {
      // Deja de trabar la tanda para el test que sigue: desde D91 del molde de marca personal cada una corre todas las negativas.
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("las del molde de perfumes están registradas en este orden y las del contador del rediseño, del molde de Axs y de los dos bloques de Axs son las cuatro últimas, la de los rubros, los planes y los legales la primera que baja", () => {
    const desde = migrations.findIndex((migracion) => migracion.name.endsWith("_perfumes_valores"));

    expect(migrations.slice(desde).map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""))).toEqual([
      "perfumes_valores",
      "perfumes_lugares",
      "productos_permisos_valores",
      "productos_permisos_datos",
      "productos",
      "precio_promocional",
      "perfumes_secciones_valores",
      "perfumes_secciones_bloques",
      "lujo_valores",
      "lujo_bloques",
      "paleta_oscura_de_sabrina",
      "decants_productos",
      "decants_medios",
      "decants_genero_y_familia",
      "decants_catalogo",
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
    // La última registrada es la primera que baja: es la que se niega con un producto cargado (el test de abajo). Desde la tarea 3 del
    // rediseño de los sitios es la de la portada con giro; la de las variantes (tarea 2), la de la foto del decant (tarea 1), la de la nota de la pasarela (tarea 17 del sitio de decants), la del molde y
    // las paletas, la de los bloques de las secciones exclusivas y la de sus valores, la del catálogo extendido, la del género y la familia, la de la marca de las fotos, la de los campos de decants de los productos, la de
    // la paleta oscura de Sabrina, la de bloques de lujo y la de las secciones de productos conservan su comprobación por si quedaron
    // en lotes distintos.
    expect(migrations.at(-1)?.name).toBe(POSTERIORES.at(-1)?.name);
    expect(migrations.at(-15)?.name.endsWith("_credenciales_de_mercado_pago")).toBe(true);
    expect(migrations.at(-14)?.name.endsWith("_permisos_de_altas_valores")).toBe(true);
    expect(migrations.at(-13)?.name.endsWith("_parametros_de_altas")).toBe(true);
    expect(migrations.at(-12)?.name.endsWith("_coleccion_de_altas")).toBe(true);
    expect(migrations.at(-7)?.name.endsWith("_rediseno_contador")).toBe(true);
    expect(migrations.at(-5)?.name.endsWith("_bloques_de_axs_1")).toBe(true);
    expect(migrations.at(-4)?.name.endsWith("_bloques_de_axs_2")).toBe(true);
    expect(migrations.at(-6)?.name.endsWith("_molde_axs_valores")).toBe(true);
  });

  it("con un producto cargado, la primera que baja se niega antes de tocar nada: un lote con todo el molde no queda a medio revertir", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const MENSAJE =
      "No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto. Pasalo a mano a otro lado o borralo antes de revertir: la migración no borra productos.";

    try {
      await expect(migrations.at(-1)!.down(argumentos)).rejects.toThrow(MENSAJE);
      // Y si quedaron en lotes distintos, la primera que baja de cada uno también se niega: la de bloques de lujo y la de bloques
      // de esta tanda.
      await expect(BLOQUES_DE_LUJO.down(argumentos)).rejects.toThrow(MENSAJE);
      await expect(BLOQUES.down(argumentos)).rejects.toThrow(MENSAJE);

      expect(await esquema()).toEqual(antes);
    } finally {
      await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
    }
  });
});
