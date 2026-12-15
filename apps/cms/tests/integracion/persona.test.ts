import { sql } from "@payloadcms/db-postgres";
import { APIError, Forbidden, createLocalReq, jwtSign } from "payload";
import type { ClientUser, FieldAccess, Payload, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { Clientas, MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import { Usuarios } from "@/collections/Usuarios";
import type { Clienta, Usuario } from "@/payload-types";
import { eligeClienta, exigir, regla, reglaDeGlobal } from "@/permisos/acceso";
import { ACTOR_DE_SISTEMA, esActorDeSistema } from "@/permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "@/permisos/errores";
import { PERSONA_DE_SISTEMA, debeCambiarSuClave, personaDe, resolverPersona } from "@/permisos/persona";
import {
  crearAdministradorAxs,
  crearClienta,
  crearEditora,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  perfilEditora,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * La puerta de permisos: el actor de sistema, la persona de cada petición y la fábrica de reglas,
 * con `clientas` como primera colección que pasa por ella. Las operaciones van por HTTP o por la
 * API local con las reglas activas; las funciones de la puerta se llaman también directo, para
 * aislar cada barrera.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Opciones de la API local que hacen correr las reglas como ese usuario. */
function como(usuario: Usuario | UsuarioDeTest) {
  return { user: { ...usuario, collection: "usuarios" as const }, overrideAccess: false as const };
}

/** El usuario tal como está guardado, con sus relaciones como ids sueltos. */
async function conIds(usuario: Usuario): Promise<Usuario> {
  return payload.findByID({ collection: "usuarios", id: usuario.id, depth: 0, overrideAccess: true });
}

/** Una petición de la API local con ese usuario, para llamar a las reglas directo. */
async function peticionDe(usuario?: Usuario): Promise<PayloadRequest> {
  return createLocalReq(usuario ? { user: { ...usuario, collection: "usuarios" } } : {}, payload);
}

async function idsDeClientasQueLista(opciones: ReturnType<typeof como>): Promise<number[]> {
  const { docs } = await payload.find({ collection: "clientas", pagination: false, ...opciones });
  return docs.map((clienta) => clienta.id).sort((a, b) => a - b);
}

async function existeClienta(slug: string): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: "clientas",
    where: { slug: { equals: slug } },
    overrideAccess: true,
  });
  return totalDocs > 0;
}

/** Una persona de Axs con alcance `todas` y un perfil con solo esos permisos. */
async function personaDeAxsCon(permisos: Parameters<typeof crearPerfil>[0]["permisos"]) {
  return crearPersona({
    tipo: "axs",
    alcance: "todas",
    perfiles: [await crearPerfil({ tipo: "axs", permisos })],
  });
}

/** Una persona de una clienta con un perfil que solo deja ver las fotos: sin nada de clientas ni personas. */
async function personaSoloConFotos(clienta: Clienta) {
  return crearPersona({
    tipo: "clienta",
    clientas: [clienta],
    perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] })],
  });
}

function accesoDeCampo(nombre: string): { create: FieldAccess; update: FieldAccess } {
  const campo = Clientas.fields.find((candidato) => "name" in candidato && candidato.name === nombre);
  const acceso = campo && "access" in campo ? campo.access : undefined;
  if (!acceso?.create || !acceso.update) throw new Error(`El campo ${nombre} no tiene acceso de alta y de edición`);
  return { create: acceso.create, update: acceso.update };
}

describe("la persona de cada petición", () => {
  it("por REST, una editora lista solo su clienta", async () => {
    const propia = await crearClienta();
    await crearClienta();
    const editora = await crearEditora(propia);

    const respuesta = await pedir("GET", "/api/clientas", { como: editora });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Clienta[] };
    expect(docs.map((clienta) => clienta.id)).toEqual([propia.id]);
  });

  it("con los perfiles como ids decide lo mismo que con los perfiles poblados", async () => {
    // Dos clientas: el modelo viejo (una sola clienta) listaría una, el motor lista las dos.
    const [a, b] = [await crearClienta(), await crearClienta()];
    const editora = await crearPersona({ tipo: "clienta", clientas: [a, b], perfiles: [await perfilEditora()] });
    const guardada = await conIds(editora);
    expect(guardada.perfiles).toEqual([(await perfilEditora()).id]);

    expect(await idsDeClientasQueLista(como(guardada))).toEqual([a.id, b.id].sort((x, y) => x - y));
    expect(await idsDeClientasQueLista(como(editora))).toEqual(await idsDeClientasQueLista(como(guardada)));
    const slug = `ids-sueltos-${Date.now()}`;
    await expect(
      payload.create({
        collection: "clientas",
        data: { nombre: "Intrusa", slug, maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
        ...como(guardada),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await existeClienta(slug)).toBe(false);
  });

  it("con los perfiles como ids, la persona de una petición se resuelve una sola vez", async () => {
    const guardada = await conIds(await crearEditora(await crearClienta()));
    const req = await peticionDe(guardada);
    const espia = vi.spyOn(payload, "find");
    const consultasDePerfiles = () =>
      espia.mock.calls.filter(([opciones]) => opciones.collection === "perfiles").length;
    try {
      const primera = resolverPersona(req);
      const segunda = resolverPersona(req);
      expect(segunda).toBe(primera);
      expect((await primera)?.perfiles.map((perfil) => perfil.id)).toEqual(guardada.perfiles);
      expect(consultasDePerfiles()).toBe(1);

      req.user = { ...guardada, collection: "usuarios" };
      const otra = resolverPersona(req);
      expect(otra).not.toBe(primera);
      await otra;
      expect(consultasDePerfiles()).toBe(2);
    } finally {
      espia.mockRestore();
    }
  });

  it("si solo se pide la marca, no se arma la persona", async () => {
    // Renovar la sesión solo pide la marca: armar la persona sería una consulta de más.
    const guardada = await conIds(await crearEditora(await crearClienta()));
    const req = await peticionDe(guardada);
    const espia = vi.spyOn(payload, "find");
    try {
      expect(await debeCambiarSuClave(req)).toBe(false);
      await new Promise((listo) => setImmediate(listo));
      expect(espia.mock.calls.filter(([opciones]) => opciones.collection === "perfiles")).toHaveLength(0);
    } finally {
      espia.mockRestore();
    }
  });

  it("si falla la lectura de la marca y solo se pidió la marca, el error no queda sin atender", async () => {
    // Al renovar la sesión nadie espera a la persona: un rechazo suyo quedaría sin atender.
    const req = await peticionDe(await crearEditora(await crearClienta()));
    const sinAtender: unknown[] = [];
    const anotar = (motivo: unknown) => sinAtender.push(motivo);
    process.on("unhandledRejection", anotar);
    vi.spyOn(payload.db, "findOne").mockRejectedValueOnce(new Error("falla simulada"));
    try {
      await expect(debeCambiarSuClave(req)).rejects.toThrow("falla simulada");
      await new Promise((listo) => setImmediate(listo));
    } finally {
      process.off("unhandledRejection", anotar);
      vi.restoreAllMocks();
    }
    expect(sinAtender).toEqual([]);
  });

  it("personaDe de un documento de usuarios sin collection da su persona", async () => {
    const clienta = await crearClienta();
    const editora = await crearEditora(clienta);
    const perfil = await perfilEditora();
    // Payload 3.93.0 le pone `collection` a lo que lee de una colección de autenticación; el
    // `originalDoc` de un hook y el `data` de un alta llegan sin ella. Las dos formas son personas.
    const leido = await conIds(editora);
    expect(leido.collection).toBe("usuarios");
    const { collection: _coleccion, ...sinCollection } = leido;
    const req = await peticionDe();
    const esperada = {
      id: editora.id,
      tipo: "clienta",
      alcance: "asignadas",
      clientas: [clienta.id],
      perfiles: [{ id: perfil.id, tipo: perfil.tipo, clave: null, permisos: perfil.permisos }],
    };

    expect(await personaDe(req, sinCollection)).toEqual(esperada);
    expect(await personaDe(req, leido)).toEqual(esperada);
    expect(await personaDe(req, { ...leido, collection: "medios" })).toBeNull();
    expect(await personaDe(req, null)).toBeNull();
    expect(await personaDe(req, { id: editora.id, collection: "usuarios" })).toBeNull();
  });

  it("los datos de un alta, todavía sin id, son una persona que no es nadie más", async () => {
    const clienta = await crearClienta();
    const perfil = await perfilEditora();

    const nueva = await personaDe(await peticionDe(), {
      tipo: "clienta",
      alcance: "asignadas",
      clientas: [clienta.id],
      perfiles: [perfil.id],
    });

    expect(nueva?.clientas).toEqual([clienta.id]);
    expect(nueva?.perfiles.map((perfilDeLaNueva) => perfilDeLaNueva.id)).toEqual([perfil.id]);
    expect(Number.isNaN(nueva?.id)).toBe(true);
    // En una petición, en cambio, quien opera tiene que tener su id.
    expect(await personaDe(await peticionDe(), { tipo: "axs", alcance: "todas", perfiles: [], collection: "usuarios" })).toBeNull();
  });

  it("sin tipo o sin alcance no es una persona, aunque lo otro sea válido", async () => {
    const req = await peticionDe();

    expect(await personaDe(req, { id: 1, collection: "usuarios", alcance: "asignadas", clientas: [], perfiles: [] })).toBeNull();
    expect(await personaDe(req, { id: 1, collection: "usuarios", tipo: "clienta", clientas: [], perfiles: [] })).toBeNull();
  });

  it("un documento sin collection con un id que no es un número no es una persona", async () => {
    const req = await peticionDe();

    expect(await personaDe(req, { id: "5", tipo: "clienta", alcance: "asignadas", clientas: [], perfiles: [] })).toBeNull();
  });

  it("con los perfiles mezclados, unos poblados y otros como ids, los cuenta a todos", async () => {
    const clienta = await crearClienta();
    const poblado = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const comoId = await crearPerfil({ tipo: "clienta", permisos: ["videos.ver"] });

    const persona = await personaDe(await peticionDe(), {
      id: 1,
      collection: "usuarios",
      tipo: "clienta",
      alcance: "asignadas",
      clientas: [clienta.id],
      perfiles: [poblado, comoId.id],
    });

    expect(persona?.perfiles.map((perfil) => perfil.id)).toEqual([poblado.id, comoId.id]);
  });

  it("un perfil a medio poblar, sin tipo o sin permisos, se lee de la base", async () => {
    const clienta = await crearClienta();
    const perfil = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const req = await peticionDe();
    const conPerfil = (parcial: Record<string, unknown>) =>
      personaDe(req, { id: 1, collection: "usuarios", tipo: "clienta", alcance: "asignadas", clientas: [clienta.id], perfiles: [parcial] });
    const esperado = [{ id: perfil.id, tipo: "clienta", clave: null, permisos: perfil.permisos }];

    expect((await conPerfil({ id: perfil.id, tipo: "clienta" }))?.perfiles).toEqual(esperado);
    expect((await conPerfil({ id: perfil.id, permisos: ["fotos.ver"] }))?.perfiles).toEqual(esperado);
  });

  it("los perfiles que llegan como ids se leen dentro de la transacción de la petición", async () => {
    const clienta = await crearClienta();
    const req = await peticionDe();
    const transaccion = await payload.db.beginTransaction();
    if (transaccion === null) throw new Error("La base no abrió una transacción");
    req.transactionID = transaccion;
    try {
      // Un perfil que existe solo dentro de esta transacción, todavía sin confirmar.
      const nuevo = await payload.db.create({
        collection: "perfiles",
        data: { nombre: `Solo en la transacción ${Date.now()}`, tipo: "clienta", permisos: ["fotos.ver"], protegido: false },
        req,
      });

      const persona = await personaDe(req, {
        id: 1,
        collection: "usuarios",
        tipo: "clienta",
        alcance: "asignadas",
        clientas: [clienta.id],
        perfiles: [nuevo["id"]],
      });

      expect(persona?.perfiles.map((perfil) => perfil.id)).toEqual([nuevo["id"]]);
    } finally {
      await payload.db.rollbackTransaction(transaccion);
    }
  });

  it("una clienta que llega como texto con su número cuenta igual que su número, y lo demás se descarta", async () => {
    // Los hooks de `usuarios` leen las clientas del dato con el mismo ayudante: no pueden ver
    // listas distintas de las que ve la persona.
    const [una, otra] = [await crearClienta(), await crearClienta()];

    const nueva = await personaDe(await peticionDe(), {
      tipo: "clienta",
      alcance: "asignadas",
      clientas: [String(una.id), { id: otra.id }, "no-es-un-id", null],
      perfiles: [],
    });

    expect(nueva?.clientas).toEqual([una.id, otra.id]);
  });

  it("el actor de sistema da la persona de sistema", async () => {
    expect(await personaDe(await peticionDe(), ACTOR_DE_SISTEMA)).toBe(PERSONA_DE_SISTEMA);
    expect(PERSONA_DE_SISTEMA.id).toBe(ACTOR_DE_SISTEMA.id);
  });

  it("el actor de sistema llega a las reglas sin copiarse", async () => {
    const clienta = await crearClienta();
    expect(esActorDeSistema(ACTOR_DE_SISTEMA)).toBe(true);

    const { docs } = await payload.find({
      collection: "clientas",
      where: { id: { equals: clienta.id } },
      user: ACTOR_DE_SISTEMA,
      overrideAccess: false,
    });

    expect(docs.map((doc) => doc.id)).toEqual([clienta.id]);
  });

  it("una copia del actor de sistema no es el actor de sistema", async () => {
    const copia = { ...ACTOR_DE_SISTEMA };
    expect(esActorDeSistema(copia)).toBe(false);
    await expect(
      payload.find({ collection: "clientas", user: copia, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("una persona guardada con el id del actor de sistema no es el actor de sistema", async () => {
    const modelo = await crearEditora();
    const { rows } = await payload.db.drizzle.execute(
      sql`SELECT hash, salt FROM usuarios WHERE id = ${modelo.id}`,
    );
    const correo = `id-del-actor-${Date.now()}@prueba.test`;
    const sesion = `sesion-id-del-actor-${Date.now()}`;
    try {
      await payload.db.drizzle.execute(sql`
        INSERT INTO usuarios (id, email, tipo, alcance, hash, salt)
        VALUES (${ACTOR_DE_SISTEMA.id}, ${correo}, 'clienta', 'asignadas', ${rows[0]?.["hash"]}, ${rows[0]?.["salt"]})`);
      // Las sesiones están activas: el token solo vale con una sesión guardada de esa persona.
      await payload.db.drizzle.execute(sql`
        INSERT INTO usuarios_sessions (_order, _parent_id, id, created_at, expires_at)
        VALUES (1, ${ACTOR_DE_SISTEMA.id}, ${sesion}, now(), now() + interval '1 hour')`);
      const { token } = await jwtSign({
        fieldsToSign: { id: ACTOR_DE_SISTEMA.id, collection: "usuarios", email: correo, sid: sesion },
        secret: payload.secret,
        tokenExpiration: 3600,
      });

      const respuesta = await pedir("GET", "/api/clientas", {
        cabeceras: { Authorization: `JWT ${token}` },
      });

      expect(respuesta.status).toBe(403);
    } finally {
      await payload.db.drizzle.execute(sql`DELETE FROM usuarios WHERE id = ${ACTOR_DE_SISTEMA.id}`);
    }
  });
});

describe("la fábrica de reglas", () => {
  it("la fábrica de reglas devuelve true solo sin restricciones", async () => {
    const clienta = await crearClienta();
    const editora = await crearEditora(clienta);
    const dueno = await crearAdministradorAxs();
    const sinPermiso = await personaSoloConFotos(clienta);
    const aplicar = async (usuario: Usuario, resultado: ReturnType<typeof regla>) =>
      resultado({ req: { user: { ...usuario, collection: "usuarios" }, payload } as unknown as PayloadRequest });

    expect(await aplicar(editora, regla("clientas.ver", { campoTipo: "tipo" }))).toEqual({
      tipo: { equals: "clienta" },
    });
    expect(await aplicar(dueno, regla("clientas.ver", { campoTipo: "tipo" }))).toBe(true);
    expect(await aplicar(dueno, regla("clientas.ver", { campoClienta: "clientas" }))).toBe(true);
    expect(await aplicar(dueno, regla("clientas.ver", { sinProtegidos: true }))).toEqual({
      protegido: { not_equals: true },
    });
    expect(
      await aplicar(
        editora,
        regla("clientas.ver", { campoClienta: "clientas", campoTipo: "tipo", sinProtegidos: true }),
      ),
    ).toEqual({
      and: [
        { clientas: { in: [clienta.id] } },
        { tipo: { equals: "clienta" } },
        { protegido: { not_equals: true } },
      ],
    });
    expect(await aplicar(sinPermiso, regla("personas.ver", { campoClienta: "clientas", incluirPropio: true }))).toEqual({
      id: { equals: sinPermiso.id },
    });
    expect(await aplicar(sinPermiso, regla("personas.ver", { campoClienta: "clientas" }))).toBe(false);
  });

  it("con incluirPropio, lo que permite el permiso se suma a la propia persona", async () => {
    const clienta = await crearClienta();
    const editora = await crearEditora(clienta);
    const dueno = await crearAdministradorAxs();

    expect(await regla("clientas.ver", { campoClienta: "id", incluirPropio: true })({ req: await peticionDe(editora) })).toEqual({
      or: [{ id: { in: [clienta.id] } }, { id: { equals: editora.id } }],
    });
    expect(await regla("clientas.ver", { campoClienta: "id", incluirPropio: true })({ req: await peticionDe(dueno) })).toBe(true);
  });

  it("una persona inactiva no se alcanza ni a sí misma", async () => {
    // Con perfiles y sin clientas: `puede` ya la niega, así que solo el primer paso de la regla
    // evita que `incluirPropio` le devuelva su propio documento.
    const sinClientas = await crearPersona({ tipo: "clienta", perfiles: [await perfilEditora()] });

    expect(await regla("personas.ver", { incluirPropio: true })({ req: await peticionDe(sinClientas) })).toBe(false);
  });

  it("una persona con perfiles y sin clientas no puede listar clientas", async () => {
    const sinClientas = await crearPersona({ tipo: "clienta", perfiles: [await perfilEditora()] });

    await expect(payload.find({ collection: "clientas", ...como(sinClientas) })).rejects.toBeInstanceOf(Forbidden);
  });

  it("borrar una clienta deja a sus personas sin acceso", async () => {
    const clienta = await crearClienta();
    const editora = await crearEditora(clienta);
    const dueno = await crearAdministradorAxs();
    expect(await idsDeClientasQueLista(como(editora))).toEqual([clienta.id]);

    await payload.delete({ collection: "clientas", id: clienta.id, ...como(dueno) });

    const recargada = await payload.findByID({ collection: "usuarios", id: editora.id, overrideAccess: true });
    await expect(payload.find({ collection: "clientas", ...como(recargada) })).rejects.toBeInstanceOf(Forbidden);
  });

  it("un perfil con una clave que el código no tiene no da nada", async () => {
    const clienta = await crearClienta();
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await perfilEditora()] });
    const conPerfil = (permisos: string[]) => ({
      ...persona,
      perfiles: [{ tipo: "clienta", clave: null, permisos }],
    }) as unknown as Usuario;

    await expect(
      payload.find({ collection: "clientas", ...como(conPerfil(["tienda.vender"])) }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await idsDeClientasQueLista(como(conPerfil(["tienda.vender", "clientas.ver"])))).toEqual([clienta.id]);
  });

  it("una persona de Axs con clientas asignadas ve solo esas", async () => {
    const [a, b] = [await crearClienta(), await crearClienta()];
    await crearClienta();
    const persona = await crearPersona({
      tipo: "axs",
      alcance: "asignadas",
      clientas: [a, b],
      perfiles: [await crearPerfil({ tipo: "axs", permisos: ["clientas.crear"] })],
    });

    const respuesta = await pedir("GET", "/api/clientas", { como: persona });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Clienta[] };
    expect(docs.map((clienta) => clienta.id).sort((x, y) => x - y)).toEqual([a.id, b.id].sort((x, y) => x - y));
  });

  it("no puede crear una clienta aunque su perfil lo permita", async () => {
    const persona = await crearPersona({
      tipo: "axs",
      alcance: "asignadas",
      clientas: [await crearClienta()],
      perfiles: [await crearPerfil({ tipo: "axs", permisos: ["clientas.crear"] })],
    });
    const slug = `asignadas-crea-${Date.now()}`;

    const respuesta = await pedir("POST", "/api/clientas", {
      como: persona,
      json: { nombre: "Nueva", slug, maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
    });

    expect(respuesta.status).toBe(403);
    expect(await existeClienta(slug)).toBe(false);
  });
});

describe("las clientas por el motor", () => {
  it("solo Axs cambia el máximo de personas de una clienta", async () => {
    const clienta = await crearClienta();
    const editora = await crearEditora(clienta);
    const dueno = await crearAdministradorAxs();

    await expect(
      payload.update({ collection: "clientas", id: clienta.id, data: { maximoDePersonas: 4 }, ...como(editora) }),
    ).rejects.toBeInstanceOf(Forbidden);
    const intacta = await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true });
    expect(intacta.maximoDePersonas).toBe(MAXIMO_DE_PERSONAS_INICIAL);

    await payload.update({ collection: "clientas", id: clienta.id, data: { maximoDePersonas: 4 }, ...como(dueno) });
    const editada = await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true });
    expect(editada.maximoDePersonas).toBe(4);
  });

  it("el acceso de campo del máximo de personas solo deja a quien edita clientas", async () => {
    const campo = accesoDeCampo("maximoDePersonas");
    const conVer = await peticionDe(await personaDeAxsCon(["clientas.ver"]));
    const conEditar = await peticionDe(await personaDeAxsCon(["clientas.editar"]));
    const conCrear = await peticionDe(await personaDeAxsCon(["clientas.crear"]));

    expect(await campo.update({ req: conVer })).toBe(false);
    expect(await campo.create({ req: conVer })).toBe(false);
    expect(await campo.update({ req: conEditar })).toBe(true);
    expect(await campo.create({ req: conEditar })).toBe(false);
    expect(await campo.create({ req: conCrear })).toBe(true);
    expect(await campo.update({ req: conCrear })).toBe(false);
  });

  it("el menú oculta Clientas a quien no tiene clientas.ver", async () => {
    const decide = Clientas.admin?.hidden;
    if (typeof decide !== "function") throw new Error("Clientas no decide su menú con una función");
    // El panel le pasa el usuario de la sesión, con `collection`; el tipo de Payload es más estrecho.
    const ocultoPara = (usuario: Usuario | null) =>
      decide({ user: (usuario ? { ...usuario, collection: "usuarios" } : null) as unknown as ClientUser });
    const clienta = await crearClienta();
    const editora = await crearEditora(clienta);

    expect(ocultoPara(await personaSoloConFotos(clienta))).toBe(true);
    expect(ocultoPara(editora)).toBe(false);
    expect(ocultoPara(null)).toBe(true);
    // Sin los perfiles poblados no se sabe qué tiene: se oculta.
    expect(ocultoPara(await conIds(editora))).toBe(true);
    // Tampoco con uno poblado que alcanzaría y otro como id: no se decide con media persona.
    const otroPerfil = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    expect(ocultoPara({ ...editora, perfiles: [...(editora.perfiles ?? []), otroPerfil.id] })).toBe(true);
  });

  it("el menú oculta Personas a quien no tiene personas.ver", async () => {
    const decide = Usuarios.admin?.hidden;
    if (typeof decide !== "function") throw new Error("Usuarios no decide su menú con una función");
    const ocultoPara = (usuario: Usuario | null) =>
      decide({ user: (usuario ? { ...usuario, collection: "usuarios" } : null) as unknown as ClientUser });
    const clienta = await crearClienta({ maximoDePersonas: 5 });
    const editora = await crearEditora(clienta);
    const conPersonas = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["personas.ver"] })],
    });

    expect(ocultoPara(editora)).toBe(true);
    expect(ocultoPara(conPersonas)).toBe(false);
    expect(ocultoPara(null)).toBe(true);
  });
});

describe("las otras reglas de la puerta", () => {
  it("la regla de un global mira el permiso y la clienta del global", async () => {
    const [a, b] = [await crearClienta(), await crearClienta()];
    const delGlobal = reglaDeGlobal("sitio.ver", async () => a.id);
    const sinClienta = reglaDeGlobal("sitio.ver", async () => undefined);

    expect(await delGlobal({ req: await peticionDe(await crearEditora(a)) })).toBe(true);
    expect(await delGlobal({ req: await peticionDe(await crearEditora(b)) })).toBe(false);
    expect(await delGlobal({ req: await peticionDe(await personaSoloConFotos(a)) })).toBe(false);
    expect(await delGlobal({ req: await peticionDe() })).toBe(false);
    expect(await sinClienta({ req: await peticionDe(await crearEditora(a)) })).toBe(false);
    expect(await sinClienta({ req: await peticionDe(await crearAdministradorAxs()) })).toBe(true);
  });

  it("elige la clienta quien tiene todas o más de una", async () => {
    const [a, b] = [await crearClienta(), await crearClienta()];
    const elige = eligeClienta();
    const dosClientas = await crearPersona({ tipo: "clienta", clientas: [a, b], perfiles: [await perfilEditora()] });
    // Alcance todas y sin perfiles: inactiva. Este camino no pasa por `puede`.
    const inactivaConTodas = await crearPersona({ tipo: "axs", alcance: "todas" });

    expect(await elige({ req: await peticionDe(await crearAdministradorAxs()) })).toBe(true);
    expect(await elige({ req: await peticionDe(dosClientas) })).toBe(true);
    expect(await elige({ req: await peticionDe(await crearEditora(a)) })).toBe(false);
    expect(await elige({ req: await peticionDe(inactivaConTodas) })).toBe(false);
    expect(await elige({ req: await peticionDe() })).toBe(false);
  });

  it("exigir devuelve la persona o lanza PermisoDenegado", async () => {
    const dueno = await crearAdministradorAxs();
    const editora = await crearEditora(await crearClienta());

    expect((await exigir(await peticionDe(dueno), "clientas.crear")).id).toBe(dueno.id);
    const rechazo = await exigir(await peticionDe(editora), "clientas.crear").catch((error: unknown) => error);
    expect(rechazo).toBeInstanceOf(PermisoDenegado);
    expect((rechazo as PermisoDenegado).message).toBe('Hace falta el permiso "clientas.crear".');
    await expect(exigir(await peticionDe(), "clientas.ver")).rejects.toBeInstanceOf(PermisoDenegado);
  });

  it("los errores de la puerta dicen su estado", () => {
    const denegado = new PermisoDenegado("No se puede.");
    expect(denegado).toBeInstanceOf(Forbidden);
    expect([denegado.status, denegado.message]).toEqual([403, "No se puede."]);

    const incumplida = new ReglaIncumplida("Queda sin dueña.");
    expect(incumplida).toBeInstanceOf(APIError);
    expect([incumplida.status, incumplida.isPublic, incumplida.message]).toEqual([400, true, "Queda sin dueña."]);
  });
});
