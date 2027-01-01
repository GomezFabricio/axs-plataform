import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import type { Clienta } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de las columnas del molde de comercios (tarea 1 del molde de comercios, diseño 5.8): el parámetro de lugares de comercios,
 * la categoría de un producto, la marca y el nombre de la opción sin `NOT NULL`, y «Es un caso de» en los rubros de Axs. Es la última
 * registrada, la primera que baja. `down()` se niega sin cambiar nada si revertir perdería algo o dejaría filas que el código de antes no
 * acepta: un producto sin marca o con una opción sin nombre (nulos o en blanco, F5 del preflight), una categoría escrita, un rubro que es
 * un caso de otro o el parámetro de comercios distinto de 6. Su negativa es la primera de la tanda (`lib/tandaDeMigraciones.ts`), así
 * que su mensaje es el que se ve aunque la tanda tenga otras (la de los productos, por ejemplo).
 *
 * Los tests corren en orden sobre la base de este archivo: primero la migración sin filas que la traben, después con ellas.
 */

const COLUMNAS = migracionDelTramo(migracionesEntre("_comercios_columnas", "_comercios_columnas"), "_comercios_columnas");
const NOMBRE = COLUMNAS.name;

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

/** Las columnas que suma o cambia la migración, con si admiten nulos. */
async function columnasDeComercios(): Promise<Record<string, string>> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT table_name, column_name, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND (
      (table_name = 'productos' AND column_name IN ('casa', 'categoria'))
      OR (table_name = 'productos_presentaciones' AND column_name = 'etiqueta')
      OR (table_name = 'parametros' AND column_name = 'lugares_por_molde_comercios')
      OR (table_name IN ('sitios_blocks_axs_rubros_rubros', '_sitios_v_blocks_axs_rubros_rubros') AND column_name = 'es_un_caso_de'))
    ORDER BY table_name, column_name`);
  return Object.fromEntries(rows.map((fila) => [`${String(fila["table_name"])}.${String(fila["column_name"])}`, String(fila["is_nullable"])]));
}

function mensaje(motivo: string, queHacer: string): string {
  return `No se puede revertir «${NOMBRE}»: ${motivo}. ${queHacer} antes de revertir: la migración no cambia ni borra datos.`;
}

/** Un cliente con un borrador de comercios: sus productos pueden no tener marca. */
async function clienteDeComercios(): Promise<Clienta> {
  const clienta = await crearClienta();
  await crearSitio(clienta, { publicado: false, datos: { ...(await contenidoMinimoDeMarcaPersonal(clienta)), molde: "comercios", paleta: "lapacho" } });
  return clienta;
}

async function borrarProducto(id: number): Promise<void> {
  await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id, overrideAccess: true }));
}

describe("la migración de las columnas del molde de comercios", () => {
  it("va después de la de los valores de comercios y antes de la de los textos de la maqueta de Axs, la última registrada", () => {
    const nombres = migrations.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));

    expect(nombres.slice(-3)).toEqual(["comercios_valores", "comercios_columnas", "axs_garantia_y_cierres"]);
    expect(migrations.at(-2)?.name).toBe(NOMBRE);
    expect(NOMBRE > migrations.at(-3)!.name).toBe(true);
  });

  it("sube con la categoría, el parámetro y «Es un caso de», y la marca y el nombre de la opción admiten nulos", async () => {
    expect(await columnasDeComercios()).toEqual({
      "_sitios_v_blocks_axs_rubros_rubros.es_un_caso_de": "YES",
      "parametros.lugares_por_molde_comercios": "NO",
      "productos.casa": "YES",
      "productos.categoria": "YES",
      "productos_presentaciones.etiqueta": "YES",
      "sitios_blocks_axs_rubros_rubros.es_un_caso_de": "YES",
    });
  });

  it("sin nada que lo frene, baja y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await COLUMNAS.down(argumentos);
    let revertido: Record<string, string>;
    try {
      revertido = await columnasDeComercios();
    } finally {
      await COLUMNAS.up(argumentos);
    }

    expect(revertido).toEqual({ "productos.casa": "NO", "productos_presentaciones.etiqueta": "NO" });
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con un producto sin casa se niega sin cambiar nada", async () => {
    const clienta = await clienteDeComercios();
    const producto = await crearProducto(clienta, { casa: null, genero: null, familia: null });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const sinMarca = mensaje("1 producto no tiene marca (la columna «casa» de la tabla «productos»)", "Escribile la marca a mano");

    try {
      await expect(COLUMNAS.down(argumentos)).rejects.toThrow(sinMarca);
      // En blanco tampoco es una marca: el `required` de antes no la dejaba vacía, y con espacios no se ve nada (F5).
      for (const enBlanco of ["", "   "]) {
        await payload.db.drizzle.execute(sql`UPDATE productos SET casa = ${enBlanco} WHERE id = ${producto.id}`);
        await expect(COLUMNAS.down(argumentos), JSON.stringify(enBlanco)).rejects.toThrow(sinMarca);
      }
      // Con dos, dice cuántos.
      const otro = await crearProducto(clienta, { casa: "", genero: null, familia: null });
      try {
        await expect(COLUMNAS.down(argumentos)).rejects.toThrow(
          mensaje("2 productos no tienen marca (la columna «casa» de la tabla «productos»)", "Escribile la marca a mano a cada uno"),
        );
      } finally {
        await borrarProducto(otro.id);
      }

      expect(await esquema()).toEqual(antes);
    } finally {
      await borrarProducto(producto.id);
    }
  });

  it("revertir con una opción sin nombre se niega sin cambiar nada, también con el nombre en blanco", async () => {
    const clienta = await clienteDeComercios();
    const producto = await crearProducto(clienta, { genero: null, familia: null, presentaciones: [{ etiqueta: null, precio: { monto: 12400, desde: false } }] });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const sinNombre = mensaje(
      "1 producto tiene una opción sin nombre (la columna «etiqueta» de la tabla «productos_presentaciones»)",
      "Escribile el nombre a mano a cada opción",
    );

    try {
      await expect(COLUMNAS.down(argumentos)).rejects.toThrow(sinNombre);
      await payload.db.drizzle.execute(sql`UPDATE productos_presentaciones SET etiqueta = '  ' WHERE _parent_id = ${producto.id}`);
      await expect(COLUMNAS.down(argumentos)).rejects.toThrow(sinNombre);

      expect(await esquema()).toEqual(antes);
    } finally {
      await borrarProducto(producto.id);
    }
  });

  it("revertir con un producto con categoría se niega sin cambiar nada", async () => {
    const clienta = await clienteDeComercios();
    const producto = await crearProducto(clienta, { genero: null, familia: null });
    await payload.db.drizzle.execute(sql`UPDATE productos SET categoria = 'Remeras' WHERE id = ${producto.id}`);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(COLUMNAS.down(argumentos)).rejects.toThrow(mensaje("1 producto tiene categoría (la columna «categoria» de la tabla «productos»)", "Vaciala a mano"));

      expect(await esquema()).toEqual(antes);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT categoria FROM productos WHERE id = ${producto.id}`);
      expect(rows[0]).toEqual({ categoria: "Remeras" });
    } finally {
      await borrarProducto(producto.id);
    }
  });

  it("revertir con un rubro que es un caso de otro se niega", async () => {
    const seccion = { blockType: "axsRubros", variante: "filas", visible: false, rubros: [{ rubro: "comercios" }, { rubro: "perfumes", esUnCasoDe: "comercios" }] };
    const sitio = await crearSitio(await crearClienta(), { publicado: false, datos: { molde: "axs", paleta: "axsDia", secciones: [seccion] } });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(COLUMNAS.down(argumentos)).rejects.toThrow(
        mensaje("1 rubro es un caso de otro (la columna «es_un_caso_de» de la tabla «sitios_blocks_axs_rubros_rubros»)", "Sacale «Es un caso de» a mano a cada uno, en el sitio y en sus versiones"),
      );
      // Sin el de la tabla principal, el de las versiones alcanza.
      await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_axs_rubros_rubros SET es_un_caso_de = NULL`);
      await expect(COLUMNAS.down(argumentos)).rejects.toThrow("(la columna «es_un_caso_de» de la tabla «_sitios_v_blocks_axs_rubros_rubros»)");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("revertir con el parámetro de comercios en 7 se niega", async () => {
    await payload.updateGlobal({ slug: "parametros", data: { lugaresPorMolde: { comercios: 7 } } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(COLUMNAS.down(argumentos)).rejects.toThrow(
        mensaje(
          "el parámetro de lugares de comercio no es 6 (la columna «lugares_por_molde_comercios» de la tabla «parametros»)",
          "Dejalo en 6 desde los parámetros del panel",
        ),
      );

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() =>
        payload.updateGlobal({ slug: "parametros", data: { lugaresPorMolde: { comercios: 6 } } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
      );
    }
  });
});
