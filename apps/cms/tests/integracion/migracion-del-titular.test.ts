import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import {
  NOMBRE_ANTERIOR_DE_LA_TITULAR,
  NOMBRE_DE_LA_TITULAR,
  crearClienta,
  crearDuena,
  obtenerPayloadDeTest,
  perfilDuena,
  perfilDuenoDeAxs,
  perfilEditora,
} from "../soporte/fabricas";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El perfil protegido de quien es titular de un cliente deja de llamarse «Dueña» y pasa a «Titular»
 * (el nombre y la descripción guardados; la clave interna `duenaClienta` no cambia). La migración
 * lo busca por su clave y deja intactos los demás perfiles y a las personas que lo tienen.
 */

const DESCRIPCION_ANTERIOR = "Todos los permisos de una clienta. No se edita ni se borra.";
const DESCRIPCION_NUEVA = "Todos los permisos de un cliente. No se edita ni se borra.";

const MIGRACION = migracionDelTramo(
  migracionesEntre("_titular_en_lugar_de_duena", "_titular_en_lugar_de_duena"),
  "_titular_en_lugar_de_duena",
);

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Nombre y descripción guardados del perfil con esa clave, leídos directo de la tabla. */
async function guardadoDe(clave: string): Promise<{ nombre: string; descripcion: string | null }> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT nombre, descripcion FROM perfiles WHERE clave = ${clave}`);
  if (!rows[0]) throw new Error(`No hay ningún perfil con la clave ${clave}`);
  return { nombre: String(rows[0]["nombre"]), descripcion: rows[0]["descripcion"] === null ? null : String(rows[0]["descripcion"]) };
}

describe("el perfil de quien es titular de un cliente", () => {
  it("después de migrar se llama «Titular», con su descripción nueva", async () => {
    const perfil = await perfilDuena();

    expect(await guardadoDe(perfil.clave ?? "")).toEqual({ nombre: NOMBRE_DE_LA_TITULAR, descripcion: DESCRIPCION_NUEVA });
  });

  it("revertir la migración devuelve el nombre y la descripción de antes, y aplicarla de nuevo los vuelve a cambiar", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const perfil = await perfilDuena();
    const clave = perfil.clave ?? "";

    await MIGRACION.down(argumentos);
    try {
      expect(await guardadoDe(clave)).toEqual({ nombre: NOMBRE_ANTERIOR_DE_LA_TITULAR, descripcion: DESCRIPCION_ANTERIOR });
    } finally {
      await MIGRACION.up(argumentos);
    }

    expect(await guardadoDe(clave)).toEqual({ nombre: NOMBRE_DE_LA_TITULAR, descripcion: DESCRIPCION_NUEVA });
  });

  it("aplicarla de nuevo sobre la base ya migrada no cambia nada, y un nombre cambiado a mano no se pisa", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const clave = (await perfilDuena()).clave ?? "";

    await MIGRACION.up(argumentos);
    expect(await guardadoDe(clave)).toEqual({ nombre: NOMBRE_DE_LA_TITULAR, descripcion: DESCRIPCION_NUEVA });

    await payload.db.drizzle.execute(sql`UPDATE perfiles SET nombre = 'Otro nombre' WHERE clave = ${clave}`);
    try {
      await MIGRACION.up(argumentos);
      await MIGRACION.down(argumentos);
      expect((await guardadoDe(clave)).nombre).toBe("Otro nombre");
    } finally {
      await payload.db.drizzle.execute(sql`UPDATE perfiles SET nombre = ${NOMBRE_DE_LA_TITULAR} WHERE clave = ${clave}`);
    }
  });

  it("no toca a los otros perfiles protegidos ni al de la Editora, en ninguno de los dos sentidos", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = {
      dueno: await guardadoDe((await perfilDuenoDeAxs()).clave ?? ""),
      editora: (await perfilEditora()).nombre,
    };

    await MIGRACION.down(argumentos);
    try {
      expect(await guardadoDe((await perfilDuenoDeAxs()).clave ?? "")).toEqual(antes.dueno);
      expect((await perfilEditora()).nombre).toBe(antes.editora);
    } finally {
      await MIGRACION.up(argumentos);
    }

    expect(await guardadoDe((await perfilDuenoDeAxs()).clave ?? "")).toEqual(antes.dueno);
    expect((await perfilEditora()).nombre).toBe(antes.editora);
  });

  it("las personas que tienen el perfil lo conservan al revertir y al aplicar", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const titular = await crearDuena(await crearClienta());
    const perfil = await perfilDuena();

    const perfilesDe = async () =>
      (await payload.findByID({ collection: "usuarios", id: titular.id, depth: 0, overrideAccess: true })).perfiles;

    await MIGRACION.down(argumentos);
    try {
      expect(await perfilesDe()).toEqual([perfil.id]);
    } finally {
      await MIGRACION.up(argumentos);
    }
    expect(await perfilesDe()).toEqual([perfil.id]);
  });
});
