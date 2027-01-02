import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunaNotaTengaTexto } from "@/migrations/20261227_174309_decants_pasarela_nota";
import { crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de la nota de la pasarela (tarea 17 del sitio de decants): una columna de texto opcional, `nota`, en la tabla del
 * bloque de la pasarela y en la de sus versiones. `down()` las suelta con lo que tengan, así que se niega antes de tocar nada si
 * alguna pasarela tiene una nota con texto y dice cuántas (el patrón de D53 y D55 del molde de perfumerías); vacía o nula no cuenta.
 * Le siguen la de los permisos de cobros, la de las listas de precios y los cupones, la de los parámetros de cobros y la de las suscripciones y los cobros, que es la primera que baja: esta corre igual la comprobación de toda la tanda, y con un producto
 * cargado, si la nota no es el motivo, se niega por el producto.
 *
 * Los tests corren en orden sobre la base de este archivo: primero sin notas, después con ellas.
 */

const NOTA = migracionDelTramo(migracionesEntre("_decants_pasarela_nota", "_decants_pasarela_nota"), "_decants_pasarela_nota");
const NOMBRE = NOTA.name;
const TABLAS = ["sitios_pasarela", "_sitios_pasarela_v"] as const;

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo, su valor por defecto y si admite nulo. */
async function esquema(): Promise<string> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  return JSON.stringify(rows);
}

async function laColumna(tabla: string): Promise<{ udt_name: string; column_default: string | null; is_nullable: string } | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${tabla} AND column_name = 'nota'`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

function mensajeDeNotas(quienes: string): string {
  return `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (la nota de debajo del video). Cambialos a mano antes de revertir: la migración no borra nada.`;
}

/** Un sitio sin productos y una pasarela guardada en él: una fila del bloque publicado o de la versión, con la nota que se quiera. */
async function sitioConPasarela(notas: { publicada?: string | null; version?: string | null }): Promise<number> {
  const sitio = await crearSitio(await crearClienta(), { publicado: false });
  const { rows } = await payload.db.drizzle.execute(sql`SELECT id FROM _sitios_v WHERE parent_id = ${sitio.id} ORDER BY id LIMIT 1`);
  const version = Number(rows[0]?.["id"]);
  contador += 1;
  if (notas.publicada !== undefined) {
    await payload.db.drizzle.execute(sql`
      INSERT INTO sitios_pasarela (_order, _parent_id, _path, id, nota) VALUES (1, ${sitio.id}, 'secciones', ${`nota-${contador}`}, ${notas.publicada})`);
  }
  if (notas.version !== undefined) {
    await payload.db.drizzle.execute(sql`
      INSERT INTO _sitios_pasarela_v (_order, _parent_id, _path, nota) VALUES (1, ${version}, 'version.secciones', ${notas.version})`);
  }
  return sitio.id;
}

async function borrarSitio(id: number): Promise<void> {
  await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id, overrideAccess: true }));
}

describe("la migración de la nota de la pasarela", () => {
  it("va después de la del molde de decants y antes de las de los permisos de cobros, las listas de precios y los cupones, los parámetros de cobros, las suscripciones y los cobros, la cortesía de las clientas, los datos del pagador, el link de los cobros, la resolución de las transferencias, los avisos que no salieron, los intentos de cancelar y las que siguen de cobros y del alta, y antes de las cinco del rediseño (la foto del decant, las variantes, la portada, las secciones y el contador) y la del molde de Axs y la de los bloques de Axs, que es la última registrada", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-31)).toEqual([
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
    expect(migrations.at(-30)?.name).toBe(NOMBRE);
  });

  it("las dos columnas son texto que admite nulo y no tienen valor por defecto: lo que ya estaba guardado no cambia", async () => {
    for (const tabla of TABLAS) expect(await laColumna(tabla), tabla).toEqual({ udt_name: "varchar", column_default: null, is_nullable: "YES" });
  });

  it("revertir sin notas baja las dos columnas, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await NOTA.down(argumentos);
    const revertido = await Promise.all(TABLAS.map(laColumna));
    await NOTA.up(argumentos);

    expect(revertido).toEqual([undefined, undefined]);
    expect(await esquema()).toEqual(antes);
  });

  it("una nota nula, vacía o de espacios no cuenta: la negativa de la nota deja pasar, y la que frena es la de las secciones de lujo", async () => {
    const sitio = await sitioConPasarela({ publicada: null, version: "  " });
    const otro = await sitioConPasarela({ publicada: "" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(comprobarQueNingunaNotaTengaTexto(argumentos.db)).resolves.toBeUndefined();
      // La pasarela es una sección de lujo guardada: sin notas, la reversión de la tanda se niega por ella y no por la nota.
      await expect(NOTA.down(argumentos)).rejects.toThrow("No se pueden revertir las secciones de lujo: la tabla «sitios_pasarela» tiene 2 secciones guardadas.");
      expect(await esquema()).toEqual(antes);
    } finally {
      for (const id of [sitio, otro]) await borrarSitio(id);
    }
  });

  it("revertir con una nota con texto se niega, sin cambiar nada, y dice cuántas pasarelas: la publicada y la de una versión cuentan", async () => {
    const publicada = await sitioConPasarela({ publicada: "Video real, acelerado." });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const otro: number[] = [];

    try {
      await expect(NOTA.down(argumentos)).rejects.toThrow(mensajeDeNotas("1 pasarela tiene"));
      expect(await esquema()).toEqual(antes);

      otro.push(await sitioConPasarela({ version: "Una nota que solo está en una versión" }));
      otro.push(await sitioConPasarela({ publicada: "", version: "Otra nota" }));
      await expect(NOTA.down(argumentos)).rejects.toThrow(mensajeDeNotas("3 pasarelas tienen"));
      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT nota FROM sitios_pasarela WHERE _parent_id = ${publicada}`);
      expect(rows[0]?.["nota"]).toBe("Video real, acelerado.");
    } finally {
      for (const id of [publicada, ...otro]) await borrarSitio(id);
    }
  });

  it("con una nota y un producto cargado, la que dice el motivo es la de la nota: va primera en la tanda", async () => {
    const sitio = await sitioConPasarela({ publicada: "Video real, acelerado." });
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(NOTA.down(argumentos)).rejects.toThrow(mensajeDeNotas("1 pasarela tiene"));
      expect(await esquema()).toEqual(antes);
    } finally {
      await borrarSitio(sitio);
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("sin notas y con un producto, se niega la tanda por el producto, antes de tocar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(NOTA.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto.");
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("si la columna ya no está (la de los bloques de lujo bajó antes), la negativa de la nota no mira nada y no falla", async () => {
    const argumentos = await argumentosDeMigracion(payload);

    await NOTA.down(argumentos);
    try {
      await expect(comprobarQueNingunaNotaTengaTexto(argumentos.db)).resolves.toBeUndefined();
    } finally {
      await NOTA.up(argumentos);
    }
  });
});
