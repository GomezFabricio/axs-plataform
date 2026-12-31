import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { COLUMNAS_CON_VALORES_NUEVOS } from "@/migrations/20261219_202150_productos_permisos_valores";
import { puede } from "@/permisos/motor";
import { resolverPersona } from "@/permisos/persona";
import { crearClienta, crearDuena, crearProducto, obtenerPayloadDeTest, perfilEditora, peticionDe } from "../soporte/fabricas";
import { argumentosDeMigracion, bajarLasDeComercios, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre, subirLasDeComercios } from "../soporte/migraciones";

/**
 * Las tres migraciones de la colección de productos (tarea 2 del proyecto 4b, D39): la de valores suma `productos.ver` y
 * `productos.editar` al tipo enumerado de los permisos de un perfil; la de datos se los da a todo perfil que ya tenía
 * `sitio.editar` (nadie termina pudiendo menos); la de tablas crea `productos`, sus presentaciones y sus tipos propios, y el
 * parámetro `maximoDeProductos`. Van aparte porque Postgres no deja usar un valor enumerado nuevo en la misma transacción que
 * lo agrega. Revertir la tanda baja primero las tablas, que se niegan sin tocar nada si hay algún producto cargado, después
 * los datos (borra las filas `productos.*`, como `datos_sitio_publicar`) y por último los valores, que con una fila que use
 * un valor nuevo se niegan sin tocar nada (el patrón de D55 del proyecto 4).
 *
 * Los tests corren en orden sobre la base de este archivo.
 */

const TRAMO = migracionesEntre("_productos_permisos_valores", "_productos");
const VALORES = migracionDelTramo(TRAMO, "_productos_permisos_valores");
const DATOS = migracionDelTramo(TRAMO, "_productos_permisos_datos");
const TABLAS = migracionDelTramo(TRAMO, "_productos");
// Le suma columnas a las presentaciones: baja antes que las tablas y vuelve a subir después (tarea 3 del molde de perfumerías).
const PRECIO_PROMOCIONAL = migracionDelTramo(migracionesEntre("_precio_promocional", "_precio_promocional"), "_precio_promocional");
// Las relaciones de los destacados apuntan a `productos` (tarea 4 del molde de perfumerías): soltar la tabla con `CASCADE` se
// llevaría su clave foránea. Baja antes que el precio promocional y vuelve a subir después de él.
const SECCIONES_DE_PRODUCTOS = migracionDelTramo(migracionesEntre("_perfumes_secciones_bloques", "_perfumes_secciones_bloques"), "_perfumes_secciones_bloques");
// Las diapositivas de la pasarela y el producto estrella también apuntan a `productos` (tarea 6 del molde de perfumerías): bajan
// antes que las secciones de productos y vuelven a subir después de ellas.
const SECCIONES_DE_LUJO = migracionDelTramo(migracionesEntre("_lujo_bloques", "_lujo_bloques"), "_lujo_bloques");
// Las columnas y las tablas de las listas de decants cuelgan de `productos` (tarea 1 del sitio de decants): soltar la tabla con
// `CASCADE` se llevaría sus claves foráneas y sus columnas. Baja antes que todas las anteriores y vuelve a subir después.
const DECANTS = migracionDelTramo(migracionesEntre("_decants_productos", "_decants_productos"), "_decants_productos");
// Suelta el `NOT NULL` del género y la familia de `productos` (tarea 4 del sitio de decants): si la tabla se suelta y vuelve a subir
// sin ella, las columnas quedarían obligatorias. Baja después de la del catálogo extendido y vuelve a subir antes.
const GENERO_Y_FAMILIA = migracionDelTramo(migracionesEntre("_decants_genero_y_familia", "_decants_genero_y_familia"), "_decants_genero_y_familia");

// Los grupos de filtros cuelgan de las tablas del bloque de catálogo que crea la de las secciones de productos (tarea 5 del sitio de
// decants): soltar esas tablas con `CASCADE` se llevaría sus claves foráneas. Cuando se escribió era la última registrada; las dos de las
// secciones exclusivas de decants (tarea 11) le siguen y no tocan estas tablas: baja primero de las de su tramo y vuelve a subir al final.
const CATALOGO_EXTENDIDO = migracionDelTramo(migracionesEntre("_decants_catalogo", "_decants_catalogo"), "_decants_catalogo");

// La nota de la pasarela (tarea 17 del sitio de decants) es una columna de las tablas que crea la de bloques de lujo: esa, al bajar, las
// suelta y, al subir, las crea sin la columna. Es la última registrada: baja antes que todas y vuelve a subir después de todas.
const NOTA_DE_LA_PASARELA = migracionDelTramo(migracionesEntre("_decants_pasarela_nota", "_decants_pasarela_nota"), "_decants_pasarela_nota");

// Los permisos de cobros (tarea 3 del proyecto de cobros) también son valores de `enum_perfiles_permisos`: `VALORES.down` rearma el
// tipo con la lista de antes de ellos, así que esta baja antes que todas y vuelve a subir después de todas, `VALORES` incluida.
const PERMISOS_DE_COBROS = migracionDelTramo(migracionesEntre("_cobros_permisos_valores", "_cobros_permisos_valores"), "_cobros_permisos_valores");

// Las credenciales de Mercado Pago (tarea 25 del proyecto de cobros, D92) suman otro valor al mismo tipo: bajan antes que la de los
// permisos de cobros y vuelven a subir después.
const CREDENCIALES = migracionDelTramo(migracionesEntre("_credenciales_de_mercado_pago", "_credenciales_de_mercado_pago"), "_credenciales_de_mercado_pago");

// Los permisos de altas (proyecto del alta con vista previa, D71) suman otros dos valores al mismo tipo, al final: bajan antes que las de
// cobros y vuelven a subir después de ellas. Las del rediseño de los sitios, que les siguen, bajan antes y suben después.
const ALTAS = migracionDelTramo(migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"), "_permisos_de_altas_valores");

// La foto del decant (tarea 1 del rediseño de los sitios) es una columna de `productos`: soltar la tabla con `CASCADE` se lleva la columna
// y su clave foránea, y al volver a subir la tabla queda sin ellas. Es la última registrada: baja antes que todas y vuelve a subir después.
const FOTO_DEL_DECANT = migracionDelTramo(migracionesEntre("_rediseno_productos", "_rediseno_productos"), "_rediseno_productos");

// Las variantes del rediseño (tarea 2 del rediseño de los sitios) suman valores a los tipos de la variante de las tablas de catálogo y de
// la pasarela, que las de bloques de esta tanda sueltan y vuelven a crear sin ellos. Es la última registrada: baja antes que todas.
const VARIANTES_DEL_REDISENO = migracionDelTramo(migracionesEntre("_rediseno_valores", "_rediseno_valores"), "_rediseno_valores");

// La portada con giro (tarea 3 del rediseño de los sitios) tiene una clave foránea a `productos` en las dos tablas de la portada: soltar
// la tabla con `CASCADE` se la lleva y, al volver a subir, quedaría sin ella. Es la última registrada: baja antes que todas y sube después.
const PORTADA_CON_GIRO = migracionDelTramo(migracionesEntre("_rediseno_portada", "_rediseno_portada"), "_rediseno_portada");

// Los campos de las secciones del rediseño (tarea 4): sus tablas de medidas cuelgan de «Qué es» y la clave foránea de la foto de los
// enlaces apunta a `medios`; las de bloques de decants y de marca personal las sueltan. Es la última registrada: baja antes que todas y sube después.
const SECCIONES_DEL_REDISENO = migracionDelTramo(migracionesEntre("_rediseno_secciones", "_rediseno_secciones"), "_rediseno_secciones");

// El contador de la vitrina (ronda 1 de la tarea 10 del rediseño): dos columnas de las tablas del catálogo, que suelta la de las secciones
// de productos. Es la última registrada: baja antes que todas y sube después.
const CONTADOR_DE_LA_VITRINA = migracionDelTramo(migracionesEntre("_rediseno_contador", "_rediseno_contador"), "_rediseno_contador");

const CLAVES_NUEVAS = ["productos.editar", "productos.ver"];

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

async function valoresDelTipo(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_perfiles_permisos' ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

/** Un perfil de cliente con esos permisos, escrito en SQL como lo haría un perfil armado antes de esta migración. */
async function perfilGuardado(nombre: string, permisos: string[]): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(
    sql`INSERT INTO perfiles (nombre, tipo, protegido) VALUES (${nombre}, 'clienta', false) RETURNING id`,
  );
  const id = Number(rows[0]?.["id"]);
  for (const [orden, permiso] of permisos.entries()) {
    await payload.db.drizzle.execute(
      sql`INSERT INTO perfiles_permisos ("order", parent_id, value) VALUES (${orden + 1}, ${id}, ${permiso}::"enum_perfiles_permisos")`,
    );
  }
  return id;
}

/** Los permisos guardados de cada perfil, por nombre, en el orden de sus filas. */
async function permisosGuardados(): Promise<Record<string, string[]>> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT perfiles.nombre AS nombre, perfiles_permisos.value::text AS permiso
    FROM perfiles LEFT JOIN perfiles_permisos ON perfiles_permisos.parent_id = perfiles.id
    ORDER BY perfiles.nombre, perfiles_permisos."order"`);
  const porPerfil: Record<string, string[]> = {};
  for (const fila of rows) {
    const lista = (porPerfil[String(fila["nombre"])] ??= []);
    if (fila["permiso"] !== null) lista.push(String(fila["permiso"]));
  }
  return porPerfil;
}

async function filasConClavesNuevas(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(
    sql`SELECT count(*)::int AS total FROM perfiles_permisos WHERE value::text LIKE 'productos.%'`,
  );
  return Number(rows[0]?.["total"]);
}

async function existe(tabla: string, columna?: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(
    columna
      ? sql`SELECT count(*)::int AS total FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ${tabla} AND column_name = ${columna}`
      : sql`SELECT count(*)::int AS total FROM information_schema.tables WHERE table_schema = 'public' AND table_name = ${tabla}`,
  );
  return Number(rows[0]?.["total"]) === 1;
}

/** Revierte los datos y los valores, corre `durante` y los deja aplicados aunque falle. */
async function conLosPermisosRevertidos(durante: () => Promise<void>): Promise<void> {
  const argumentos = await argumentosDeMigracion(payload);
  await ALTAS.down(argumentos);
  await CREDENCIALES.down(argumentos);
  await PERMISOS_DE_COBROS.down(argumentos);
  await DATOS.down(argumentos);
  await VALORES.down(argumentos);
  try {
    await durante();
  } finally {
    if (!(await valoresDelTipo()).includes("productos.ver")) await VALORES.up(argumentos);
    await DATOS.up(argumentos);
    await PERMISOS_DE_COBROS.up(argumentos);
    await CREDENCIALES.up(argumentos);
    await ALTAS.up(argumentos);
  }
}

describe("las migraciones de la colección de productos", () => {
  it("la comprobación mira cada columna que usa el tipo de los permisos", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND udt_name = 'enum_perfiles_permisos'`);
    const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();

    expect(enLaBase.length).toBeGreaterThan(0);
    expect(COLUMNAS_CON_VALORES_NUEVOS.map(({ tabla, columna }) => `${tabla}.${columna}`).sort()).toEqual(enLaBase);
    expect(COLUMNAS_CON_VALORES_NUEVOS.every(({ valores }) => [...valores].sort().join() === CLAVES_NUEVAS.join())).toBe(true);
  });

  it("la migración suma productos.ver y productos.editar a todo perfil con sitio.editar, la Editora incluida, y a uno sin sitio.editar no", async () => {
    const sufijo = Date.now();
    const nombres = {
      edita: `Edita el sitio ${sufijo}`,
      soloMira: `Solo mira el sitio ${sufijo}`,
      sinNada: `Sin nada del sitio ${sufijo}`,
    };
    await conLosPermisosRevertidos(async () => {
      expect(await valoresDelTipo()).not.toContain("productos.ver");
      expect(await valoresDelTipo()).not.toContain("productos.editar");
      await perfilGuardado(nombres.edita, ["sitio.editar", "sitio.ver", "fotos.ver", "videos.ver"]);
      await perfilGuardado(nombres.soloMira, ["sitio.ver"]);
      await perfilGuardado(nombres.sinNada, ["fotos.ver"]);
      const argumentos = await argumentosDeMigracion(payload);
      await VALORES.up(argumentos);
      await DATOS.up(argumentos);
    });

    const guardados = await permisosGuardados();
    expect(guardados[nombres.edita]).toEqual(expect.arrayContaining(CLAVES_NUEVAS));
    expect(guardados[nombres.soloMira]).toEqual(["sitio.ver"]);
    expect(guardados[nombres.sinNada]).toEqual(["fotos.ver"]);
    expect(guardados[(await perfilEditora()).nombre]).toEqual(expect.arrayContaining(CLAVES_NUEVAS));
  });

  it("las filas de un perfil que los recibe quedan en el orden alfabético que deja el hook de perfiles, y uno que ya tenía uno recibe solo el otro", async () => {
    const sufijo = Date.now();
    const nombres = { completo: `Orden de ${sufijo}`, conUno: `Ya veía productos ${sufijo}` };
    await conLosPermisosRevertidos(async () => {
      await perfilGuardado(nombres.completo, ["videos.ver", "sitio.editar", "fotos.ver", "sitio.ver"]);
      const argumentos = await argumentosDeMigracion(payload);
      await VALORES.up(argumentos);
      await perfilGuardado(nombres.conUno, ["sitio.editar", "productos.ver", "fotos.ver", "sitio.ver", "videos.ver"]);
      await DATOS.up(argumentos);
    });

    const guardados = await permisosGuardados();
    expect(guardados[nombres.completo]).toEqual(["fotos.ver", "productos.editar", "productos.ver", "sitio.editar", "sitio.ver", "videos.ver"]);
    expect(guardados[nombres.conUno]).toEqual(["fotos.ver", "productos.editar", "productos.ver", "sitio.editar", "sitio.ver", "videos.ver"]);
  });

  it("los perfiles dueños no guardan permisos, y la Titular los tiene por su clave", async () => {
    const titular = await crearDuena(await crearClienta());
    const persona = await resolverPersona(await peticionDe(titular));
    expect(puede(persona, "productos.ver")).toBe(true);
    expect(puede(persona, "productos.editar")).toBe(true);
  });

  it("aplicar la de datos dos veces no repite filas", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await permisosGuardados();

    await DATOS.up(argumentos);

    expect(await permisosGuardados()).toEqual(antes);
  });

  it("revertir los valores con un perfil que usa un permiso de productos se niega sin cambiar nada", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    expect(await filasConClavesNuevas()).toBeGreaterThan(0);
    const antes = await esquema();
    const permisos = await permisosGuardados();

    await expect(VALORES.down(argumentos)).rejects.toThrow(
      /^No se puede revertir la colección de productos: la tabla «perfiles_permisos» usa el valor «productos\.(ver|editar)» en «value», que agregó esta tanda\. Cambiá esas filas a mano antes de revertir: la migración no borra nada\.$/,
    );

    expect(await esquema()).toEqual(antes);
    expect(await permisosGuardados()).toEqual(permisos);
  });

  it("revertir las tablas con un producto cargado se niega sin cambiar nada, y la tanda no empieza a bajar", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Lo que no se pierde" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const permisos = await permisosGuardados();
    try {
      await expect(TABLAS.down(argumentos)).rejects.toThrow(
        "No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto. Pasalo a mano a otro lado o borralo antes de revertir: la migración no borra productos.",
      );

      expect(await esquema()).toEqual(antes);
      expect(await permisosGuardados()).toEqual(permisos);
      const { rows } = await payload.db.drizzle.execute(sql`SELECT nombre FROM productos WHERE id = ${producto.id}`);
      expect(rows).toEqual([{ nombre: "Lo que no se pierde" }]);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("con varios productos, el mensaje dice cuántos", async () => {
    const clienta = await crearClienta();
    const productos = [await crearProducto(clienta), await crearProducto(clienta), await crearProducto(clienta)];
    try {
      await expect(TABLAS.down(await argumentosDeMigracion(payload))).rejects.toThrow(
        "la tabla «productos» tiene 3 productos. Pasalos a mano a otro lado o borralos antes de revertir: la migración no borra productos.",
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        for (const producto of productos) await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
      });
    }
  });

  it("la tanda baja entera, sin las tablas, el parámetro ni los valores, y vuelve a subir igual", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    const permisos = await permisosGuardados();

    // Las de comercios, las últimas registradas, bajan primero y suben al final: suman columnas a los productos, que esta tanda suelta.
    await bajarLasDeComercios(argumentos);
    await CONTADOR_DE_LA_VITRINA.down(argumentos);
    await SECCIONES_DEL_REDISENO.down(argumentos);
    await PORTADA_CON_GIRO.down(argumentos);
    await VARIANTES_DEL_REDISENO.down(argumentos);
    await FOTO_DEL_DECANT.down(argumentos);
    await ALTAS.down(argumentos);
    await CREDENCIALES.down(argumentos);
    await PERMISOS_DE_COBROS.down(argumentos);
    await NOTA_DE_LA_PASARELA.down(argumentos);
    await CATALOGO_EXTENDIDO.down(argumentos);
    await GENERO_Y_FAMILIA.down(argumentos);
    await DECANTS.down(argumentos);
    await SECCIONES_DE_LUJO.down(argumentos);
    await SECCIONES_DE_PRODUCTOS.down(argumentos);
    await PRECIO_PROMOCIONAL.down(argumentos);
    await TABLAS.down(argumentos);
    await DATOS.down(argumentos);
    await VALORES.down(argumentos);
    const revertido = {
      tabla: await existe("productos"),
      presentaciones: await existe("productos_presentaciones"),
      parametro: await existe("parametros", "maximo_de_productos"),
      filas: await filasConClavesNuevas(),
      valores: await valoresDelTipo(),
    };
    await VALORES.up(argumentos);
    await DATOS.up(argumentos);
    await TABLAS.up(argumentos);
    await PRECIO_PROMOCIONAL.up(argumentos);
    await SECCIONES_DE_PRODUCTOS.up(argumentos);
    await SECCIONES_DE_LUJO.up(argumentos);
    await DECANTS.up(argumentos);
    await GENERO_Y_FAMILIA.up(argumentos);
    await CATALOGO_EXTENDIDO.up(argumentos);
    await NOTA_DE_LA_PASARELA.up(argumentos);
    await PERMISOS_DE_COBROS.up(argumentos);
    await CREDENCIALES.up(argumentos);
    await ALTAS.up(argumentos);
    await FOTO_DEL_DECANT.up(argumentos);
    await VARIANTES_DEL_REDISENO.up(argumentos);
    await PORTADA_CON_GIRO.up(argumentos);
    await SECCIONES_DEL_REDISENO.up(argumentos);
    await CONTADOR_DE_LA_VITRINA.up(argumentos);
    await subirLasDeComercios(argumentos);

    expect(revertido.tabla).toBe(false);
    expect(revertido.presentaciones).toBe(false);
    expect(revertido.parametro).toBe(false);
    expect(revertido.filas).toBe(0);
    expect(revertido.valores).not.toContain("productos.ver");
    expect(revertido.valores).not.toContain("productos.editar");
    expect(revertido.valores).toContain("sitio.publicar");
    expect(await esquema()).toEqual(antes);
    expect(await permisosGuardados()).toEqual(permisos);
  });
});
