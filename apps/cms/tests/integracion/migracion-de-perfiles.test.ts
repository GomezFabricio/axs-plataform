import { sql } from "@payloadcms/db-postgres";
import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";
import { createLocalReq } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import type { Usuario } from "@/payload-types";
import { migrations } from "@/migrations";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  PERFILES_INICIALES_ESPERADOS,
  accesoDe,
  cargarUsuariosConElEsquemaAnterior,
  comoUsuarioDeTest,
  crearAdministradorAxs,
  crearPerfil,
  leerUsuariosConElEsquemaAnterior,
  obtenerPayloadDeTest,
  perfilDuena,
  perfilDuenoDeAxs,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * La migración de datos de perfiles, probada sobre filas reales: se revierten las migraciones de
 * este cambio hasta el esquema anterior, se cargan personas con ese esquema (`rol` y `clienta`) y
 * se aplican otra vez. Así se comprueba qué le pasa a cada persona que ya existía, no solo que la
 * migración corra sobre una base vacía.
 */

const CORREOS = {
  administra: "administra@migracion.test",
  editoraDeC1: "editora-c1@migracion.test",
  editoraSinClienta: "editora-sin-clienta@migracion.test",
  primeraDeC2: "primera-c2@migracion.test",
  segundaDeC2: "segunda-c2@migracion.test",
};

/** Las migraciones de este cambio, de la de esquema en adelante. La lista crece en la tarea 9. */
const MIGRACIONES_DEL_CAMBIO = migracionesDesde("_perfiles_y_alcance");

function migracionesDesde(sufijo: string) {
  const indice = migrations.findIndex((migracion) => migracion.name.endsWith(sufijo));
  if (indice === -1) throw new Error(`No hay ninguna migración que termine en ${sufijo}`);
  return migrations.slice(indice);
}

let payload: Payload;
let clientas: { c1: number; c2: number; c3: number };

async function argumentosDeMigracion() {
  const req = await createLocalReq({}, payload);
  return { db: payload.db.drizzle, payload, req } as unknown as MigrateUpArgs & MigrateDownArgs;
}

async function revertirElCambio(): Promise<void> {
  const argumentos = await argumentosDeMigracion();
  for (const migracion of [...MIGRACIONES_DEL_CAMBIO].reverse()) await migracion.down(argumentos);
}

async function aplicarElCambio(): Promise<void> {
  const argumentos = await argumentosDeMigracion();
  for (const migracion of MIGRACIONES_DEL_CAMBIO) await migracion.up(argumentos);
}

async function accesoDeCadaPersona(): Promise<Record<string, ReturnType<typeof accesoDe>>> {
  const { docs } = await payload.find({
    collection: "usuarios",
    depth: 0,
    pagination: false,
    overrideAccess: true,
  });
  return Object.fromEntries(docs.map((usuario: Usuario) => [usuario.email, accesoDe(usuario)]));
}

/**
 * Lo mismo que `accesoDeCadaPersona`, con cada perfil por su clave o su nombre en vez de por su
 * id: al revertir y volver a aplicar, los perfiles se insertan de nuevo y reciben otros ids.
 */
async function accesoConPerfilesPorNombre(): Promise<Record<string, unknown>> {
  const { docs } = await payload.find({
    collection: "perfiles",
    depth: 0,
    pagination: false,
    overrideAccess: true,
  });
  const nombreDe = new Map(docs.map((perfil) => [perfil.id, perfil.clave ?? perfil.nombre]));
  return Object.fromEntries(
    Object.entries(await accesoDeCadaPersona()).map(([correo, acceso]) => [
      correo,
      { ...acceso, perfiles: acceso.perfiles.map((id) => nombreDe.get(id)) },
    ]),
  );
}

/** Una persona migrada, lista para iniciar sesión con la credencial que se le copió. */
async function migrada(correo: string): Promise<UsuarioDeTest> {
  const { docs } = await payload.find({
    collection: "usuarios",
    where: { email: { equals: correo } },
    overrideAccess: true,
  });
  if (!docs[0]) throw new Error(`No hay ninguna persona migrada con el correo ${correo}`);
  return comoUsuarioDeTest(docs[0]);
}

/** Intenta crear una clienta por HTTP como esa persona: el estado de la respuesta y si quedó creada. */
async function crearClientaComo(persona: UsuarioDeTest): Promise<{ estado: number; creada: boolean }> {
  const slug = `migracion-nueva-${persona.id}`;
  const respuesta = await pedir("POST", "/api/clientas", {
    como: persona,
    json: { nombre: "Clienta nueva", slug, maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
  });
  const { totalDocs } = await payload.count({
    collection: "clientas",
    where: { slug: { equals: slug } },
    overrideAccess: true,
  });
  return { estado: respuesta.status, creada: totalDocs === 1 };
}

async function contar(tabla: "usuarios_rels" | "perfiles" | "perfiles_permisos"): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(
    sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`,
  );
  return Number(rows[0]?.["total"]);
}

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();

  // La credencial de una persona real, para que las cargadas puedan iniciar sesión.
  const modelo = await crearAdministradorAxs();
  const { rows } = await payload.db.drizzle.execute(
    sql`SELECT hash, salt FROM usuarios WHERE id = ${modelo.id}`,
  );
  const credencial = { hash: String(rows[0]?.["hash"]), salt: String(rows[0]?.["salt"]) };

  await revertirElCambio();

  await payload.db.drizzle.execute(sql`DELETE FROM usuarios`);
  const { rows: filas } = await payload.db.drizzle.execute(sql`
    INSERT INTO clientas (nombre, slug)
    VALUES ('Clienta uno', 'migracion-c1'), ('Clienta dos', 'migracion-c2'), ('Clienta tres', 'migracion-c3')
    RETURNING id, slug`);
  const idDe = (slug: string) => Number(filas.find((fila) => fila["slug"] === slug)?.["id"]);
  clientas = { c1: idDe("migracion-c1"), c2: idDe("migracion-c2"), c3: idDe("migracion-c3") };

  await cargarUsuariosConElEsquemaAnterior(
    [
      { email: CORREOS.administra, administra: true, clienta: null },
      { email: CORREOS.editoraDeC1, administra: false, clienta: clientas.c1 },
      { email: CORREOS.editoraSinClienta, administra: false, clienta: null },
      { email: CORREOS.primeraDeC2, administra: false, clienta: clientas.c2 },
      { email: CORREOS.segundaDeC2, administra: false, clienta: clientas.c2 },
    ],
    credencial,
  );

  await aplicarElCambio();
});

describe("migración de datos de perfiles", () => {
  it("quien era super_admin queda de Axs, con el perfil dueño y alcance todas", async () => {
    const dueno = await perfilDuenoDeAxs();
    expect((await accesoDeCadaPersona())[CORREOS.administra]).toEqual({
      tipo: "axs",
      alcance: "todas",
      perfiles: [dueno.id],
      clientas: [],
    });
  });

  it("quien era editora de una clienta queda de esa clienta, con el perfil dueña", async () => {
    const duena = await perfilDuena();
    expect((await accesoDeCadaPersona())[CORREOS.editoraDeC1]).toEqual({
      tipo: "clienta",
      alcance: "asignadas",
      perfiles: [duena.id],
      clientas: [clientas.c1],
    });
  });

  it("quien era editora sin clienta queda sin perfiles y sin clientas", async () => {
    expect((await accesoDeCadaPersona())[CORREOS.editoraSinClienta]).toEqual({
      tipo: "clienta",
      alcance: "asignadas",
      perfiles: [],
      clientas: [],
    });
  });

  it("las dos editoras de una misma clienta quedan las dos como dueñas", async () => {
    const duena = await perfilDuena();
    const acceso = await accesoDeCadaPersona();
    const esperado = {
      tipo: "clienta",
      alcance: "asignadas",
      perfiles: [duena.id],
      clientas: [clientas.c2],
    };
    expect(acceso[CORREOS.primeraDeC2]).toEqual(esperado);
    expect(acceso[CORREOS.segundaDeC2]).toEqual(esperado);
  });

  it("una clienta sin usuarias queda sin dueña, sin error", async () => {
    const acceso = Object.values(await accesoDeCadaPersona());
    expect(acceso.filter((persona) => persona.clientas.includes(clientas.c3))).toEqual([]);
  });

  it("cada clienta queda con un máximo de 1 persona", async () => {
    const { docs } = await payload.find({
      collection: "clientas",
      depth: 0,
      pagination: false,
      overrideAccess: true,
    });
    expect(docs.length).toBeGreaterThanOrEqual(3);
    expect(docs.map((clienta) => clienta.maximoDePersonas)).toEqual(docs.map(() => 1));
  });

  it("los tres perfiles iniciales quedan como dice el diseño", async () => {
    const { docs } = await payload.find({
      collection: "perfiles",
      depth: 0,
      pagination: false,
      overrideAccess: true,
    });
    const guardados = docs
      .map((perfil) => ({
        nombre: perfil.nombre,
        tipo: perfil.tipo,
        permisos: [...(perfil.permisos ?? [])].sort(),
        protegido: perfil.protegido ?? false,
        clave: perfil.clave ?? null,
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
    const esperados = PERFILES_INICIALES_ESPERADOS.map((perfil) => ({
      ...perfil,
      permisos: [...perfil.permisos].sort(),
    })).sort((a, b) => a.nombre.localeCompare(b.nombre));
    expect(guardados).toEqual(esperados);
  });

  it("la migración no escribe en el registro de cambios", async () => {
    const { rows } = await payload.db.drizzle.execute(
      sql`SELECT count(*)::int AS total FROM cambios_de_acceso`,
    );
    expect(rows[0]?.["total"]).toBe(0);
  });

  it("el dueño migrado crea una clienta", async () => {
    expect(await crearClientaComo(await migrada(CORREOS.administra))).toEqual({ estado: 201, creada: true });
  });

  it("la dueña migrada lista solo su clienta y no puede crear otra", async () => {
    const duena = await migrada(CORREOS.editoraDeC1);

    const respuesta = await pedir("GET", "/api/clientas", { como: duena });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Array<{ id: number }> };
    expect(docs.map((clienta) => clienta.id)).toEqual([clientas.c1]);
    expect(await crearClientaComo(duena)).toEqual({ estado: 403, creada: false });
  });

  it("quien era editora sin clienta no puede listar clientas", async () => {
    const respuesta = await pedir("GET", "/api/clientas", { como: await migrada(CORREOS.editoraSinClienta) });

    expect(respuesta.status).toBe(403);
  });

  it("la dueña migrada no puede tocar al dueño migrado", async () => {
    const duena = await migrada(CORREOS.editoraDeC1);
    const dueno = await migrada(CORREOS.administra);

    const edicion = await pedir("PATCH", `/api/usuarios/${dueno.id}`, {
      como: duena,
      json: { email: "dueno-cambiado@migracion.test", password: "clave-cambiada-por-la-duena-2026" },
    });
    const borrado = await pedir("DELETE", `/api/usuarios/${dueno.id}`, { como: duena });

    expect(edicion.status).toBe(403);
    expect(borrado.status).toBe(403);
    const actual = await payload.findByID({ collection: "usuarios", id: dueno.id, depth: 0, overrideAccess: true });
    expect(actual.email).toBe(CORREOS.administra);
    const login = await pedir("POST", "/api/usuarios/login", { json: { email: dueno.email, password: dueno.clave } });
    expect(login.status).toBe(200);
  });

  it("quien era editora sin clienta no puede listar personas", async () => {
    const respuesta = await pedir("GET", "/api/usuarios", { como: await migrada(CORREOS.editoraSinClienta) });

    expect(respuesta.status).toBe(403);
  });

  it("revertir solo la migración de datos borra lo que armó y deja el modelo viejo como estaba", async () => {
    const migracionDeDatos = MIGRACIONES_DEL_CAMBIO.find((migracion) =>
      migracion.name.endsWith("_datos_de_perfiles"),
    );
    if (!migracionDeDatos) throw new Error("No hay ninguna migración de datos de perfiles");
    const argumentos = await argumentosDeMigracion();
    const perfilPropio = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const modeloViejoAntes = await leerUsuariosConElEsquemaAnterior();
    const accesoAntes = await accesoConPerfilesPorNombre();
    // Una relación que `usuarios` sume después no es de esta migración y el `down()` no la toca.
    const { rows: ajenas } = await payload.db.drizzle.execute(sql`
      INSERT INTO usuarios_rels (parent_id, path) SELECT min(id), 'relacionAjena' FROM usuarios RETURNING id`);
    expect(ajenas).toHaveLength(1);

    await migracionDeDatos.down(argumentos);

    expect(await contar("usuarios_rels")).toBe(1);
    await payload.db.drizzle.execute(sql`DELETE FROM usuarios_rels WHERE path = 'relacionAjena'`);
    expect(await contar("usuarios_rels")).toBe(0);
    expect(await contar("perfiles")).toBe(1);
    expect(await contar("perfiles_permisos")).toBe(1);
    expect(await leerUsuariosConElEsquemaAnterior()).toEqual(modeloViejoAntes);

    await migracionDeDatos.up(argumentos);
    await payload.delete({ collection: "perfiles", id: perfilPropio.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(await accesoConPerfilesPorNombre()).toEqual(accesoAntes);
  });

  it("revertir y volver a aplicar deja lo mismo", async () => {
    const antes = await accesoConPerfilesPorNombre();
    expect(Object.keys(antes)).toHaveLength(Object.keys(CORREOS).length);

    await revertirElCambio();
    await aplicarElCambio();

    expect(await accesoConPerfilesPorNombre()).toEqual(antes);
  });
});

/**
 * Nadie termina pudiendo más que antes (diseño, sección 9): la dueña migrada tiene en los papeles
 * permisos que una editora no tenía, y mientras el tope sea 1 no tienen efecto. Van al final porque
 * el último borra a una persona migrada.
 */
describe("nadie termina pudiendo más que antes", () => {
  /** Los errores de campo de una respuesta de error de Payload. */
  async function erroresDeCampo(respuesta: Response): Promise<Array<{ path?: string; message?: string }>> {
    const cuerpo = (await respuesta.json()) as {
      errors?: Array<{ data?: { errors?: Array<{ path?: string; message?: string }> } }>;
    };
    return (cuerpo.errors ?? []).flatMap((error) => error.data?.errors ?? []);
  }

  async function nombreDeLaClienta(id: number): Promise<string> {
    return (await payload.findByID({ collection: "clientas", id, depth: 0, overrideAccess: true })).nombre;
  }

  it("la dueña migrada no puede crear a nadie en su clienta ni sin clientas", async () => {
    const duena = await migrada(CORREOS.editoraDeC1);
    const alta = (clientasPedidas: number[]) => ({
      email: `alta-migrada-${clientasPedidas.length}@migracion.test`,
      password: "clave-de-prueba-2026",
      tipo: "clienta",
      alcance: "asignadas",
      clientas: clientasPedidas,
    });

    const enSuClienta = await pedir("POST", "/api/usuarios", { como: duena, json: alta([clientas.c1]) });
    const sinClientas = await pedir("POST", "/api/usuarios", { como: duena, json: alta([]) });

    expect(enSuClienta.status).toBe(400);
    expect(await erroresDeCampo(enSuClienta)).toEqual([
      expect.objectContaining({
        path: "clientas",
        message: `La clienta ${await nombreDeLaClienta(clientas.c1)} ya tiene la persona que incluye su plan.`,
      }),
    ]);
    expect(sinClientas.status).toBe(400);
    expect(await erroresDeCampo(sinClientas)).toEqual([
      expect.objectContaining({ path: "clientas", message: "Hay que asignarle al menos una clienta." }),
    ]);
    expect(Object.keys(await accesoDeCadaPersona())).toHaveLength(Object.keys(CORREOS).length);
  });

  it("la dueña migrada no puede borrarse a sí misma", async () => {
    const duena = await migrada(CORREOS.editoraDeC1);

    const respuesta = await pedir("DELETE", `/api/usuarios/${duena.id}`, { como: duena });

    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as { errors: Array<{ message: string }> };
    expect(cuerpo.errors.map((error) => error.message)).toEqual([
      `La clienta ${await nombreDeLaClienta(clientas.c1)} no puede quedarse sin una persona con el perfil «${(await perfilDuena()).nombre}».`,
    ]);
    expect((await accesoDeCadaPersona())[CORREOS.editoraDeC1]).toBeDefined();
  });

  it("las dos dueñas migradas de una misma clienta pueden borrarse entre sí", async () => {
    // Lo que produce D5 (DP15): si Fabricio decide otra cosa, cambia este test.
    const primera = await migrada(CORREOS.primeraDeC2);
    const segunda = await migrada(CORREOS.segundaDeC2);

    const respuesta = await pedir("DELETE", `/api/usuarios/${segunda.id}`, { como: primera });

    expect(respuesta.status).toBe(200);
    const acceso = await accesoDeCadaPersona();
    expect(acceso[CORREOS.segundaDeC2]).toBeUndefined();
    expect(acceso[CORREOS.primeraDeC2]).toBeDefined();
  });
});
