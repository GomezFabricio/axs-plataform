import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunaSeccionTengaDatosDelRediseno } from "@/migrations/20261229_081710_rediseno_secciones";
import { contenidoMinimoDeDecants, crearClienta, crearProducto, crearSitio, subirMedio, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { Seccion } from "../soporte/guardadoDeSitios";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los campos de las cuatro secciones del rediseño (tarea 4 del rediseño de los sitios, DP13): once textos de la
 * vitrina y la ayuda del catálogo, la bajada y cinco textos de la pasarela, la lista de medidas de «Qué es un decant» y la foto de
 * los enlaces, cada cosa en la tabla publicada y en la de las versiones. `down()` las suelta con lo que tengan, así que se niega
 * antes de tocar nada si hay una medida, un enlace con foto, una ayuda o una bajada, o un texto distinto del de la migración, y dice
 * cuántos y de qué tabla. Los textos de partida no cuentan: Postgres los pone en toda fila (lo que aprendió la tarea 3). Es la última
 * registrada, la primera que baja, y su negativa va primera en la tanda.
 *
 * Los tests corren en orden sobre la base de este archivo: primero sin sitios, después con ellos.
 */

const SECCIONES = migracionDelTramo(migracionesEntre("_rediseno_secciones", "_rediseno_secciones"), "_rediseno_secciones");
const NOMBRE = SECCIONES.name;
/** Las últimas de la tanda, de la del molde de decants a esta (con las de cobros y del alta antes de las del rediseño), en el orden en que se aplican. */
const LAS_ULTIMAS = migracionesEntre("_decants_valores", "_rediseno_secciones");

const CATALOGO = ["sitios_blocks_catalogo", "_sitios_v_blocks_catalogo"] as const;
const PASARELA = ["sitios_pasarela", "_sitios_pasarela_v"] as const;
const ENLACES = ["sitios_blocks_enlaces", "_sitios_v_blocks_enlaces"] as const;
const MEDIDAS = ["sitios_blocks_decants_que_es_medidas", "_sitios_v_blocks_decants_que_es_medidas"] as const;

const TEXTOS_DEL_CATALOGO = [
  ["textos_ver_la_ficha", "Ver la ficha"],
  ["textos_presentacion", "Presentación"],
  ["textos_piramide", "Pirámide olfativa"],
  ["textos_botella_en_uso", "Botella en uso"],
  ["textos_salida_cuando", "lo primero que olés"],
  ["textos_corazon_cuando", "cuando se asienta"],
  ["textos_fondo_cuando", "lo que queda en la piel"],
  ["textos_fuente_de_la_piramide", "Pirámide según Fragrantica."],
  ["textos_botella_ayuda", "Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió."],
  ["textos_mensaje_que_se_abre", "Se abre WhatsApp con este mensaje:"],
  ["textos_etiqueta_leyenda", "Así va el número en la etiqueta de tu decant."],
] as const;
const TEXTOS_DE_LA_PASARELA = [
  ["textos_pausar", "Pausar el giro"],
  ["textos_seguir", "Seguir el giro"],
  ["textos_ver_el_giro", "Ver el giro"],
  ["textos_ver_la_ficha", "Ver la ficha"],
  ["textos_indice", "Perfumes de esta sección"],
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

async function laColumna(tabla: string, columna: string): Promise<{ udt_name: string; column_default: string | null; is_nullable: string } | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${tabla} AND column_name = ${columna}`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

async function existeLaTabla(tabla: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

function mensaje(quienes: string): string {
  return `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (las medidas de «Qué es un decant», la foto de los enlaces, la ayuda o un texto de la vitrina del catálogo, la bajada o un texto de la pasarela de giros). Cambialos a mano antes de revertir: la migración no borra nada.`;
}

/**
 * Un sitio de decants publicado con un catálogo, una pasarela, unos enlaces y «Qué es un decant»: cada sección con su fila publicada y
 * su fila de versión, como nacieron (los textos de partida, sin ayuda, sin bajada, sin medidas y sin foto). Lo crea el sistema.
 */
async function sitioConTodo(): Promise<number> {
  const clienta = await crearClienta();
  const productos = [await crearProducto(clienta), await crearProducto(clienta)];
  const base = await contenidoMinimoDeDecants(clienta);
  const consulta = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, ¿tienen {producto}?" };
  const secciones: Seccion[] = [
    ...(base["secciones"] as Seccion[]),
    {
      blockType: "catalogo",
      variante: "grilla",
      visible: true,
      titulo: "Los perfumes",
      ...consulta,
      textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada", consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" },
    },
    {
      blockType: "pasarelaDeProductos",
      variante: "escenario",
      visible: true,
      diapositivas: productos.map((producto, i) => ({ producto: producto.id, material: ["afnan-9pm", "rasasi-hawas-ice"][i] })),
      ...consulta,
      textos: { consultar: "Consultar", anterior: "Anterior", siguiente: "Siguiente" },
    },
    { blockType: "enlaces", variante: "lista", visible: true, enlaces: [{ texto: "WhatsApp", icono: "whatsapp-logo", accion: { tipo: "whatsapp", mensaje: null }, destacado: true }] },
  ];
  return (await crearSitio(clienta, { datos: { ...base, secciones } })).id;
}

/** Cambia una columna de la tabla de ese sitio (la publicada, o la de sus versiones). */
async function enLa(tabla: string, sitio: number, cambio: ReturnType<typeof sql>): Promise<void> {
  const donde = tabla.startsWith("_") ? sql`_parent_id IN (SELECT id FROM _sitios_v WHERE parent_id = ${sitio})` : sql`_parent_id = ${sitio}`;
  await payload.db.drizzle.execute(sql`UPDATE ${sql.identifier(tabla)} SET ${cambio} WHERE ${donde}`);
}

/** Una medida cargada en «Qué es» de ese sitio, en la tabla publicada o en la de las versiones. */
async function conUnaMedida(sitio: number, tabla: (typeof MEDIDAS)[number]): Promise<void> {
  if (tabla === MEDIDAS[0]) {
    await payload.db.drizzle.execute(sql`
      INSERT INTO sitios_blocks_decants_que_es_medidas (_order, _parent_id, id, cifra, rotulo)
      SELECT 1, id, 'medida-de-prueba', '5 ml', 'Decant' FROM sitios_blocks_decants_que_es WHERE _parent_id = ${sitio}`);
  } else {
    await payload.db.drizzle.execute(sql`
      INSERT INTO _sitios_v_blocks_decants_que_es_medidas (_order, _parent_id, cifra, rotulo)
      SELECT 1, id, '5 ml', 'Decant' FROM _sitios_v_blocks_decants_que_es WHERE _parent_id IN (SELECT id FROM _sitios_v WHERE parent_id = ${sitio})`);
  }
}

/** Deja lo de ese sitio como nació, en las dos tablas de cada sección. */
async function dejarComoNacio(sitio: number): Promise<void> {
  await limpiarSinTaparElFallo(async () => {
    for (const tabla of CATALOGO) {
      const textos = TEXTOS_DEL_CATALOGO.map(([columna, texto]) => sql`${sql.identifier(columna)} = ${texto}`);
      await enLa(tabla, sitio, sql`${sql.join(textos, sql`, `)}, ayuda_titulo = NULL, ayuda_texto = NULL, ayuda_boton = NULL`);
    }
    for (const tabla of PASARELA) {
      const textos = TEXTOS_DE_LA_PASARELA.map(([columna, texto]) => sql`${sql.identifier(columna)} = ${texto}`);
      await enLa(tabla, sitio, sql`${sql.join(textos, sql`, `)}, bajada = NULL`);
    }
    for (const tabla of ENLACES) await enLa(tabla, sitio, sql`imagen_id = NULL`);
    for (const tabla of MEDIDAS) await payload.db.drizzle.execute(sql`DELETE FROM ${sql.identifier(tabla)}`);
  });
}

async function borrarSitios(ids: readonly number[]): Promise<void> {
  await limpiarSinTaparElFallo(async () => {
    for (const id of ids) await payload.delete({ collection: "sitios", id, overrideAccess: true });
  });
}

describe("la migración de los campos de las secciones del rediseño", () => {
  it("va después de la de la portada y antes de la del contador de la vitrina", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-11)).toEqual(["rediseno_productos", "rediseno_valores", "rediseno_portada", "rediseno_secciones", "rediseno_contador", "molde_axs_valores", "bloques_de_axs_1", "bloques_de_axs_2", "comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-8)?.name).toBe(NOMBRE);
    expect(NOMBRE > migrations.at(-9)!.name).toBe(true);
  });

  it("cada tabla del catálogo tiene los once textos con el de partida y la ayuda vacía, y no hay leyenda de imagen ilustrativa", async () => {
    for (const tabla of CATALOGO) {
      for (const [columna, texto] of TEXTOS_DEL_CATALOGO) {
        expect(await laColumna(tabla, columna), `${tabla}.${columna}`).toMatchObject({ udt_name: "varchar", column_default: `'${texto}'::character varying`, is_nullable: "YES" });
      }
      for (const columna of ["ayuda_titulo", "ayuda_texto", "ayuda_boton"]) {
        expect(await laColumna(tabla, columna), `${tabla}.${columna}`).toMatchObject({ udt_name: "varchar", column_default: null, is_nullable: "YES" });
      }
      expect(await laColumna(tabla, "textos_leyenda_del_giro"), tabla).toBeUndefined();
    }
  });

  it("cada tabla de la pasarela tiene la bajada vacía y los cinco textos con el de partida", async () => {
    for (const tabla of PASARELA) {
      expect(await laColumna(tabla, "bajada"), `${tabla}.bajada`).toMatchObject({ udt_name: "varchar", column_default: null, is_nullable: "YES" });
      for (const [columna, texto] of TEXTOS_DE_LA_PASARELA) {
        expect(await laColumna(tabla, columna), `${tabla}.${columna}`).toMatchObject({ udt_name: "varchar", column_default: `'${texto}'::character varying`, is_nullable: "YES" });
      }
    }
  });

  it("las dos tablas de medidas cuelgan de «Qué es», con su orden, y borran con él; la foto de los enlaces va a medios y borra a null", async () => {
    for (const [tabla, padre] of [
      [MEDIDAS[0], "sitios_blocks_decants_que_es"],
      [MEDIDAS[1], "_sitios_v_blocks_decants_que_es"],
    ] as const) {
      for (const columna of ["_order", "_parent_id", "id", "cifra", "rotulo"]) expect(await laColumna(tabla, columna), `${tabla}.${columna}`).toBeDefined();
      const { rows } = await payload.db.drizzle.execute(sql`
        SELECT rc.delete_rule, ccu.table_name AS tabla FROM information_schema.referential_constraints rc
        JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = rc.constraint_name AND ccu.constraint_schema = rc.constraint_schema
        WHERE rc.constraint_name = ${`${tabla}_parent_id_fk`}`);
      expect(rows, tabla).toEqual([{ delete_rule: "CASCADE", tabla: padre }]);
    }
    for (const tabla of ENLACES) {
      expect(await laColumna(tabla, "imagen_id"), tabla).toMatchObject({ udt_name: "int4", column_default: null, is_nullable: "YES" });
      const { rows } = await payload.db.drizzle.execute(sql`
        SELECT rc.delete_rule, ccu.table_name AS tabla FROM information_schema.referential_constraints rc
        JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = rc.constraint_name AND ccu.constraint_schema = rc.constraint_schema
        WHERE rc.constraint_name = ${`${tabla}_imagen_id_medios_id_fk`}`);
      expect(rows, tabla).toEqual([{ delete_rule: "SET NULL", tabla: "medios" }]);
      const { rows: indices } = await payload.db.drizzle.execute(sql`SELECT indexdef FROM pg_indexes WHERE indexname = ${`${tabla}_imagen_idx`}`);
      expect(String(indices[0]?.["indexdef"]), tabla).toContain(`ON public.${tabla} USING btree (imagen_id)`);
    }
  });

  it("revertir sin datos baja todo, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await SECCIONES.down(argumentos);
    const revertido = {
      tablas: await Promise.all(MEDIDAS.map((tabla) => existeLaTabla(tabla))),
      columnas: await Promise.all([
        ...CATALOGO.flatMap((tabla) => [...TEXTOS_DEL_CATALOGO.map(([columna]) => laColumna(tabla, columna)), laColumna(tabla, "ayuda_titulo")]),
        ...PASARELA.flatMap((tabla) => [laColumna(tabla, "bajada"), ...TEXTOS_DE_LA_PASARELA.map(([columna]) => laColumna(tabla, columna))]),
        ...ENLACES.map((tabla) => laColumna(tabla, "imagen_id")),
      ]),
    };
    await SECCIONES.up(argumentos);

    expect(revertido.tablas).toEqual([false, false]);
    expect(revertido.columnas.filter((columna) => columna !== undefined)).toEqual([]);
    expect(await esquema()).toEqual(antes);
  });

  it("si las tablas y las columnas ya no están (la migración de sus bloques bajó antes), la negativa no mira nada y no falla", async () => {
    const argumentos = await argumentosDeMigracion(payload);

    await SECCIONES.down(argumentos);
    try {
      await expect(comprobarQueNingunaSeccionTengaDatosDelRediseno(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await SECCIONES.up(argumentos);
    }
  });

  it("un sitio como nació (los textos de partida en toda sección, sin ayuda, bajada, medidas ni foto) no cuenta", async () => {
    const sitio = await sitioConTodo();
    const argumentos = await argumentosDeMigracion(payload);

    try {
      for (const tabla of CATALOGO) {
        const { rows } = await payload.db.drizzle.execute(sql`SELECT textos_ver_la_ficha, textos_fuente_de_la_piramide FROM ${sql.identifier(tabla)} LIMIT 1`);
        expect(rows[0], tabla).toEqual({ textos_ver_la_ficha: "Ver la ficha", textos_fuente_de_la_piramide: "Pirámide según Fragrantica." });
      }
      await expect(comprobarQueNingunaSeccionTengaDatosDelRediseno(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await borrarSitios([sitio]);
    }
  });

  it("vacío y nulo no cuentan: ni una ayuda ni una bajada en blanco, ni un texto vaciado", async () => {
    const sitio = await sitioConTodo();
    const argumentos = await argumentosDeMigracion(payload);

    try {
      await enLa(CATALOGO[0], sitio, sql`ayuda_titulo = '', ayuda_texto = '', textos_fuente_de_la_piramide = '', textos_etiqueta_leyenda = NULL, textos_piramide = ''`);
      await enLa(PASARELA[0], sitio, sql`bajada = '', textos_pausar = '', textos_indice = NULL`);
      await expect(comprobarQueNingunaSeccionTengaDatosDelRediseno(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await borrarSitios([sitio]);
    }
  });

  it.each(TEXTOS_DEL_CATALOGO.map(([columna]) => columna))("revertir con el texto «%s» del catálogo cambiado se niega, sin cambiar nada, y dice cuántos", async (columna) => {
    const sitio = await sitioConTodo();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await enLa(CATALOGO[0], sitio, sql`${sql.identifier(columna)} = 'Otro texto'`);

      await expect(SECCIONES.down(argumentos)).rejects.toThrow(mensaje("1 catálogo con ayuda o con un texto de la vitrina cambiado de la tabla «sitios_blocks_catalogo» tiene"));
      expect(await esquema()).toEqual(antes);
    } finally {
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });

  it.each([["ayuda_titulo"], ["ayuda_texto"], ["ayuda_boton"]])("revertir con la ayuda cargada (%s) se niega, sin cambiar nada", async (columna) => {
    const sitio = await sitioConTodo();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await enLa(CATALOGO[0], sitio, sql`${sql.identifier(columna)} = 'Algo'`);

      await expect(SECCIONES.down(argumentos)).rejects.toThrow(mensaje("1 catálogo con ayuda o con un texto de la vitrina cambiado de la tabla «sitios_blocks_catalogo» tiene"));
      expect(await esquema()).toEqual(antes);
    } finally {
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });

  const CAMBIOS_DE_LA_PASARELA: Array<[string, ReturnType<typeof sql>]> = [
    ["bajada", sql`bajada = 'Cinco del catálogo.'`],
    ...TEXTOS_DE_LA_PASARELA.map(([columna]): [string, ReturnType<typeof sql>] => [columna, sql`${sql.identifier(columna)} = 'Otro texto'`]),
  ];
  it.each(CAMBIOS_DE_LA_PASARELA)(
    "revertir con «%s» de la pasarela cargado se niega, sin cambiar nada, y dice cuántas",
    async (_cual, cambio) => {
      const sitio = await sitioConTodo();
      const argumentos = await argumentosDeMigracion(payload);
      const antes = await esquema();

      try {
        await enLa(PASARELA[0], sitio, cambio);

        await expect(SECCIONES.down(argumentos)).rejects.toThrow(mensaje("1 pasarela con bajada o con un texto de los giros cambiado de la tabla «sitios_pasarela» tiene"));
        expect(await esquema()).toEqual(antes);
      } finally {
        await dejarComoNacio(sitio);
        await borrarSitios([sitio]);
      }
    },
  );

  it("revertir con un enlace con foto se niega, sin cambiar nada, y la foto no se pierde", async () => {
    const clienta = await crearClienta();
    const foto = await subirMedio(clienta, "Las manos con los viales");
    const sitio = await sitioConTodo();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await enLa(ENLACES[0], sitio, sql`imagen_id = ${foto.id}`);

      await expect(SECCIONES.down(argumentos)).rejects.toThrow(mensaje("1 enlace con foto de la tabla «sitios_blocks_enlaces» tiene"));
      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT imagen_id FROM sitios_blocks_enlaces WHERE _parent_id = ${sitio}`);
      expect(rows).toEqual([{ imagen_id: foto.id }]);
    } finally {
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });

  it.each(MEDIDAS.map((tabla) => [tabla] as const))("revertir con una medida guardada se niega y dice cuántas y en qué tabla (%s)", async (tabla) => {
    const sitio = await sitioConTodo();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await conUnaMedida(sitio, tabla);

      await expect(SECCIONES.down(argumentos)).rejects.toThrow(mensaje(`1 medida de la tabla «${tabla}» tiene`));
      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`);
      expect(rows).toEqual([{ total: 1 }]);
    } finally {
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });

  it("suma lo de cada tabla y de cada sección, y dice la de cada una", async () => {
    const sitios = [await sitioConTodo(), await sitioConTodo()];
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      for (const sitio of sitios) await enLa(ENLACES[0], sitio, sql`imagen_id = ${(await subirMedio(await crearClienta())).id}`);
      await enLa(PASARELA[1], sitios[0]!, sql`bajada = 'Una bajada'`);
      await conUnaMedida(sitios[1]!, MEDIDAS[0]);

      await expect(SECCIONES.down(argumentos)).rejects.toThrow(
        mensaje(
          "1 medida de la tabla «sitios_blocks_decants_que_es_medidas» y 2 enlaces con foto de la tabla «sitios_blocks_enlaces» y 1 pasarela con bajada o con un texto de los giros cambiado de la tabla «_sitios_pasarela_v» tienen",
        ),
      );
      expect(await esquema()).toEqual(antes);
    } finally {
      for (const sitio of sitios) await dejarComoNacio(sitio);
      await borrarSitios(sitios);
    }
  });

  it("su negativa va primera en la tanda: con una portada con énfasis y una medida a la vez, el motivo que se dice es el de las secciones", async () => {
    const sitio = await sitioConTodo();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_portada SET enfasis = 'Formosa' WHERE _parent_id = ${sitio}`);
      await conUnaMedida(sitio, MEDIDAS[0]);

      await expect(SECCIONES.down(argumentos)).rejects.toThrow(mensaje("1 medida de la tabla «sitios_blocks_decants_que_es_medidas» tiene"));
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.drizzle.execute(sql`UPDATE sitios_blocks_portada SET enfasis = NULL WHERE _parent_id = ${sitio}`));
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });

  it("cada migración de la tanda que baja después de la portada se niega por una medida guardada antes de tocar nada", async () => {
    const sitio = await sitioConTodo();
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await conUnaMedida(sitio, MEDIDAS[0]);
      for (const migracion of [...LAS_ULTIMAS].reverse()) {
        await expect(migracion.down(argumentos), migracion.name).rejects.toThrow(mensaje("1 medida de la tabla «sitios_blocks_decants_que_es_medidas» tiene"));
        expect(await esquema(), migracion.name).toEqual(antes);
      }
    } finally {
      await dejarComoNacio(sitio);
      await borrarSitios([sitio]);
    }
  });
});
