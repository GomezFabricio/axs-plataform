import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { crearAdministradorAxs, crearClienta, crearEditora, crearPerfil, obtenerPayloadDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * Lo que el panel por espacios le suma a la base: el nombre de cada persona y los tres campos de la
 * contraseña provisoria (la marca de cambiarla, su vencimiento y la huella con que se compara la
 * nueva), más la acción `claveProvisoria` del registro de cambios. Los tres campos de la provisoria
 * los escribe solo el código: por HTTP nadie los pone, y la huella no sale nunca por la API. Además,
 * el global `parametros` y sus dos permisos, `parametros.ver` y `parametros.editar`.
 */

/** Las migraciones de este cambio. */
const MIGRACIONES_DEL_CAMBIO = migracionesEntre("_panel_personas", "_parametros");

/**
 * Las migraciones que vinieron después y tocan el tipo de los permisos o la tabla `parametros`: las dos de `sitio.publicar`, las
 * dos de `productos.*` (tarea 2 del molde de perfumerías), la de los permisos de cobros (tarea 3 del proyecto de cobros), la de
 * los parámetros de cobros (tarea 5) y la de los pedidos de arrepentimiento (tarea 21b), que suman columnas a `parametros`. Revertir `parametros` rearma el tipo de los permisos sin
 * los valores de después y suelta la tabla entera, y falla si algún perfil guarda uno: en una reversión de verdad se deshacen
 * primero las más nuevas, y este test lo hace igual. Las de cobros bajan antes que `parametros` y suben
 * después, porque `parametros` suelta la tabla con sus columnas y solo las migraciones de permisos vuelven a subir solas.
 */
const MIGRACIONES_POSTERIORES_DEL_TIPO = [
  ...migracionesEntre("_permiso_sitio_publicar", "_datos_sitio_publicar"),
  ...migracionesEntre("_productos_permisos_valores", "_productos_permisos_datos"),
  ...migracionesEntre("_cobros_permisos_valores", "_cobros_permisos_valores"),
  ...migracionesEntre("_parametros_de_cobros", "_parametros_de_cobros"),
  ...migracionesEntre("_pedidos_de_arrepentimiento", "_pedidos_de_arrepentimiento"),
  ...migracionesEntre("_franja_del_debito_sin_autorizar", "_franja_del_debito_sin_autorizar"),
  // Suma `cobros.configurarCredenciales` al tipo de los permisos (tarea 25 del proyecto de cobros, D92).
  ...migracionesEntre("_credenciales_de_mercado_pago", "_credenciales_de_mercado_pago"),
  // Suma `altas.ver` y `altas.administrar` al mismo tipo (tarea 3 del proyecto del alta con vista previa, D71).
  ...migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"),
  // Suma las columnas `altas_*` y la tabla de los rubros abiertos, que cuelga de `parametros`: baja antes que ella y sube después (tarea 4 del
  // proyecto del alta con vista previa, D71).
  ...migracionesEntre("_parametros_de_altas", "_parametros_de_altas"),
];

/**
 * Las migraciones que vinieron después y suman un valor al tipo de la acción del registro: la del registro del contenido borrado (tarea
 * 22b del proyecto de cobros) y la de los permisos de altas, que suma `correoDePersona` (tarea 3 del proyecto del alta con vista previa,
 * D73). Revertir `_panel_personas` rearma ese tipo con una lista fija de antes, sin esos valores: en una reversión de verdad bajan antes y
 * suben después, y este test lo hace igual (G8 del preflight de cobros).
 */
const POSTERIORES_DE_LA_ACCION = [
  ...migracionesEntre("_registro_contenido_borrado", "_registro_contenido_borrado"),
  ...migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"),
];

/** Una migración de este cambio, por el final de su nombre. */
function migracionDelCambio(sufijo: string) {
  return migracionDelTramo(MIGRACIONES_DEL_CAMBIO, sufijo);
}

const COLUMNAS_NUEVAS = [
  "debe_cambiar_clave",
  "huella_de_clave_provisoria",
  "nombre",
  "vencimiento_de_clave_provisoria",
];

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Lo guardado en la fila de `usuarios` de esa persona, en las columnas nuevas. */
async function columnasGuardadas(id: number): Promise<Record<string, unknown>> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT debe_cambiar_clave, vencimiento_de_clave_provisoria, huella_de_clave_provisoria, nombre
    FROM usuarios WHERE id = ${id}`);
  if (!rows[0]) throw new Error(`No hay ninguna persona con el id ${id}`);
  return { ...rows[0] };
}

/** Las columnas nuevas que existen hoy en `usuarios`. */
async function columnasNuevasQueExisten(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'usuarios'
      AND column_name IN ('debe_cambiar_clave', 'vencimiento_de_clave_provisoria', 'huella_de_clave_provisoria', 'nombre')
    ORDER BY column_name`);
  return rows.map((fila) => String(fila["column_name"]));
}

/** Si el tipo de la acción del registro tiene el valor `claveProvisoria`. */
async function elTipoTieneLaAccion(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM pg_enum
    JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_cambios_de_acceso_accion' AND pg_enum.enumlabel = 'claveProvisoria'`);
  return Number(rows[0]?.["total"]) > 0;
}

/** Los valores del tipo de la acción del registro, en su orden. */
async function valoresDeLaAccion(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT pg_enum.enumlabel AS valor FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_cambios_de_acceso_accion' ORDER BY pg_enum.enumsortorder`);
  return rows.map((fila) => String(fila["valor"]));
}

/** Cuántas entradas del registro guardan la acción `claveProvisoria`. */
async function entradasDeClaveProvisoria(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(
    sql`SELECT count(*)::int AS total FROM cambios_de_acceso WHERE accion::text = 'claveProvisoria'`,
  );
  return Number(rows[0]?.["total"]);
}

describe("campos de la contraseña provisoria", () => {
  it("una persona creada sin decir nada queda sin marca, sin vencimiento, sin huella y sin nombre", async () => {
    const editora = await crearEditora(await crearClienta());

    expect(await columnasGuardadas(editora.id)).toEqual({
      debe_cambiar_clave: false,
      vencimiento_de_clave_provisoria: null,
      huella_de_clave_provisoria: null,
      nombre: null,
    });
  });

  it("por HTTP nadie se pone la marca, el vencimiento ni la huella: el acceso de campo los descarta", async () => {
    const dueno = await crearAdministradorAxs();
    const editora = await crearEditora(await crearClienta());

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: dueno,
      json: {
        debeCambiarClave: true,
        vencimientoDeClaveProvisoria: "2030-01-01T00:00:00.000Z",
        huellaDeClaveProvisoria: "x",
      },
    });

    expect(respuesta.status).toBe(200);
    expect(await columnasGuardadas(editora.id)).toMatchObject({
      debe_cambiar_clave: false,
      vencimiento_de_clave_provisoria: null,
      huella_de_clave_provisoria: null,
    });
  });

  it("la huella no sale en ninguna respuesta", async () => {
    const dueno = await crearAdministradorAxs();
    const editora = await crearEditora(await crearClienta());
    await payload.db.updateOne({
      collection: "usuarios",
      id: editora.id,
      data: { huellaDeClaveProvisoria: "huella-guardada" },
    });
    expect(await columnasGuardadas(editora.id)).toMatchObject({ huella_de_clave_provisoria: "huella-guardada" });

    const comoDueno = await pedir("GET", `/api/usuarios/${editora.id}`, { como: dueno });
    const comoElla = await pedir("GET", "/api/usuarios/me", { como: editora });

    expect(comoDueno.status).toBe(200);
    expect(comoElla.status).toBe(200);
    const leidaPorElDueno = (await comoDueno.json()) as Record<string, unknown>;
    const leidaPorElla = ((await comoElla.json()) as { user: Record<string, unknown> }).user;
    expect(leidaPorElDueno["id"]).toBe(editora.id);
    expect(leidaPorElla["id"]).toBe(editora.id);
    expect(leidaPorElDueno).not.toHaveProperty("huellaDeClaveProvisoria");
    expect(leidaPorElla).not.toHaveProperty("huellaDeClaveProvisoria");
  });

  it("revertir la migración quita los campos y la acción claveProvisoria, y aplicarla de nuevo los repone", async () => {
    const migracion = migracionDelCambio("_panel_personas");
    const argumentos = await argumentosDeMigracion(payload);
    await payload.db.create({
      collection: "cambios-de-acceso",
      data: { accion: "claveProvisoria", porSistema: true, antes: null, despues: { vence: "2030-01-01T00:00:00.000Z" } },
    });
    expect(await entradasDeClaveProvisoria()).toBe(1);

    for (const posterior of [...POSTERIORES_DE_LA_ACCION].reverse()) await posterior.down(argumentos);
    await migracion.down(argumentos);
    try {
      expect(await columnasNuevasQueExisten()).toEqual([]);
      expect(await elTipoTieneLaAccion()).toBe(false);
      expect(await entradasDeClaveProvisoria()).toBe(0);
    } finally {
      await migracion.up(argumentos);
      for (const posterior of POSTERIORES_DE_LA_ACCION) await posterior.up(argumentos);
    }

    expect(await columnasNuevasQueExisten()).toEqual(COLUMNAS_NUEVAS);
    expect(await elTipoTieneLaAccion()).toBe(true);
    // La del registro del contenido borrado y la de los permisos de altas volvieron a subir después: el tipo tiene otra vez sus valores, al final.
    expect(await valoresDeLaAccion()).toEqual([
      "perfilCreado",
      "perfilEditado",
      "perfilBorrado",
      "perfilesDePersona",
      "alcanceDePersona",
      "claveProvisoria",
      "contenidoBorrado",
      "correoDePersona",
    ]);
  });
});

const CLAVES_DE_PARAMETROS = ["parametros.editar", "parametros.ver"];

/** Si existe la tabla `parametros`, la del global. */
async function existeLaTablaDeParametros(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass('public.parametros') IS NOT NULL AS existe`);
  return rows[0]?.["existe"] === true;
}

/** Los valores de `enum_perfiles_permisos` que son claves de parámetros. */
async function clavesDeParametrosEnElTipo(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT pg_enum.enumlabel AS clave FROM pg_enum
    JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_perfiles_permisos' AND pg_enum.enumlabel LIKE 'parametros.%'
    ORDER BY pg_enum.enumlabel`);
  return rows.map((fila) => String(fila["clave"]));
}

/** Cuántas filas de `perfiles_permisos` guardan una clave de parámetros. */
async function filasConClavesDeParametros(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(
    sql`SELECT count(*)::int AS total FROM perfiles_permisos WHERE value::text LIKE 'parametros.%'`,
  );
  return Number(rows[0]?.["total"]);
}

/** Cuántas columnas del grupo `cobros` tiene hoy la tabla `parametros`. */
async function columnasDeCobrosEnParametros(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'parametros' AND column_name LIKE 'cobros\_%'`);
  return Number(rows[0]?.["total"]);
}

/** Los permisos guardados de ese perfil, ordenados. */
async function permisosGuardados(idDelPerfil: number): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(
    sql`SELECT value::text AS clave FROM perfiles_permisos WHERE parent_id = ${idDelPerfil} ORDER BY value::text`,
  );
  return rows.map((fila) => String(fila["clave"]));
}

describe("global de parámetros", () => {
  it("revertir la migración de parámetros quita el global y las dos claves", async () => {
    const migracion = migracionDelCambio("_parametros");
    const argumentos = await argumentosDeMigracion(payload);
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["parametros.ver", "fotos.ver"] });
    expect(await filasConClavesDeParametros()).toBe(1);

    for (const posterior of [...MIGRACIONES_POSTERIORES_DEL_TIPO].reverse()) await posterior.down(argumentos);
    await migracion.down(argumentos);
    try {
      expect(await existeLaTablaDeParametros()).toBe(false);
      expect(await filasConClavesDeParametros()).toBe(0);
      // El `DELETE` solo toca las dos claves: otro permiso del mismo perfil sigue.
      expect(await permisosGuardados(perfil.id)).toEqual(["fotos.ver"]);
      expect(await clavesDeParametrosEnElTipo()).toEqual([]);
    } finally {
      await migracion.up(argumentos);
      for (const posterior of MIGRACIONES_POSTERIORES_DEL_TIPO) await posterior.up(argumentos);
    }

    expect(await existeLaTablaDeParametros()).toBe(true);
    expect(await clavesDeParametrosEnElTipo()).toEqual(CLAVES_DE_PARAMETROS);
    // La de los parámetros de cobros tiene que haber vuelto a subir después de `_parametros`: sin eso la tabla queda sin sus columnas.
    expect(await columnasDeCobrosEnParametros()).toBe(47);
  });

  it("las migraciones de los parámetros de cobros y de los pedidos de arrepentimiento están entre las posteriores que este test baja y sube", () => {
    const nombres = MIGRACIONES_POSTERIORES_DEL_TIPO.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""));
    expect(nombres).toContain("parametros_de_cobros");
    expect(nombres).toContain("pedidos_de_arrepentimiento");
    expect(nombres).toContain("franja_del_debito_sin_autorizar");
    expect(nombres).toContain("credenciales_de_mercado_pago");
    expect(nombres).toContain("permisos_de_altas_valores");
    expect(nombres).toContain("parametros_de_altas");
  });
});
