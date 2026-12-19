import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import type { CambiosDeAcceso as Entrada, Perfil, Usuario } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { CLAVE_DUENO_AXS } from "@/permisos/perfilesDuenos";
import { adoptarPermisos } from "@/scripts/adoptarPermisos";
import {
  PERFILES_INICIALES_ESPERADOS,
  accesoDe,
  crearAdministradorAxs,
  crearBaseConElEsquemaDeHoy,
  crearClienta,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  perfilDuena,
  perfilDuenoDeAxs,
  perfilEditora,
} from "../soporte/fabricas";
import type { BaseDeTest, UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * El comando `permisos:adoptar` (DP18): asegura los perfiles iniciales, le da a la persona de un
 * correo el perfil dueño de Axs con alcance `todas` e informa quiénes quedan sin perfiles. La base es
 * de este archivo, así que los tests pueden borrar perfiles por SQL, como queda una base armada por
 * `push` o una a la que se le borró el dueño.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function recargar(persona: Pick<Usuario, "id">): Promise<Usuario> {
  return payload.findByID({ collection: "usuarios", id: persona.id, depth: 0, overrideAccess: true });
}

/** Borra perfiles por SQL, sin hooks: como una base de `push`, que nunca corrió la migración de datos. */
async function borrarPerfilesPorSql(condicion?: { clave: string }): Promise<void> {
  if (condicion) {
    await payload.db.drizzle.execute(sql`DELETE FROM perfiles WHERE clave = ${condicion.clave}`);
  } else {
    await payload.db.drizzle.execute(sql`DELETE FROM perfiles`);
  }
}

async function perfilesGuardados(): Promise<Perfil[]> {
  const { docs } = await payload.find({ collection: "perfiles", depth: 0, pagination: false, overrideAccess: true });
  return docs;
}

/** Los perfiles guardados, campo por campo como `PERFILES_INICIALES_ESPERADOS`, ordenados por nombre. */
function comoEsperados(perfiles: Perfil[]) {
  return perfiles
    .map((perfil) => ({
      nombre: perfil.nombre,
      tipo: perfil.tipo,
      permisos: [...(perfil.permisos ?? [])].sort(),
      protegido: perfil.protegido ?? false,
      clave: perfil.clave ?? null,
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
}

const INICIALES_ORDENADOS = PERFILES_INICIALES_ESPERADOS.map((perfil) => ({
  ...perfil,
  permisos: [...perfil.permisos].sort(),
})).sort((a, b) => a.nombre.localeCompare(b.nombre));

/** Todo lo que el comando podría cambiar: los perfiles, las personas y el registro. */
async function estadoDeLaBase() {
  const perfiles = (await perfilesGuardados())
    .map((perfil) => ({ ...perfil, permisos: [...(perfil.permisos ?? [])].sort() }))
    .sort((a, b) => a.id - b.id);
  const { docs: personas } = await payload.find({
    collection: "usuarios",
    depth: 0,
    pagination: false,
    overrideAccess: true,
  });
  const { totalDocs: entradas } = await payload.count({ collection: "cambios-de-acceso", overrideAccess: true });
  return {
    perfiles,
    personas: personas
      .map((persona) => ({ email: persona.email, updatedAt: persona.updatedAt, ...accesoDe(persona) }))
      .sort((a, b) => a.email.localeCompare(b.email)),
    entradas,
  };
}

async function crearClientaComo(persona: UsuarioDeTest): Promise<number> {
  const respuesta = await pedir("POST", "/api/clientas", {
    como: persona,
    json: { nombre: `Creada por ${persona.id}`, slug: `adopcion-${persona.id}-${Date.now()}`, maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
  });
  return respuesta.status;
}

describe("adoptarPermisos", () => {
  it("le da el perfil dueño de Axs con alcance todas a la persona del correo", async () => {
    const clienta = await crearClienta();
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta] });
    expect(await crearClientaComo(persona)).toBe(403);

    const resultado = await adoptarPermisos(payload, persona.email);

    expect(resultado.dueno).toBe(persona.email);
    const dueno = await perfilDuenoDeAxs();
    expect(accesoDe(await recargar(persona))).toEqual({
      tipo: "axs",
      alcance: "todas",
      perfiles: [dueno.id],
      clientas: [clienta.id],
    });
    expect(await crearClientaComo(persona)).toBe(201);
  });

  it("conserva sus perfiles de Axs y le quita los de una clienta", async () => {
    const clienta = await crearClienta();
    const deClienta = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await perfilEditora()] });
    const propioDeAxs = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] });
    const deAxs = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clienta], perfiles: [propioDeAxs] });
    const dueno = await perfilDuenoDeAxs();

    await adoptarPermisos(payload, deClienta.email);
    await adoptarPermisos(payload, deAxs.email);

    expect(accesoDe(await recargar(deClienta))).toEqual({
      tipo: "axs",
      alcance: "todas",
      perfiles: [dueno.id],
      clientas: [clienta.id],
    });
    expect(accesoDe(await recargar(deAxs))).toEqual({
      tipo: "axs",
      alcance: "todas",
      // Los que tenía, en su orden, y el dueño de Axs al final.
      perfiles: [propioDeAxs.id, dueno.id],
      clientas: [clienta.id],
    });
  });

  it("si era la única Dueña de una clienta, dice qué clienta queda sin Dueña", async () => {
    const duena = await perfilDuena();
    const sola = await crearClienta();
    const acompanada = await crearClienta({ maximoDePersonas: 2 });
    const persona = await crearPersona({ tipo: "clienta", clientas: [sola, acompanada], perfiles: [duena] });
    await crearPersona({ tipo: "clienta", clientas: [acompanada], perfiles: [duena] });
    const avisos = vi.spyOn(payload.logger, "warn").mockImplementation(() => undefined);
    let mensajes: unknown[];
    try {
      await adoptarPermisos(payload, persona.email);
    } finally {
      // `mockRestore` borra las llamadas anotadas: se copian antes.
      mensajes = avisos.mock.calls.map(([mensaje]) => mensaje);
      avisos.mockRestore();
    }

    // No se niega: el comando es la manera de volver a entrar. Lo dice, con la clienta que queda sin Dueña.
    expect(accesoDe(await recargar(persona))).toEqual(expect.objectContaining({ tipo: "axs", alcance: "todas" }));
    expect(mensajes).toEqual([
      `El cliente ${sola.nombre} queda sin ninguna persona con el perfil «${duena.nombre}»: ${persona.email} era la única. Hay que asignárselo a otra persona de ese cliente.`,
    ]);
  });

  it("a quien no es Dueña no le avisa que su clienta queda sin Dueña", async () => {
    const clienta = await crearClienta();
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await perfilEditora()] });
    const avisos = vi.spyOn(payload.logger, "warn").mockImplementation(() => undefined);
    let mensajes: unknown[];
    try {
      await adoptarPermisos(payload, persona.email);
    } finally {
      mensajes = avisos.mock.calls.map(([mensaje]) => mensaje);
      avisos.mockRestore();
    }

    expect(accesoDe(await recargar(persona))).toEqual(expect.objectContaining({ tipo: "axs", alcance: "todas" }));
    expect(mensajes).toEqual([]);
  });

  it("a quien ya tiene el perfil dueño de Axs pero quedó guardado con alcance asignadas o de tipo clienta, lo repara", async () => {
    // Formas que las reglas no dejan guardar: se escriben sin hooks, como una base vieja o tocada a mano.
    const dueno = await perfilDuenoDeAxs();
    const conAsignadas = await crearAdministradorAxs();
    const deClienta = await crearAdministradorAxs();
    await payload.db.updateOne({ collection: "usuarios", id: conAsignadas.id, data: { alcance: "asignadas" }, returning: false });
    await payload.db.updateOne({ collection: "usuarios", id: deClienta.id, data: { tipo: "clienta" }, returning: false });
    expect(accesoDe(await recargar(conAsignadas)).alcance).toBe("asignadas");
    expect(accesoDe(await recargar(deClienta)).tipo).toBe("clienta");

    await adoptarPermisos(payload, conAsignadas.email);
    await adoptarPermisos(payload, deClienta.email);

    const reparado = { tipo: "axs", alcance: "todas", perfiles: [dueno.id] };
    expect(accesoDe(await recargar(conAsignadas))).toEqual(expect.objectContaining(reparado));
    expect(accesoDe(await recargar(deClienta))).toEqual(expect.objectContaining(reparado));
  });

  it("informa a las personas que quedan sin perfiles", async () => {
    const clienta = await crearClienta({ maximoDePersonas: 2 });
    const primera = await crearPersona({ tipo: "clienta", clientas: [clienta] });
    const segunda = await crearPersona({ tipo: "clienta", clientas: [clienta] });
    const futuroDueno = await crearPersona({ tipo: "axs", alcance: "todas" });

    const { sinPerfiles } = await adoptarPermisos(payload, futuroDueno.email);

    expect(sinPerfiles).toEqual(expect.arrayContaining([primera.email, segunda.email]));
    expect(sinPerfiles).not.toContain(futuroDueno.email);
    expect([...sinPerfiles].sort()).toEqual(sinPerfiles);
  });

  it("sin los perfiles dueños, nadie recibe permisos de más", async () => {
    const dueno = await crearAdministradorAxs();
    expect((await pedir("GET", "/api/clientas", { como: dueno })).status).toBe(200);
    await borrarPerfilesPorSql({ clave: CLAVE_DUENO_AXS });

    expect((await pedir("GET", "/api/clientas", { como: dueno })).status).toBe(403);

    await adoptarPermisos(payload, dueno.email);
    expect((await pedir("GET", "/api/clientas", { como: dueno })).status).toBe(200);
  });

  it("sin perfiles en la base, vuelve a crear los iniciales", async () => {
    const persona = await crearPersona({ tipo: "axs", alcance: "todas" });
    await borrarPerfilesPorSql();

    const { perfilesCreados } = await adoptarPermisos(payload, persona.email);

    expect([...perfilesCreados].sort()).toEqual(INICIALES_ORDENADOS.map((perfil) => perfil.nombre).sort());
    expect(comoEsperados(await perfilesGuardados())).toEqual(INICIALES_ORDENADOS);
  });

  it("adoptar permisos le da productos.* al perfil que edita el sitio", async () => {
    const persona = await crearPersona({ tipo: "axs", alcance: "todas" });
    await borrarPerfilesPorSql();

    await adoptarPermisos(payload, persona.email);

    const queEditaElSitio = (await perfilesGuardados()).filter((perfil) => perfil.permisos?.includes("sitio.editar"));
    expect(queEditaElSitio).toHaveLength(1);
    expect(queEditaElSitio[0]?.permisos).toEqual(expect.arrayContaining(["productos.ver", "productos.editar"]));
  });

  it("si ya hay un perfil sin proteger, no crea Editora", async () => {
    const persona = await crearPersona({ tipo: "axs", alcance: "todas" });
    await borrarPerfilesPorSql();
    const propio = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });

    const { perfilesCreados } = await adoptarPermisos(payload, persona.email);

    const protegidos = INICIALES_ORDENADOS.filter((perfil) => perfil.protegido);
    expect([...perfilesCreados].sort()).toEqual(protegidos.map((perfil) => perfil.nombre).sort());
    expect(comoEsperados((await perfilesGuardados()).filter((perfil) => perfil.id !== propio.id))).toEqual(protegidos);
    expect((await perfilesGuardados()).map((perfil) => perfil.id)).toContain(propio.id);
  });

  it("correrla dos veces deja lo mismo", async () => {
    const persona = await crearPersona({ tipo: "clienta", clientas: [await crearClienta()] });
    await borrarPerfilesPorSql();
    const primera = await adoptarPermisos(payload, persona.email);
    expect(primera.perfilesCreados).not.toEqual([]);
    const despuesDeLaPrimera = await estadoDeLaBase();

    const segunda = await adoptarPermisos(payload, persona.email);

    expect(segunda.perfilesCreados).toEqual([]);
    expect(segunda.dueno).toBe(primera.dueno);
    expect(segunda.sinPerfiles).toEqual(primera.sinPerfiles);
    expect(await estadoDeLaBase()).toEqual(despuesDeLaPrimera);
  });

  it("un correo que no existe falla con su mensaje, sin cambiar nada", async () => {
    await crearPersona({ tipo: "clienta", clientas: [await crearClienta()] });
    // Sin perfiles: si el comando creara algo antes de buscar a la persona, se notaría.
    await borrarPerfilesPorSql();
    const antes = await estadoDeLaBase();

    await expect(adoptarPermisos(payload, "nadie@adopcion.test")).rejects.toThrow(
      new Error("No hay ninguna persona con el correo nadie@adopcion.test."),
    );

    expect(await estadoDeLaBase()).toEqual(antes);
  });

  it("un perfil con la clave del dueño y otro tipo no queda como dueño: pierde la clave y se crea el de verdad", async () => {
    const persona = await crearPersona({ tipo: "axs", alcance: "todas" });
    // Con los iniciales en la base (un test anterior pudo borrarlos), menos el dueño de Axs.
    await adoptarPermisos(payload, persona.email);
    await borrarPerfilesPorSql({ clave: CLAVE_DUENO_AXS });
    const [esperado] = INICIALES_ORDENADOS.filter((perfil) => perfil.clave === CLAVE_DUENO_AXS);
    if (!esperado) throw new Error("No hay un perfil inicial con la clave del dueño de Axs");
    // Con el mismo nombre también: los dos índices únicos de `perfiles` (nombre y clave).
    const { rows } = await payload.db.drizzle.execute(sql`
      INSERT INTO perfiles (nombre, tipo, protegido, clave)
      VALUES (${esperado.nombre}, 'clienta', true, ${CLAVE_DUENO_AXS}) RETURNING id`);
    const idDelEquivocado = Number(rows[0]?.["id"]);

    // El comando avisa lo que apartó; se capturan los avisos para comprobarlos y no ensuciar la salida.
    const avisos = vi.spyOn(payload.logger, "warn").mockImplementation(() => undefined);
    let perfilesCreados: string[];
    let mensajes: unknown[];
    try {
      ({ perfilesCreados } = await adoptarPermisos(payload, persona.email));
    } finally {
      // `mockRestore` borra las llamadas anotadas: se copian antes.
      mensajes = avisos.mock.calls.map(([mensaje]) => mensaje);
      avisos.mockRestore();
    }

    expect(perfilesCreados).toEqual([esperado.nombre]);
    const equivocado = await payload.findByID({ collection: "perfiles", id: idDelEquivocado, depth: 0, overrideAccess: true });
    expect(equivocado.clave ?? null).toBeNull();
    expect(equivocado.nombre).toBe(`${esperado.nombre} (anterior ${idDelEquivocado})`);
    expect(equivocado.tipo).toBe("clienta");
    expect(mensajes).toEqual([
      `El perfil «${esperado.nombre}» (id ${idDelEquivocado}) tenía la clave ${CLAVE_DUENO_AXS} con el tipo clienta: se le quitó la clave.`,
      `El perfil «${esperado.nombre}» (id ${idDelEquivocado}) pasa a llamarse «${esperado.nombre} (anterior ${idDelEquivocado})».`,
    ]);
    const dueno = await perfilDuenoDeAxs();
    expect(comoEsperados([dueno])).toEqual([esperado]);
    expect(accesoDe(await recargar(persona)).perfiles).toEqual([dueno.id]);
    expect(await crearClientaComo(persona)).toBe(201);
  });

  it("deja sus cambios en el registro, como cambios del sistema", async () => {
    const clienta = await crearClienta();
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta] });
    await borrarPerfilesPorSql();
    const { totalDocs: antes } = await payload.count({ collection: "cambios-de-acceso", overrideAccess: true });

    const { perfilesCreados } = await adoptarPermisos(payload, persona.email);

    const { docs } = await payload.find({
      collection: "cambios-de-acceso",
      depth: 0,
      pagination: false,
      sort: "id",
      overrideAccess: true,
    });
    const nuevas = docs.slice(antes) as Entrada[];
    expect(nuevas.map((entrada) => ({ accion: entrada.accion, nombre: entrada.nombreDelPerfil ?? entrada.correoDeLaPersona }))).toEqual([
      ...perfilesCreados.map((nombre) => ({ accion: "perfilCreado", nombre })),
      { accion: "perfilesDePersona", nombre: persona.email },
      { accion: "alcanceDePersona", nombre: persona.email },
    ]);
    for (const entrada of nuevas) {
      expect({ porSistema: entrada.porSistema, autor: entrada.autor ?? null, correoDelAutor: entrada.correoDelAutor }).toEqual({
        porSistema: true,
        autor: null,
        correoDelAutor: ACTOR_DE_SISTEMA.email,
      });
    }
    const dueno = await perfilDuenoDeAxs();
    expect(nuevas.at(-2)?.despues).toEqual({ perfiles: [dueno.id] });
    expect(nuevas.at(-1)?.antes).toEqual({ alcance: "asignadas", clientas: [clienta.id] });
    expect(nuevas.at(-1)?.despues).toEqual({ alcance: "todas", clientas: [clienta.id] });
  });
});

/**
 * El punto de entrada, como lo corre quien lo necesita: la misma línea que dice la cabecera de
 * `src/scripts/adoptar.ts`, contra la base de este archivo. `NODE_ENV=test` deja a Payload sin `push`,
 * como en el resto de los tests.
 */
describe("el comando permisos:adoptar", () => {
  const RAIZ_DEL_REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
  const correr = promisify(execFile);

  /** Sin `entorno`, contra la base de este archivo con `NODE_ENV=test`; `entorno` cambia lo que haga falta. */
  async function comando(
    argumentos: string[],
    entorno: Record<string, string> = {},
  ): Promise<{ codigo: number; salida: string }> {
    try {
      const { stdout, stderr } = await correr("pnpm", ["--filter", "@axs/cms", "permisos:adoptar", ...argumentos], {
        cwd: RAIZ_DEL_REPO,
        env: { ...process.env, NODE_ENV: "test", ...entorno },
      });
      return { codigo: 0, salida: `${stdout}${stderr}` };
    } catch (error) {
      const { code, stdout, stderr } = error as { code?: number; stdout?: string; stderr?: string };
      return { codigo: typeof code === "number" ? code : -1, salida: `${stdout ?? ""}${stderr ?? ""}` };
    }
  }

  it("con --dueno le da el perfil y sale con 0", async () => {
    const clienta = await crearClienta();
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta] });

    const { codigo, salida } = await comando(["--", "--dueno", persona.email]);

    expect({ codigo, salida }).toEqual({ codigo: 0, salida: expect.stringContaining(persona.email) });
    // Cómo estaba y cómo quedó: un correo mal escrito que da con otra persona se ve en el acto.
    const dueno = await perfilDuenoDeAxs();
    expect(salida).toContain(
      `Antes: ${persona.email}, tipo clienta, alcance asignadas, perfiles: ninguno, clientes: ${clienta.nombre}.`,
    );
    expect(salida).toContain(
      `Después: ${persona.email}, tipo axs, alcance todas, perfiles: ${dueno.nombre}, clientes: ${clienta.nombre}.`,
    );
    expect(accesoDe(await recargar(persona))).toEqual(expect.objectContaining({ tipo: "axs", alcance: "todas" }));
  }, 120_000);

  it("dice en su salida qué clienta queda sin Dueña", async () => {
    const clienta = await crearClienta();
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await perfilDuena()] });

    const { codigo, salida } = await comando(["--", "--dueno", persona.email]);

    expect(codigo).toBe(0);
    expect(salida).toContain(`El cliente ${clienta.nombre} queda sin ninguna persona con el perfil`);
  }, 120_000);

  it("también entiende --dueno=<correo>", async () => {
    const persona = await crearPersona({ tipo: "clienta", clientas: [await crearClienta()] });

    const { codigo, salida } = await comando(["--", `--dueno=${persona.email}`]);

    expect(codigo).toBe(0);
    expect(salida).toContain(`Dueño: ${persona.email}.`);
    expect(accesoDe(await recargar(persona))).toEqual(expect.objectContaining({ tipo: "axs", alcance: "todas" }));
  }, 120_000);

  it("con --dueno seguido de otra opción dice qué falta y sale con 1", async () => {
    const { codigo, salida } = await comando(["--", "--dueno", "--confirmar"]);

    expect({ codigo, salida }).toEqual({ codigo: 1, salida: expect.stringContaining("Falta --dueno <correo>.") });
    expect(salida).not.toContain("No hay ninguna persona");
  }, 120_000);

  it("sin DATABASE_URI dice qué falta y sale con 1, sin tocar ninguna base", async () => {
    const persona = await crearPersona({ tipo: "clienta", clientas: [await crearClienta()] });

    // Vacía y no ausente: lo que va en la línea de comando gana sobre el `.env` de `apps/cms`.
    const { codigo, salida } = await comando(["--", "--dueno", persona.email], { DATABASE_URI: "" });

    expect({ codigo, salida }).toEqual({
      codigo: 1,
      salida: expect.stringContaining("Falta DATABASE_URI: la base en la que se da el perfil."),
    });
    expect(accesoDe(await recargar(persona)).tipo).toBe("clienta");
  }, 120_000);

  it("sin --dueno dice qué falta y sale con 1", async () => {
    const { codigo, salida } = await comando([]);

    expect({ codigo, salida }).toEqual({ codigo: 1, salida: expect.stringContaining("Falta --dueno <correo>.") });
  }, 120_000);

  it("con un correo que no existe imprime el mensaje y sale con 1", async () => {
    const { codigo, salida } = await comando(["--", "--dueno", "nadie@comando.test"]);

    expect({ codigo, salida }).toEqual({
      codigo: 1,
      salida: expect.stringContaining("No hay ninguna persona con el correo nadie@comando.test."),
    });
  }, 120_000);

  /**
   * Quién maneja la base, antes de arrancar Payload (que fuera de producción hace `push`): bases propias
   * de cada test, clonadas de la plantilla migrada.
   */
  describe("según quién maneja la base", () => {
    const bases: BaseDeTest[] = [];
    afterAll(async () => {
      for (const base of bases) await base.borrar();
    });

    async function baseDeHoy(
      manejo: "migraciones" | "push" | "sin registro" | "vacía",
      correo: string,
    ): Promise<BaseDeTest> {
      const base = await crearBaseConElEsquemaDeHoy({ manejo, correo });
      bases.push(base);
      return base;
    }

    async function filasDev(base: BaseDeTest): Promise<number> {
      return Number((await base.consultar(`SELECT count(*)::int AS n FROM payload_migrations WHERE batch = -1`))[0]?.["n"]);
    }

    async function tipoDe(base: BaseDeTest, correo: string): Promise<string> {
      const filas = await base.consultar(`SELECT tipo::text AS tipo FROM usuarios WHERE email = '${correo}'`);
      return String(filas[0]?.["tipo"]);
    }

    it("una base de migraciones sin NODE_ENV=production se rechaza antes de arrancar Payload, sin marcarla como de push", async () => {
      const correo = "migrada@manejo.test";
      const base = await baseDeHoy("migraciones", correo);

      const { codigo, salida } = await comando(["--", "--dueno", correo], {
        NODE_ENV: "development",
        DATABASE_URI: base.url,
      });

      expect(codigo).toBe(1);
      expect(salida).toContain("Esta base la manejan las migraciones");
      expect(salida).toContain(`NODE_ENV=production pnpm --filter @axs/cms permisos:adoptar -- --dueno ${correo}`);
      expect(salida).not.toContain("Pulling schema from database");
      expect(await filasDev(base)).toBe(0);
      expect(await tipoDe(base, correo)).toBe("clienta");
    }, 120_000);

    it("la misma base con NODE_ENV=production se adopta y sigue sin la marca de push", async () => {
      const correo = "migrada-produccion@manejo.test";
      const base = await baseDeHoy("migraciones", correo);

      const { codigo } = await comando(["--", "--dueno", correo], { NODE_ENV: "production", DATABASE_URI: base.url });

      expect(codigo).toBe(0);
      expect(await tipoDe(base, correo)).toBe("axs");
      expect(await filasDev(base)).toBe(0);
    }, 120_000);

    it("una base de push se adopta como siempre", async () => {
      const correo = "de-push@manejo.test";
      const base = await baseDeHoy("push", correo);

      const { codigo } = await comando(["--", "--dueno", correo], { NODE_ENV: "development", DATABASE_URI: base.url });

      expect(codigo).toBe(0);
      expect(await tipoDe(base, correo)).toBe("axs");
      expect(await filasDev(base)).toBe(1);
    }, 120_000);

    it("una base con payload_migrations vacía, sin NODE_ENV=production, se rechaza como una de migraciones", async () => {
      const correo = "vacia@manejo.test";
      const base = await baseDeHoy("vacía", correo);

      const { codigo, salida } = await comando(["--", "--dueno", correo], {
        NODE_ENV: "development",
        DATABASE_URI: base.url,
      });

      expect(codigo).toBe(1);
      expect(salida).toContain("La tabla payload_migrations de esta base está vacía");
      expect(salida).toContain(`NODE_ENV=production pnpm --filter @axs/cms permisos:adoptar -- --dueno ${correo}`);
      expect(await filasDev(base)).toBe(0);
      expect(await tipoDe(base, correo)).toBe("clienta");
    }, 120_000);

    it("la base con payload_migrations vacía, con NODE_ENV=production o test, se adopta sin la marca de push", async () => {
      const resultados = [];
      for (const entornoDeNode of ["production", "test"]) {
        const correo = `vacia-${entornoDeNode}@manejo.test`;
        const base = await baseDeHoy("vacía", correo);
        const { codigo } = await comando(["--", "--dueno", correo], { NODE_ENV: entornoDeNode, DATABASE_URI: base.url });
        resultados.push({ codigo, tipo: await tipoDe(base, correo), filasDev: await filasDev(base) });
      }

      expect(resultados).toEqual([
        { codigo: 0, tipo: "axs", filasDev: 0 },
        { codigo: 0, tipo: "axs", filasDev: 0 },
      ]);
    }, 240_000);

    it("una base sin payload_migrations se rechaza, con cualquier NODE_ENV, sin tocarla", async () => {
      const correo = "sin-registro@manejo.test";
      const base = await baseDeHoy("sin registro", correo);

      const resultados = [
        await comando(["--", "--dueno", correo], { NODE_ENV: "development", DATABASE_URI: base.url }),
        await comando(["--", "--dueno", correo], { NODE_ENV: "production", DATABASE_URI: base.url }),
      ];

      for (const { codigo, salida } of resultados) {
        expect(codigo).toBe(1);
        expect(salida).toContain("Esta base no tiene la tabla payload_migrations");
      }
      expect((await base.consultar(`SELECT to_regclass('public.payload_migrations') AS t`))[0]?.["t"]).toBeNull();
      expect(await tipoDe(base, correo)).toBe("clienta");
    }, 120_000);
  });
});
