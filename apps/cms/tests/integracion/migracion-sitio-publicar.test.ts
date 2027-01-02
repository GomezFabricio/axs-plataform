import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { puede } from "@/permisos/motor";
import { resolverPersona } from "@/permisos/persona";
import {
  crearClienta,
  crearDuena,
  obtenerPayloadDeTest,
  perfilDuena,
  perfilDuenoDeAxs,
  perfilEditora,
  peticionDe,
} from "../soporte/fabricas";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El permiso `sitio.publicar` se suma en dos migraciones: la de esquema agrega el valor al tipo enumerado de los
 * permisos de un perfil, y la de datos se lo da a todo perfil que ya tenía `sitio.editar` (hoy editar es publicar:
 * nadie termina pudiendo menos). Van aparte porque Postgres no deja usar un valor enumerado nuevo en la misma
 * transacción que lo agrega.
 */

const MIGRACIONES = migracionesEntre("_permiso_sitio_publicar", "_datos_sitio_publicar");
const ESQUEMA = migracionDelTramo(MIGRACIONES, "_permiso_sitio_publicar");
const DATOS = migracionDelTramo(MIGRACIONES, "_datos_sitio_publicar");

/**
 * Las migraciones que vinieron después y también tocan el tipo de los permisos: las de `productos.*` (tarea 2 del molde de
 * perfumerías) y la de los permisos de cobros (tarea 3 del proyecto de cobros). El `down()` de `permiso_sitio_publicar` rearma el
 * tipo con una lista fija y falla si alguna fila guarda un valor de después: en una reversión de verdad se deshacen primero las más nuevas, y este test lo hace igual.
 */
const POSTERIORES_DEL_TIPO = [
  ...migracionesEntre("_productos_permisos_valores", "_productos_permisos_datos"),
  ...migracionesEntre("_cobros_permisos_valores", "_cobros_permisos_valores"),
  // La de las credenciales de Mercado Pago (tarea 25 del proyecto de cobros, D92) suma `cobros.configurarCredenciales` al mismo tipo.
  ...migracionesEntre("_credenciales_de_mercado_pago", "_credenciales_de_mercado_pago"),
  // La de los permisos de altas (tarea 3 del proyecto del alta con vista previa, D71) suma `altas.ver` y `altas.administrar` al mismo tipo.
  ...migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"),
];

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/**
 * Revierte las dos (la de datos primero), corre `durante` y las deja aplicadas aunque falle: si `durante` ya las
 * aplicó, no las repite.
 */
async function conLasMigracionesRevertidas(durante: () => Promise<void>): Promise<void> {
  const argumentos = await argumentosDeMigracion(payload);
  for (const posterior of [...POSTERIORES_DEL_TIPO].reverse()) await posterior.down(argumentos);
  await DATOS.down(argumentos);
  await ESQUEMA.down(argumentos);
  try {
    await durante();
  } finally {
    if (!(await valoresDelTipo()).includes("sitio.publicar")) await ESQUEMA.up(argumentos);
    await DATOS.up(argumentos);
    for (const posterior of POSTERIORES_DEL_TIPO) await posterior.up(argumentos);
  }
}

async function aplicarLasDos(): Promise<void> {
  const argumentos = await argumentosDeMigracion(payload);
  await ESQUEMA.up(argumentos);
  await DATOS.up(argumentos);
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

/** Los permisos guardados de cada perfil, por nombre, ordenados. */
async function permisosGuardados(): Promise<Record<string, string[]>> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT perfiles.nombre AS nombre, perfiles_permisos.value::text AS permiso
    FROM perfiles LEFT JOIN perfiles_permisos ON perfiles_permisos.parent_id = perfiles.id
    ORDER BY perfiles.nombre, perfiles_permisos.value::text`);
  const porPerfil: Record<string, string[]> = {};
  for (const fila of rows) {
    const lista = (porPerfil[String(fila["nombre"])] ??= []);
    if (fila["permiso"] !== null) lista.push(String(fila["permiso"]));
  }
  return porPerfil;
}

async function valoresDelTipo(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = 'enum_perfiles_permisos' ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

describe("el permiso sitio.publicar", () => {
  it("el tipo de los permisos de un perfil lo tiene, y al revertir lo pierde", async () => {
    expect(await valoresDelTipo()).toContain("sitio.publicar");

    await conLasMigracionesRevertidas(async () => {
      expect(await valoresDelTipo()).not.toContain("sitio.publicar");
      expect(await valoresDelTipo()).toContain("sitio.editar");
    });

    expect(await valoresDelTipo()).toContain("sitio.publicar");
  });

  it("todo perfil con sitio.editar recibe sitio.publicar, la Editora incluida, y uno sin sitio.editar no", async () => {
    // Los nombres son únicos: `permisosGuardados` junta por nombre y la base se comparte dentro del archivo.
    const sufijo = Date.now();
    const nombres = {
      edita: `Con edición del sitio ${sufijo}`,
      soloMira: `Solo mira el sitio ${sufijo}`,
      sinNada: `Sin nada del sitio ${sufijo}`,
      sinPermisos: `Sin ningún permiso ${sufijo}`,
    };
    await conLasMigracionesRevertidas(async () => {
      await perfilGuardado(nombres.edita, ["sitio.editar", "sitio.ver", "fotos.ver", "videos.ver"]);
      await perfilGuardado(nombres.soloMira, ["sitio.ver"]);
      await perfilGuardado(nombres.sinNada, ["fotos.ver"]);
      await perfilGuardado(nombres.sinPermisos, []);
      await aplicarLasDos();
    });

    const guardados = await permisosGuardados();
    expect(guardados[nombres.edita]).toContain("sitio.publicar");
    expect(guardados[nombres.soloMira]).not.toContain("sitio.publicar");
    expect(guardados[nombres.sinNada]).not.toContain("sitio.publicar");
    expect(guardados[nombres.sinPermisos]).toEqual([]);
    expect(guardados[(await perfilEditora()).nombre]).toContain("sitio.publicar");
  });

  it("las filas de un perfil que la recibe quedan en el orden alfabético que deja el hook de perfiles", async () => {
    let filas: string[] = [];
    await conLasMigracionesRevertidas(async () => {
      const nombre = `Orden de ${Date.now()}`;
      await perfilGuardado(nombre, ["videos.ver", "sitio.editar", "fotos.ver", "sitio.ver"]);
      await aplicarLasDos();
      // Se lee antes de que vuelvan las posteriores, que le suman las suyas.
      const { rows } = await payload.db.drizzle.execute(sql`
        SELECT perfiles_permisos.value::text AS permiso FROM perfiles_permisos
        JOIN perfiles ON perfiles.id = perfiles_permisos.parent_id
        WHERE perfiles.nombre = ${nombre} ORDER BY perfiles_permisos."order"`);
      filas = rows.map((fila) => String(fila["permiso"]));
    });

    expect(filas).toEqual(["fotos.ver", "sitio.editar", "sitio.publicar", "sitio.ver", "videos.ver"]);
  });

  it("los perfiles dueños no guardan permisos, y la Titular lo tiene por su clave", async () => {
    const guardados = await permisosGuardados();
    const duena = await crearDuena(await crearClienta());

    expect(guardados[(await perfilDuenoDeAxs()).nombre]).toEqual([]);
    expect(guardados[(await perfilDuena()).nombre]).toEqual([]);
    expect(puede(await resolverPersona(await peticionDe(duena)), "sitio.publicar")).toBe(true);
  });

  it("aplicar la de datos dos veces no repite la fila", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await permisosGuardados();

    await DATOS.up(argumentos);

    expect(await permisosGuardados()).toEqual(antes);
  });

  it("revertir y volver a aplicar deja lo mismo, y revertir quita todas las filas sitio.publicar", async () => {
    const antes = await permisosGuardados();

    await conLasMigracionesRevertidas(async () => {
      const { rows } = await payload.db.drizzle.execute(
        sql`SELECT count(*)::int AS total FROM perfiles_permisos WHERE value::text = 'sitio.publicar'`,
      );
      expect(Number(rows[0]?.["total"])).toBe(0);
    });

    expect(await permisosGuardados()).toEqual(antes);
  });
});
