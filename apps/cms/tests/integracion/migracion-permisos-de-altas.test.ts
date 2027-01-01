import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { migrations } from "@/migrations";
import { COLUMNAS_CON_VALORES_NUEVOS, comprobarQueNingunaFilaUsaLosValoresNuevos } from "@/migrations/20261229_034427_permisos_de_altas_valores";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearPerfil, crearProducto, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los permisos de altas (tarea 3 del proyecto del alta con vista previa, D71 y D73): `altas.ver` y `altas.administrar` en
 * el tipo de los permisos de un perfil y `correoDePersona` en el de la acción del registro de cambios de acceso. Es la última registrada,
 * la primera que baja: su `down()` corre las negativas de toda la tanda (que trae la suya primera) y después la propia, y se niega sin
 * tocar nada con un perfil que use un permiso o con una entrada `correoDePersona` en el registro (D55). La negativa propia, sin la de la
 * tanda, se prueba en `migracion-permisos-de-altas-sin-la-tanda.test.ts`.
 */

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const ALTAS = migracionDelTramo(migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"), "_permisos_de_altas_valores");
const CREDENCIALES = migracionDelTramo(migracionesEntre("_credenciales_de_mercado_pago", "_credenciales_de_mercado_pago"), "_credenciales_de_mercado_pago");
const CLAVES_NUEVAS = ["altas.ver", "altas.administrar"];

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo y cada valor de cada tipo enumerado, en su orden. */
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
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = ${tipo} ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

describe("la migración de los permisos de altas", () => {
  it("va después de las credenciales de Mercado Pago y antes de los parámetros del alta, de la colección de altas y de las cinco del rediseño de los sitios, que bajan antes", () => {
    expect(migrations.at(-13)?.name.endsWith("_parametros_de_altas")).toBe(true);
    expect(migrations.at(-12)?.name.endsWith("_coleccion_de_altas")).toBe(true);
    expect(migrations.at(-11)?.name.endsWith("_rediseno_productos")).toBe(true);
    expect(migrations.at(-10)?.name.endsWith("_rediseno_valores")).toBe(true);
    expect(migrations.at(-9)?.name.endsWith("_rediseno_portada")).toBe(true);
    expect(migrations.at(-8)?.name.endsWith("_rediseno_secciones")).toBe(true);
    expect(migrations.at(-7)?.name.endsWith("_rediseno_contador")).toBe(true);
    expect(migrations.at(-5)?.name.endsWith("_bloques_de_axs_1")).toBe(true);
    expect(migrations.at(-4)?.name.endsWith("_bloques_de_axs_2")).toBe(true);
    expect(migrations.at(-6)?.name.endsWith("_molde_axs_valores")).toBe(true);
    expect(migrations.at(-14)?.name).toBe(ALTAS.name);
    expect(migrations.at(-15)?.name).toBe(CREDENCIALES.name);
    expect(ALTAS.name.endsWith("_permisos_de_altas_valores")).toBe(true);
    expect(ALTAS.name.endsWith("_altas")).toBe(false);
  });

  it("suma los dos permisos al final del tipo de los permisos y la acción al final del tipo del registro", async () => {
    const permisos = await valoresDe("enum_perfiles_permisos");
    expect(permisos.slice(-CLAVES_NUEVAS.length)).toEqual(CLAVES_NUEVAS);
    expect(permisos.slice(0, -CLAVES_NUEVAS.length).some((valor) => CLAVES_NUEVAS.includes(valor))).toBe(false);
    const acciones = await valoresDe("enum_cambios_de_acceso_accion");
    expect(acciones.slice(-2)).toEqual(["contenidoBorrado", "correoDePersona"]);
  });

  it("la comprobación de valores mira cada columna que usa cada tipo", async () => {
    for (const { tipo } of COLUMNAS_CON_VALORES_NUEVOS) {
      const { rows } = await payload.db.drizzle.execute(sql`
        SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND udt_name = ${tipo}`);
      const enLaBase = rows.map((fila) => `${String(fila["table_name"])}.${String(fila["column_name"])}`).sort();
      expect(enLaBase.length, tipo).toBeGreaterThan(0);
      expect(
        COLUMNAS_CON_VALORES_NUEVOS.filter((columna) => columna.tipo === tipo)
          .map(({ tabla, columna }) => `${tabla}.${columna}`)
          .sort(),
        tipo,
      ).toEqual(enLaBase);
    }
  });

  it("revertir sin datos quita los valores de los dos tipos, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await ALTAS.down(argumentos);
    let revertido: { permisos: string[]; acciones: string[] };
    try {
      revertido = { permisos: await valoresDe("enum_perfiles_permisos"), acciones: await valoresDe("enum_cambios_de_acceso_accion") };
    } finally {
      await ALTAS.up(argumentos);
    }

    expect(revertido.permisos.filter((valor) => CLAVES_NUEVAS.includes(valor))).toEqual([]);
    expect(revertido.permisos.at(-1)).toBe("cupones.editar");
    expect(revertido.acciones).not.toContain("correoDePersona");
    expect(revertido.acciones.at(-1)).toBe("contenidoBorrado");
    expect(await esquema()).toEqual(antes);
  });

  it("revertir la tanda con un perfil que usa altas.ver se niega sin cambiar nada", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["altas.ver"] });
    const argumentos = await argumentosDeMigracion(payload);
    try {
      const antes = await esquema();
      const mensaje = "la tabla «perfiles_permisos» usa el valor «altas.ver» en «value»";
      await expect(ALTAS.down(argumentos)).rejects.toThrow(mensaje);
      expect(await esquema()).toEqual(antes);
      // Su negativa está en la tanda: la anterior también se niega, antes de tocar nada.
      await expect(CREDENCIALES.down(argumentos)).rejects.toThrow(mensaje);
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("revertir con un perfil que usa altas.administrar se niega, y la comprobación sola nombra el valor que encontró", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["altas.administrar"] });
    const argumentos = await argumentosDeMigracion(payload);
    try {
      const antes = await esquema();
      await expect(ALTAS.down(argumentos)).rejects.toThrow(/la tabla «perfiles_permisos» usa el valor «altas\.(ver|administrar)» en «value»/);
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("revertir con una entrada correoDePersona en cambios-de-acceso se niega sin cambiar nada (D73)", async () => {
    const entrada = await payload.db.create({
      collection: "cambios-de-acceso",
      data: { accion: "correoDePersona", correoDelAutor: "lucia@ejemplo.invalid", correoDeLaPersona: "ana@ejemplo.invalid", antes: null, despues: null, porSistema: false },
    });
    const argumentos = await argumentosDeMigracion(payload);
    try {
      const antes = await esquema();
      const mensaje = "la tabla «cambios_de_acceso» usa el valor «correoDePersona» en «accion»";
      await expect(ALTAS.down(argumentos)).rejects.toThrow(mensaje);
      expect(await esquema()).toEqual(antes);
      await expect(CREDENCIALES.down(argumentos)).rejects.toThrow(mensaje);
      expect(await esquema()).toEqual(antes);
      // La comprobación sola no cuenta las entradas de otras acciones.
      await payload.db.deleteOne({ collection: "cambios-de-acceso", where: { id: { equals: entrada.id } } });
      const otra = await payload.db.create({
        collection: "cambios-de-acceso",
        data: { accion: "contenidoBorrado", correoDelAutor: "lucia@ejemplo.invalid", antes: null, despues: null, porSistema: false },
      });
      try {
        await expect(comprobarQueNingunaFilaUsaLosValoresNuevos(argumentos.db)).resolves.toBeUndefined();
      } finally {
        await payload.db.deleteOne({ collection: "cambios-de-acceso", where: { id: { equals: otra.id } } });
      }
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteMany({ collection: "cambios-de-acceso", where: { id: { equals: entrada.id } } }));
    }
  });

  it("empieza por las negativas de la tanda: con un producto cargado se niega por él, antes de tocar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Rosé" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();
    try {
      await expect(ALTAS.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos");
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
