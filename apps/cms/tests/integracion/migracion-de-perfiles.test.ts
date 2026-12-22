import { sql } from "@payloadcms/db-postgres";
import { createLocalReq } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import type { Usuario } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { CATALOGO } from "@/permisos/catalogo";
import type { ClavePermiso } from "@/permisos/catalogo";
import { filtroDeClientas, permisosEfectivos, puede } from "@/permisos/motor";
import { CLAVE_DUENA_CLIENTA } from "@/permisos/perfilesDuenos";
import { personaDe } from "@/permisos/persona";
import {
  NOMBRE_ANTERIOR_DE_LA_TITULAR,
  PERFILES_INICIALES_ESPERADOS,
  accesoDe,
  cargarUsuariosConElEsquemaAnterior,
  comoUsuarioDeTest,
  crearAdministradorAxs,
  crearPerfil,
  crearPersona,
  leerUsuariosConElEsquemaAnterior,
  obtenerPayloadDeTest,
  perfilDuena,
  perfilDuenoDeAxs,
  perfilEditora,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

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

/**
 * Las migraciones de este cambio: la de esquema, la de datos, la contracción (la que quita `rol` y
 * `clienta`) y la que quita las tablas del bloqueo de documentos. El tramo termina ahí: las de los
 * cambios que vinieron después (las del panel) no se revierten ni se aplican en este archivo.
 */
const MIGRACIONES_DEL_CAMBIO = migracionesEntre("_perfiles_y_alcance", "_sin_bloqueo_de_documentos");

/** Una migración de este cambio, por el final de su nombre. */
function migracionDelCambio(sufijo: string) {
  return migracionDelTramo(MIGRACIONES_DEL_CAMBIO, sufijo);
}

let payload: Payload;
let clientas: { c1: number; c2: number; c3: number };

/** Las personas tal como se cargan con el esquema anterior. Las clientas se conocen recién al cargarlas. */
function filasAnteriores(): Array<{ email: string; administra: boolean; clienta: number | null }> {
  return [
    { email: CORREOS.administra, administra: true, clienta: null },
    { email: CORREOS.editoraDeC1, administra: false, clienta: clientas.c1 },
    { email: CORREOS.editoraSinClienta, administra: false, clienta: null },
    { email: CORREOS.primeraDeC2, administra: false, clienta: clientas.c2 },
    { email: CORREOS.segundaDeC2, administra: false, clienta: clientas.c2 },
  ];
}

async function revertirElCambio(): Promise<void> {
  const argumentos = await argumentosDeMigracion(payload);
  for (const migracion of [...MIGRACIONES_DEL_CAMBIO].reverse()) await migracion.down(argumentos);
}

async function aplicarElCambio(): Promise<void> {
  const argumentos = await argumentosDeMigracion(payload);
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

  await cargarUsuariosConElEsquemaAnterior(filasAnteriores(), credencial);

  await aplicarElCambio();
});

/** Las columnas de `usuarios` que pertenecen al modelo anterior y que todavía existen. */
async function columnasDelModeloAnterior(): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'usuarios' AND column_name IN ('rol', 'clienta_id')
    ORDER BY column_name`);
  return rows.map((fila) => String(fila["column_name"]));
}

async function existeElTipoDelRol(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(
    sql`SELECT count(*)::int AS total FROM pg_type WHERE typname = 'enum_usuarios_rol'`,
  );
  return Number(rows[0]?.["total"]) > 0;
}

describe("contracción: se van rol y clienta", () => {
  it("la base ya no tiene rol ni clienta en las personas", async () => {
    expect(await columnasDelModeloAnterior()).toEqual([]);
    expect(await existeElTipoDelRol()).toBe(false);
  });

  it("revertir la contracción rearma rol y clienta desde el modelo nuevo", async () => {
    const contraccion = migracionDelCambio("_quitar_rol_y_clienta");
    const argumentos = await argumentosDeMigracion(payload);

    const avisos = vi.spyOn(payload.logger, "warn");
    let avisado: boolean;
    try {
      await contraccion.down(argumentos);
    } finally {
      // `mockRestore` borra las llamadas anotadas: se mira antes, y se restaura pase lo que pase.
      avisado = avisos.mock.calls.length > 0;
      avisos.mockRestore();
    }
    try {
      // Las dueñas vuelven a su clienta con lo mismo que tenían: no hay nada que avisar.
      expect(avisado).toBe(false);
      expect(await columnasDelModeloAnterior()).toEqual(["clienta_id", "rol"]);
      // Las mismas filas que se cargaron con el esquema anterior: el dueño de Axs vuelve a
      // administrar, y cada dueña vuelve a su clienta. Quien no tenía nada sigue sin nada.
      const porCorreo = (filas: Array<{ email: string }>) => [...filas].sort((a, b) => a.email.localeCompare(b.email));
      expect(await leerUsuariosConElEsquemaAnterior()).toEqual(porCorreo(filasAnteriores()));
    } finally {
      await contraccion.up(argumentos);
    }
    expect(await columnasDelModeloAnterior()).toEqual([]);
  });
});

describe("sin bloqueo de documentos", () => {
  async function tablasDeLosBloqueos(): Promise<string[]> {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name LIKE 'payload_locked_documents%'
      ORDER BY table_name`);
    return rows.map((fila) => String(fila["table_name"]));
  }

  async function columnasDeLasRelaciones(): Promise<string[]> {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'payload_locked_documents_rels'
      ORDER BY column_name`);
    return rows.map((fila) => String(fila["column_name"]));
  }

  it("la base no tiene las tablas de los bloqueos, y revertir la migración las vuelve a crear con una relación a cada colección", async () => {
    expect(await tablasDeLosBloqueos()).toEqual([]);
    const migracion = migracionDelCambio("_sin_bloqueo_de_documentos");
    const argumentos = await argumentosDeMigracion(payload);

    await migracion.down(argumentos);
    try {
      expect(await tablasDeLosBloqueos()).toEqual(["payload_locked_documents", "payload_locked_documents_rels"]);
      expect(await columnasDeLasRelaciones()).toEqual([
        "cambios_de_acceso_id",
        "clientas_id",
        "id",
        "medios_id",
        "order",
        "parent_id",
        "path",
        "perfiles_id",
        "usuarios_id",
        "videos_id",
      ]);
    } finally {
      await migracion.up(argumentos);
    }
    expect(await tablasDeLosBloqueos()).toEqual([]);
  });
});

/**
 * Lo que pide la especificación (sección 9): "se comprueba, persona por persona, qué puede y qué
 * no". Para cada persona cargada con el esquema anterior, el motor dice qué permisos tiene y sobre
 * qué clientas, y se compara con lo que le daba su rol: quien administraba, todo y sobre todas;
 * quien editaba una clienta, las 17 claves de nivel clienta (las de la Dueña, que en los papeles son más
 * que lo que tenía una editora: sección 9 del diseño) solo sobre la suya, y nada de plataforma; quien no
 * tenía clienta, nada.
 */
describe("qué puede cada persona migrada, comparado con su rol anterior", () => {
  it("quien administraba puede todo sobre todas; quien editaba una clienta, las claves de nivel clienta (las de la Dueña) solo sobre la suya; quien no tenía clienta, nada", async () => {
    const req = await createLocalReq({}, payload);
    const todas = CATALOGO.claves() as ClavePermiso[];
    const deClienta = CATALOGO.delNivel("clienta");
    for (const fila of filasAnteriores()) {
      const usuario = (await migrada(fila.email)) as unknown as Record<string, unknown>;
      const persona = await personaDe(req, { ...usuario, collection: "usuarios" });
      if (!persona) throw new Error(`El motor no reconoce a ${fila.email} como persona`);
      const puedeHacer = todas.filter((clave) => puede(persona, clave)).sort();
      const esperado = fila.administra ? [...todas].sort() : fila.clienta !== null ? [...deClienta].sort() : [];

      expect({ correo: fila.email, puede: puedeHacer }).toEqual({ correo: fila.email, puede: esperado });
      expect({ correo: fila.email, filtro: filtroDeClientas(persona) }).toEqual({
        correo: fila.email,
        filtro: fila.administra ? { todas: true } : { todas: false, ids: fila.clienta !== null ? [fila.clienta] : [] },
      });
      // Lo que no puede, aunque el perfil se lo diera en los papeles: nada de plataforma sin administrar.
      if (!fila.administra) {
        expect([...permisosEfectivos(persona)].filter((clave) => !deClienta.includes(clave))).toEqual([]);
      }
    }
  });
});

describe("migración de datos de perfiles", () => {
  it("quien administraba queda de Axs, con el perfil dueño y alcance todas", async () => {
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

  it("no deja filas de relaciones vacías: ni clientas ni perfiles sin id", async () => {
    // Payload no muestra una fila con la clienta en null, así que el acceso de arriba no la ve.
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT count(*)::int AS total FROM usuarios_rels
      WHERE (path = 'clientas' AND clientas_id IS NULL) OR (path = 'perfiles' AND perfiles_id IS NULL)`);
    expect(Number(rows[0]?.["total"])).toBe(0);
  });

  it("el nombre de un perfil es único también en la base, y protegido vale false si no se dice", async () => {
    // Lo que fija la migración por debajo de Payload: el índice único y el valor por defecto.
    const nombre = `Perfil de la base ${Date.now()}`;
    const { rows } = await payload.db.drizzle.execute(
      sql`INSERT INTO perfiles (nombre, tipo) VALUES (${nombre}, 'clienta') RETURNING id, protegido`,
    );
    try {
      expect(rows[0]?.["protegido"]).toBe(false);
      await expect(
        payload.db.drizzle.execute(sql`INSERT INTO perfiles (nombre, tipo) VALUES (${nombre}, 'axs')`),
      ).rejects.toThrow();
    } finally {
      await payload.db.drizzle.execute(sql`DELETE FROM perfiles WHERE nombre = ${nombre}`);
    }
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
    // Este tramo termina antes de la migración que renombra el perfil de quien es titular de un cliente y antes
    // de las que le dan `sitio.publicar` y `productos.*` a quien edita el sitio: la de datos de perfiles todavía
    // deja las cosas como estaban entonces.
    const posteriores = ["sitio.publicar", "productos.ver", "productos.editar"];
    const esperados = PERFILES_INICIALES_ESPERADOS.map((perfil) => ({
      ...perfil,
      nombre: perfil.clave === CLAVE_DUENA_CLIENTA ? NOMBRE_ANTERIOR_DE_LA_TITULAR : perfil.nombre,
      permisos: perfil.permisos.filter((clave) => !posteriores.includes(clave)).sort(),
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
    const migracionDeDatos = migracionDelCambio("_datos_de_perfiles");
    // La migración de datos corre sobre el modelo viejo: la contracción, que va después, se revierte
    // antes y se vuelve a aplicar al final.
    const contraccion = migracionDelCambio("_quitar_rol_y_clienta");
    const argumentos = await argumentosDeMigracion(payload);
    const perfilPropio = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const accesoAntes = await accesoConPerfilesPorNombre();
    await contraccion.down(argumentos);
    const modeloViejoAntes = await leerUsuariosConElEsquemaAnterior();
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
    await contraccion.up(argumentos);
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
        message: `El cliente ${await nombreDeLaClienta(clientas.c1)} ya tiene la persona que incluye su plan.`,
      }),
    ]);
    expect(sinClientas.status).toBe(400);
    expect(await erroresDeCampo(sinClientas)).toEqual([
      expect.objectContaining({ path: "clientas", message: "Hay que asignarle al menos un cliente." }),
    ]);
    expect(Object.keys(await accesoDeCadaPersona())).toHaveLength(Object.keys(CORREOS).length);
  });

  it("la dueña migrada no puede borrarse a sí misma", async () => {
    const duena = await migrada(CORREOS.editoraDeC1);

    const respuesta = await pedir("DELETE", `/api/usuarios/${duena.id}`, { como: duena });

    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as { errors: Array<{ message: string }> };
    expect(cuerpo.errors.map((error) => error.message)).toEqual([
      `El cliente ${await nombreDeLaClienta(clientas.c1)} no puede quedarse sin una persona con el perfil «${(await perfilDuena()).nombre}».`,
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

/**
 * Las formas del modelo nuevo que el viejo no puede expresar (cabecera de la migración que quita
 * `rol` y `clienta`). Va al final: crea personas y un perfil, y eso deja entradas en el registro de
 * cambios, que un test de arriba comprueba vacío después de migrar.
 */
describe("revertir la contracción con formas que el modelo viejo no expresa", () => {
  it("revertir la contracción no le da una clienta a quien no tiene perfiles, y a quien tiene varias le deja la primera", async () => {
    // Se crean y se borran acá: los demás tests cuentan a las personas migradas.
    const clienta = (id: number) => payload.findByID({ collection: "clientas", id, depth: 0, overrideAccess: true });
    const perfilDeAxs = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] });
    const sinPerfiles = await crearPersona({ tipo: "clienta", clientas: [await clienta(clientas.c3)] });
    const conVarias = await crearPersona({
      tipo: "clienta",
      clientas: [await clienta(clientas.c3), await clienta(clientas.c1)],
      perfiles: [await perfilEditora()],
    });
    const deAxsSinElDueno = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfilDeAxs] });
    const contraccion = migracionDelCambio("_quitar_rol_y_clienta");
    const argumentos = await argumentosDeMigracion(payload);

    const avisos = vi.spyOn(payload.logger, "warn").mockImplementation(() => undefined);
    let mensajes: unknown[];
    try {
      await contraccion.down(argumentos);
    } finally {
      // `mockRestore` borra las llamadas anotadas: se copian antes.
      mensajes = avisos.mock.calls.map(([mensaje]) => mensaje);
      avisos.mockRestore();
    }
    let revertidas: Awaited<ReturnType<typeof leerUsuariosConElEsquemaAnterior>>;
    try {
      revertidas = await leerUsuariosConElEsquemaAnterior();
    } finally {
      await contraccion.up(argumentos);
      for (const persona of [sinPerfiles, conVarias, deAxsSinElDueno]) {
        await payload.delete({ collection: "usuarios", id: persona.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      }
      await payload.delete({ collection: "perfiles", id: perfilDeAxs.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    }

    const deEstas = (correo: string) => revertidas.find((fila) => fila.email === correo);
    // Sin perfiles no podía nada, aunque tuviera una clienta: en el modelo viejo tampoco.
    expect(deEstas(sinPerfiles.email)).toEqual({ email: sinPerfiles.email, administra: false, clienta: null });
    // Varias clientas: la primera asignada (no la de menor id).
    expect(deEstas(conVarias.email)).toEqual({ email: conVarias.email, administra: false, clienta: clientas.c3 });
    // De Axs sin el perfil dueño: no pasa a administrar.
    expect(deEstas(deAxsSinElDueno.email)).toEqual({ email: deAxsSinElDueno.email, administra: false, clienta: null });
    // El `down()` avisa a quién revisar, en dos listas: quien puede quedar con más (pasa a editar toda su
    // clienta sin ser su dueña) y quien puede quedar con menos (tenía alcance todas sin ser dueño de
    // Axs, o más de una clienta). Quien tiene varias clientas y no es dueña está en las dos.
    const nombreDeC3 = (await clienta(clientas.c3)).nombre;
    expect(mensajes).toEqual([
      [
        "Al revertir la contracción, revisar a estas personas.",
        "Pueden quedar con más de lo que tenían (editan toda su clienta sin tener el perfil de dueña):",
        `- ${conVarias.email} (${nombreDeC3})`,
        "Pueden quedar con menos de lo que tenían (tenían alcance todas sin ser dueño de Axs, o más de una clienta, y quedan con una sola o con ninguna):",
        `- ${conVarias.email} (queda con ${nombreDeC3})`,
        `- ${deAxsSinElDueno.email} (queda sin clienta)`,
      ].join("\n"),
    ]);
  });
});
