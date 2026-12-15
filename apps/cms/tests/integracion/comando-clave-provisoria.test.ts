import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CambiosDeAcceso as Entrada, Usuario } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { claveProvisoriaPorCorreo } from "@/scripts/claveProvisoriaPorCorreo";
import {
  crearAdministradorAxs,
  crearBaseConElEsquemaDeHoy,
  crearClienta,
  crearEditora,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
} from "../soporte/fabricas";
import type { BaseDeTest, UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * El comando `permisos:clave-provisoria` (diseño del panel por espacios, sección 6): le pone una
 * contraseña provisoria a la persona de un correo y la imprime. Es para el dueño que olvida la suya,
 * al que nadie puede restablecer desde el panel, y no tiene ruta HTTP. Hace lo mismo que restablecer
 * (`aplicarClaveProvisoria`) como el actor de sistema. Cada test crea sus propios datos.
 */

const FORMA_DE_LA_CLAVE = /^[a-z]+-\d{4}-[a-z]+$/;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** La marca de elegir la nueva, tal como quedó en la fila de `usuarios`. */
async function marcaDe(persona: Pick<Usuario, "id">): Promise<unknown> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT debe_cambiar_clave FROM usuarios WHERE id = ${persona.id}`);
  return rows[0]?.["debe_cambiar_clave"];
}

/** Si entra con esa clave, con `payload.login` (ruling L5 del preflight). */
async function entraCon(persona: Pick<Usuario, "email">, clave: string): Promise<boolean> {
  return payload.login({ collection: "usuarios", data: { email: persona.email, password: clave } }).then(
    (resultado) => Boolean(resultado.token),
    () => false,
  );
}

async function cuantasEntradas(): Promise<number> {
  return (await payload.count({ collection: "cambios-de-acceso", overrideAccess: true })).totalDocs;
}

async function entradasDe(persona: Pick<Usuario, "id">): Promise<Entrada[]> {
  const { docs } = await payload.find({
    collection: "cambios-de-acceso",
    where: { persona: { equals: persona.id }, accion: { equals: "claveProvisoria" } },
    sort: "id",
    depth: 0,
    pagination: false,
    overrideAccess: true,
  });
  return docs;
}

describe("claveProvisoriaPorCorreo", () => {
  it("le pone una provisoria a la persona de ese correo y la devuelve", async () => {
    const persona = await crearEditora(await crearClienta());
    const antes = Date.now();

    const resultado = await claveProvisoriaPorCorreo(payload, persona.email);

    if (!resultado) throw new Error("No encontró a la persona del correo");
    expect(resultado.clave).toMatch(FORMA_DE_LA_CLAVE);
    expect(resultado.horas).toBe(24);
    expect(resultado.vence.getTime()).toBeGreaterThanOrEqual(antes + 24 * 60 * 60 * 1000);
    expect(await marcaDe(persona)).toBe(true);
    expect(await entraCon(persona, resultado.clave)).toBe(true);
    expect(await entraCon(persona, persona.clave)).toBe(false);
  });

  it("sirve para el único Dueño de Axs, al que nadie restablece desde el panel", async () => {
    const dueno = await crearAdministradorAxs();
    const editaPersonas = await crearPerfil({ tipo: "axs", permisos: ["personas.ver", "personas.editar"] });
    const deAxs = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [editaPersonas] });

    const desdeElPanel = await pedir("POST", `/api/usuarios/${dueno.id}/clave-provisoria`, { como: deAxs });
    expect(desdeElPanel.status).toBe(403);
    expect(await marcaDe(dueno)).toBe(false);

    const resultado = await claveProvisoriaPorCorreo(payload, dueno.email);

    if (!resultado) throw new Error("No encontró al Dueño de Axs");
    expect(await marcaDe(dueno)).toBe(true);
    expect(await entraCon(dueno, resultado.clave)).toBe(true);
  });

  it("la entrada del registro dice que lo hizo el sistema", async () => {
    const persona = await crearEditora(await crearClienta());

    const resultado = await claveProvisoriaPorCorreo(payload, persona.email);

    if (!resultado) throw new Error("No encontró a la persona del correo");
    const entradas = await entradasDe(persona);
    expect(entradas).toHaveLength(1);
    const [entrada] = entradas;
    expect({
      porSistema: entrada?.porSistema,
      autor: entrada?.autor ?? null,
      correoDelAutor: entrada?.correoDelAutor,
      antes: entrada?.antes,
      despues: entrada?.despues,
    }).toEqual({
      porSistema: true,
      autor: null,
      correoDelAutor: ACTOR_DE_SISTEMA.email,
      antes: null,
      despues: { vence: resultado.vence.toISOString() },
    });
    expect(JSON.stringify(entrada)).not.toContain(resultado.clave);
  });

  it("el correo se compara como lo guarda Payload", async () => {
    const persona = await crearEditora(await crearClienta());
    await payload.update({
      collection: "usuarios",
      id: persona.id,
      data: { email: "admin-x@prueba.test" },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    const resultado = await claveProvisoriaPorCorreo(payload, "  ADMIN-x@Prueba.Test ");

    if (!resultado) throw new Error("No encontró a la persona del correo");
    expect(await marcaDe(persona)).toBe(true);
    expect(await entraCon({ email: "admin-x@prueba.test" }, resultado.clave)).toBe(true);
  });

  it("un correo que no existe no cambia nada", async () => {
    const antes = await cuantasEntradas();

    const resultado = await claveProvisoriaPorCorreo(payload, "nadie@prueba.test");

    expect(resultado).toBeNull();
    expect(await cuantasEntradas()).toBe(antes);
  });
});

/**
 * El punto de entrada, como lo corre quien lo necesita: la línea de la cabecera de
 * `src/scripts/claveProvisoria.ts`, contra la base de este archivo, en un proceso aparte (ruling L5 del
 * preflight, como `adoptar-permisos.test.ts`). `NODE_ENV=test` deja a Payload sin `push`.
 */
describe("el comando permisos:clave-provisoria", () => {
  const RAIZ_DEL_REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
  const correr = promisify(execFile);

  async function comando(
    argumentos: string[],
    entorno: Record<string, string> = {},
  ): Promise<{ codigo: number; salida: string }> {
    try {
      const { stdout, stderr } = await correr(
        "pnpm",
        ["--filter", "@axs/cms", "permisos:clave-provisoria", ...argumentos],
        { cwd: RAIZ_DEL_REPO, env: { ...process.env, NODE_ENV: "test", ...entorno } },
      );
      return { codigo: 0, salida: `${stdout}${stderr}` };
    } catch (error) {
      const { code, stdout, stderr } = error as { code?: number; stdout?: string; stderr?: string };
      return { codigo: typeof code === "number" ? code : -1, salida: `${stdout ?? ""}${stderr ?? ""}` };
    }
  }

  it("con --correo imprime la provisoria y cuándo vence, y sale con 0", async () => {
    const persona: UsuarioDeTest = await crearEditora(await crearClienta());

    const { codigo, salida } = await comando(["--", "--correo", persona.email]);

    expect(codigo).toBe(0);
    const clave = /Contraseña provisoria de \S+: ([a-z]+-\d{4}-[a-z]+)/.exec(salida)?.[1];
    if (!clave) throw new Error(`La salida no trae la clave:\n${salida}`);
    expect(salida).toContain(`Contraseña provisoria de ${persona.email}: ${clave}`);
    expect(salida).toMatch(/Vence el \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z \(dura 24 horas\)\./);
    expect(await marcaDe(persona)).toBe(true);
    expect(await entraCon(persona, clave)).toBe(true);
  }, 120_000);

  it("sin --correo, o sin el --, dice qué falta y sale con 1 sin tocar nada", async () => {
    const persona = await crearEditora(await crearClienta());
    const antes = await cuantasEntradas();

    const resultados = [await comando([]), await comando(["--correo", persona.email])];

    for (const { codigo, salida } of resultados) {
      expect({ codigo, salida }).toEqual({ codigo: 1, salida: expect.stringContaining("Falta --correo <correo>.") });
    }
    expect(await marcaDe(persona)).toBe(false);
    expect(await cuantasEntradas()).toBe(antes);
  }, 120_000);

  it("con un correo que no existe imprime el mensaje y sale con 1", async () => {
    const antes = await cuantasEntradas();

    const { codigo, salida } = await comando(["--", "--correo", "nadie@comando.test"]);

    expect({ codigo, salida }).toEqual({
      codigo: 1,
      salida: expect.stringContaining("No hay ninguna persona con el correo nadie@comando.test."),
    });
    expect(await cuantasEntradas()).toBe(antes);
  }, 120_000);

  describe("según quién maneja la base", () => {
    const bases: BaseDeTest[] = [];
    afterAll(async () => {
      for (const base of bases) await base.borrar();
    });

    it("una base de migraciones sin NODE_ENV=production se rechaza con la línea de este comando, sin tocarla", async () => {
      const correo = "migrada@clave.test";
      const base = await crearBaseConElEsquemaDeHoy({ manejo: "migraciones", correo });
      bases.push(base);

      const { codigo, salida } = await comando(["--", "--correo", correo], {
        NODE_ENV: "development",
        DATABASE_URI: base.url,
      });

      expect(codigo).toBe(1);
      expect(salida).toContain("Esta base la manejan las migraciones");
      expect(salida).toContain(`NODE_ENV=production pnpm --filter @axs/cms permisos:clave-provisoria -- --correo ${correo}`);
      const filas = await base.consultar(
        `SELECT debe_cambiar_clave, (SELECT count(*)::int FROM payload_migrations WHERE batch = -1) AS dev FROM usuarios WHERE email = '${correo}'`,
      );
      expect(filas).toEqual([{ debe_cambiar_clave: false, dev: 0 }]);
    }, 120_000);
  });
});
