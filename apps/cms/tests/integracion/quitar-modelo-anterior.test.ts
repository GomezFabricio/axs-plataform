import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterAll, describe, expect, it } from "vitest";
import { quitarModeloAnterior } from "@/scripts/quitarModeloAnterior";
import { crearBaseConElEsquemaAnterior, rolAnterior } from "../soporte/fabricas";
import type { BaseDeTest } from "../soporte/fabricas";

/**
 * `permisos:quitar-modelo-anterior`: en una base que maneja `push`, quita las columnas y el tipo del
 * modelo anterior antes de que arranque el código nuevo, para que `push` no tenga nada que emparejar
 * y no pregunte. Habla con la base directo, sin Payload. Cada test arma su base con el esquema
 * anterior (nunca `axs_cms`) y la borra al terminar.
 */

const bases: BaseDeTest[] = [];

afterAll(async () => {
  for (const base of bases) await base.borrar();
});

const PERSONAS = [
  { email: "dueno@anterior.test", administra: true, clienta: null },
  { email: "editora@anterior.test", administra: false, clienta: "Sabrina" },
  { email: "suelta@anterior.test", administra: false, clienta: null },
];

async function basePush(): Promise<BaseDeTest> {
  const base = await crearBaseConElEsquemaAnterior({ manejo: "push", clientas: ["Sabrina"], personas: PERSONAS });
  bases.push(base);
  return base;
}

/**
 * Lo que queda del modelo anterior: columnas de `usuarios`, el tipo, la clave foránea y el índice, y
 * las tablas del bloqueo de documentos, que la base migrada tampoco tiene.
 */
async function loQueQueda(base: BaseDeTest): Promise<string[]> {
  const filas = await base.consultar(`
    SELECT 'columna ' || column_name AS cosa FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'usuarios' AND column_name IN ('rol', 'clienta_id')
    UNION ALL SELECT 'tipo ' || typname FROM pg_type WHERE typname = 'enum_usuarios_rol'
    UNION ALL SELECT 'restricción ' || conname FROM pg_constraint WHERE conname = 'usuarios_clienta_id_clientas_id_fk'
    UNION ALL SELECT 'índice ' || indexname FROM pg_indexes WHERE indexname = 'usuarios_clienta_idx'
    UNION ALL SELECT 'tabla ' || table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name IN ('payload_locked_documents', 'payload_locked_documents_rels')
`);
  return filas.map((fila) => String(fila["cosa"])).sort();
}

const TODO_EL_MODELO_ANTERIOR = [
  "columna clienta_id",
  "columna rol",
  "restricción usuarios_clienta_id_clientas_id_fk",
  "tipo enum_usuarios_rol",
  "índice usuarios_clienta_idx",
  "tabla payload_locked_documents",
  "tabla payload_locked_documents_rels",
].sort();

async function correos(base: BaseDeTest): Promise<string[]> {
  return (await base.consultar(`SELECT email FROM usuarios ORDER BY email`)).map((fila) => String(fila["email"]));
}

describe("quitarModeloAnterior", () => {
  it("sin confirmar, lista a cada persona con su rol y su clienta, dice lo que quitaría y no cambia nada", async () => {
    const base = await basePush();

    const resultado = await quitarModeloAnterior(base.url, { confirmar: false });

    expect(resultado.quitado).toBe(false);
    expect(resultado.personas).toEqual(
      [...PERSONAS]
        .sort((a, b) => a.email.localeCompare(b.email))
        .map((persona) => ({
          correo: persona.email,
          rol: rolAnterior(persona.administra),
          clienta: persona.clienta,
          sinPerfil: true,
        })),
    );
    expect(resultado.porQuitar).toEqual([
      'la restricción "usuarios_clienta_id_clientas_id_fk"',
      'el índice "usuarios_clienta_idx"',
      'la columna "rol" de usuarios',
      'la columna "clienta_id" de usuarios',
      'el tipo "enum_usuarios_rol"',
      'la tabla "payload_locked_documents"',
      'la tabla "payload_locked_documents_rels"',
    ]);
    expect(await loQueQueda(base)).toEqual(TODO_EL_MODELO_ANTERIOR);
  });

  it("con confirmar, quita las columnas, el tipo, la clave foránea, el índice y las tablas de los bloqueos, y las personas siguen", async () => {
    const base = await basePush();

    const resultado = await quitarModeloAnterior(base.url, { confirmar: true });

    expect(resultado.quitado).toBe(true);
    expect(resultado.personas.map((persona) => persona.correo)).toEqual(PERSONAS.map((p) => p.email).sort());
    expect(await loQueQueda(base)).toEqual([]);
    expect(await correos(base)).toEqual(PERSONAS.map((p) => p.email).sort());
  });

  it("correrlo dos veces no hace nada la segunda vez", async () => {
    const base = await basePush();
    await quitarModeloAnterior(base.url, { confirmar: true });

    const segunda = await quitarModeloAnterior(base.url, { confirmar: true });

    expect(segunda).toEqual(expect.objectContaining({ quitado: false, porQuitar: [], personas: [] }));
    expect(await correos(base)).toEqual(PERSONAS.map((p) => p.email).sort());
  });

  it("si solo quedan las tablas de los bloqueos, las quita sin listar a las personas", async () => {
    // Una base contraída con la versión anterior del comando, que no quitaba los bloqueos.
    const base = await basePush();
    await base.consultar(`
      ALTER TABLE "usuarios" DROP CONSTRAINT "usuarios_clienta_id_clientas_id_fk";
      DROP INDEX "usuarios_clienta_idx";
      ALTER TABLE "usuarios" DROP COLUMN "rol";
      ALTER TABLE "usuarios" DROP COLUMN "clienta_id";
      DROP TYPE "public"."enum_usuarios_rol";`);

    const resultado = await quitarModeloAnterior(base.url, { confirmar: true });

    expect(resultado).toEqual(
      expect.objectContaining({
        quitado: true,
        personas: [],
        porQuitar: [`la tabla "payload_locked_documents"`, `la tabla "payload_locked_documents_rels"`],
      }),
    );
    expect(await loQueQueda(base)).toEqual([]);
    expect(await correos(base)).toEqual(PERSONAS.map((p) => p.email).sort());
  });

  it("quien ya tiene un perfil en el modelo nuevo no aparece como sin perfil", async () => {
    const base = await basePush();
    await base.consultar(`
      CREATE TABLE "usuarios_rels" ("id" serial PRIMARY KEY, "parent_id" integer NOT NULL, "path" varchar NOT NULL, "perfiles_id" integer);
      INSERT INTO "usuarios_rels" ("parent_id", "path", "perfiles_id")
        SELECT "id", 'perfiles', 1 FROM "usuarios" WHERE "email" = 'editora@anterior.test'`);

    const { personas } = await quitarModeloAnterior(base.url, { confirmar: false });

    expect(personas.filter((persona) => persona.sinPerfil).map((persona) => persona.correo)).toEqual([
      "dueno@anterior.test",
      "suelta@anterior.test",
    ]);
  });

  it("se niega en una base que manejan las migraciones, dice por qué y no cambia nada", async () => {
    const base = await crearBaseConElEsquemaAnterior({ manejo: "migraciones", personas: PERSONAS });
    bases.push(base);

    await expect(quitarModeloAnterior(base.url, { confirmar: true })).rejects.toThrow(
      "Esta base la manejan las migraciones (tiene 1 aplicada): ahí quita rol y clienta la migración 20261214_053036_quitar_rol_y_clienta, y las tablas de los bloqueos la 20261215_010620_sin_bloqueo_de_documentos, con `pnpm --filter @axs/cms migrate`. No se cambió nada.",
    );
    expect(await loQueQueda(base)).toEqual(TODO_EL_MODELO_ANTERIOR);
  });

  it("se niega si la base no tiene registro de migraciones, dice por qué y no cambia nada", async () => {
    const base = await crearBaseConElEsquemaAnterior({ manejo: "ninguno", personas: PERSONAS });
    bases.push(base);

    await expect(quitarModeloAnterior(base.url, { confirmar: true })).rejects.toThrow(
      "Esta base no tiene la tabla payload_migrations: no se sabe si la maneja push o las migraciones. No se cambió nada.",
    );
    expect(await loQueQueda(base)).toEqual(TODO_EL_MODELO_ANTERIOR);
  });

  it("si algo falla a mitad de camino no queda nada a medias: todo va en una transacción", async () => {
    const base = await basePush();
    // Otra columna que usa el tipo: el DROP TYPE, que va último, falla después de las columnas.
    await base.consultar(`CREATE TABLE "otra" ("valor" "enum_usuarios_rol")`);

    await expect(quitarModeloAnterior(base.url, { confirmar: true })).rejects.toThrow();

    expect(await loQueQueda(base)).toEqual(TODO_EL_MODELO_ANTERIOR);
  });
});

/** El punto de entrada, con la misma línea que dice la cabecera de `src/scripts/quitar.ts`. */
describe("el comando permisos:quitar-modelo-anterior", () => {
  const RAIZ_DEL_REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
  const correr = promisify(execFile);

  async function comando(base: BaseDeTest, argumentos: string[]): Promise<{ codigo: number; salida: string }> {
    try {
      const { stdout, stderr } = await correr(
        "pnpm",
        ["--filter", "@axs/cms", "permisos:quitar-modelo-anterior", ...argumentos],
        { cwd: RAIZ_DEL_REPO, env: { ...process.env, DATABASE_URI: base.url } },
      );
      return { codigo: 0, salida: `${stdout}${stderr}` };
    } catch (error) {
      const { code, stdout, stderr } = error as { code?: number; stdout?: string; stderr?: string };
      return { codigo: typeof code === "number" ? code : -1, salida: `${stdout ?? ""}${stderr ?? ""}` };
    }
  }

  it("sin --confirmar solo dice lo que haría", async () => {
    const base = await basePush();

    const { codigo, salida } = await comando(base, []);

    expect(codigo).toBe(0);
    expect(salida).toContain(`- editora@anterior.test: rol ${rolAnterior(false)}, clienta Sabrina.`);
    expect(salida).toContain(`- dueno@anterior.test: rol ${rolAnterior(true)}, sin clienta.`);
    expect(salida).toContain(
      "Quedan sin perfil hasta que se les asigne uno: dueno@anterior.test, editora@anterior.test, suelta@anterior.test.",
    );
    expect(salida).toContain(
      'Se quitaría: la restricción "usuarios_clienta_id_clientas_id_fk", el índice "usuarios_clienta_idx", la columna "rol" de usuarios, la columna "clienta_id" de usuarios, el tipo "enum_usuarios_rol", la tabla "payload_locked_documents", la tabla "payload_locked_documents_rels".',
    );
    expect(salida).toContain("No se cambió nada. Para quitarlo, volver a correrlo con -- --confirmar.");
    expect(await loQueQueda(base)).toEqual(TODO_EL_MODELO_ANTERIOR);
  }, 60_000);

  it("si solo quedan las tablas de los bloqueos, no lista a las personas", async () => {
    const base = await basePush();
    await quitarModeloAnterior(base.url, { confirmar: true });
    await base.consultar(`CREATE TABLE "payload_locked_documents" ("id" serial PRIMARY KEY NOT NULL)`);

    const { codigo, salida } = await comando(base, []);

    expect(codigo).toBe(0);
    expect(salida).not.toContain("Personas, con el rol y la clienta del modelo anterior:");
    expect(salida).not.toContain("Quedan sin perfil");
    expect(salida).toContain('Se quitaría: la tabla "payload_locked_documents".');
  }, 60_000);

  it("con -- --confirmar lo quita y lo dice, y la segunda vez no hay nada que hacer", async () => {
    const base = await basePush();

    const primera = await comando(base, ["--", "--confirmar"]);
    const segunda = await comando(base, ["--", "--confirmar"]);

    expect(primera.codigo).toBe(0);
    expect(primera.salida).toContain("Hecho, en una sola transacción: se quitó la restricción");
    expect(await loQueQueda(base)).toEqual([]);
    expect(segunda).toEqual({
      codigo: 0,
      salida: expect.stringContaining("No queda nada del modelo anterior en esta base: no hay nada que hacer."),
    });
  }, 60_000);

  it("en una base de migraciones se niega y sale con 1", async () => {
    const base = await crearBaseConElEsquemaAnterior({ manejo: "migraciones", personas: PERSONAS });
    bases.push(base);

    const { codigo, salida } = await comando(base, ["--", "--confirmar"]);

    expect(codigo).toBe(1);
    expect(salida).toContain("Esta base la manejan las migraciones");
    expect(await loQueQueda(base)).toEqual(TODO_EL_MODELO_ANTERIOR);
  }, 60_000);
});
