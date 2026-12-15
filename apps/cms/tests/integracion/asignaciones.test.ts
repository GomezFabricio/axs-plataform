import { Forbidden, ValidationError, createLocalReq } from "payload";
import type { CollectionAfterReadHook, FilterOptionsProps, Payload, PayloadRequest, RelationshipField, Where } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { Usuarios } from "@/collections/Usuarios";
import { conElCambio } from "@/collections/consultasDePersonas";
import {
  comprobarAlTerminarLaOperacion,
  noDejarSinDuenos,
  repartirSoloLoQueCabe,
  validarCombinacion,
} from "@/collections/reglasDePersonas";
import type { Clienta, Perfil, Usuario } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { ReglaIncumplida } from "@/permisos/errores";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS } from "@/permisos/perfilesDuenos";
import {
  accesoDe,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearGestorDePerfiles,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  perfilDuena,
  perfilDuenoDeAxs,
  perfilEditora,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Asignar perfiles, alcance y clientas (reglas 3, 4 y 10 del diseño y las combinaciones válidas de
 * la sección 5). Cada rechazo comprueba el efecto: la persona quedó igual o no se creó. Cada test
 * crea sus propias clientas y personas.
 */

const CLAVE = "clave-de-asignaciones-2026";

let payload: Payload;
let secuencia = 0;

function correoNuevo(): string {
  secuencia += 1;
  return `asignaciones-${secuencia}@prueba.test`;
}

function comoUsuario<T extends object>(usuario: T) {
  return { ...usuario, collection: "usuarios" as const };
}

/** La API local sin reglas de acceso, con esa persona como `user`. */
function sinReglas(usuario: UsuarioDeTest) {
  return { overrideAccess: true as const, user: comoUsuario(usuario) };
}

async function guardada(usuario: Pick<Usuario, "id">): Promise<Usuario> {
  return payload.findByID({ collection: "usuarios", id: usuario.id, depth: 0, overrideAccess: true });
}

async function existe(usuario: Pick<Usuario, "id">): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: "usuarios",
    where: { id: { equals: usuario.id } },
    overrideAccess: true,
  });
  return totalDocs === 1;
}

async function personasConCorreo(correo: string): Promise<number> {
  const { totalDocs } = await payload.count({
    collection: "usuarios",
    where: { email: { equals: correo } },
    overrideAccess: true,
  });
  return totalDocs;
}

/** Todos los mensajes de una respuesta de error de Payload: los del error y los de cada campo. */
async function mensajesDe(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as {
    errors?: Array<{ message?: string; data?: { errors?: Array<{ message?: string }> } }>;
  };
  return (cuerpo.errors ?? []).flatMap((error) => [
    error.message ?? "",
    ...(error.data?.errors ?? []).map((campo) => campo.message ?? ""),
  ]);
}

/** Los errores de campo de una respuesta de error de Payload. */
async function erroresDeCampo(respuesta: Response): Promise<Array<{ path?: string; message?: string }>> {
  const cuerpo = (await respuesta.json()) as {
    errors?: Array<{ data?: { errors?: Array<{ path?: string; message?: string }> } }>;
  };
  return (cuerpo.errors ?? []).flatMap((error) => error.data?.errors ?? []);
}

/** La llamada se rechaza con esa clase de error y con ese mensaje. */
async function debeRechazar(intento: Promise<unknown>, clase: abstract new (...args: never[]) => Error, mensaje?: string) {
  const error = await intento.then(
    () => undefined,
    (causa: unknown) => causa,
  );
  expect(error, "la llamada tendría que haberse rechazado").toBeInstanceOf(clase);
  if (mensaje !== undefined) {
    const textos = [
      (error as Error).message,
      ...(((error as { data?: { errors?: Array<{ message?: string }> } }).data?.errors ?? []).map((e) => e.message ?? "")),
    ];
    expect(textos).toContain(mensaje);
  }
}

/** Datos de un alta tal como llegan por la API. */
function datosDeAlta(extra: Record<string, unknown> = {}) {
  return { email: correoNuevo(), password: CLAVE, ...extra } as unknown as Omit<Usuario, "id" | "createdAt" | "updatedAt">;
}

/** Una clienta con lugar para varias personas. */
async function clientaConLugar(): Promise<Clienta> {
  return crearClienta({ maximoDePersonas: 5 });
}

/** Una persona de esa clienta (o de esas), sin perfiles salvo los que se pidan. */
async function deLaClienta(clientas: Clienta | Clienta[], perfiles: Perfil[] = []): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "clienta", clientas: Array.isArray(clientas) ? clientas : [clientas], perfiles });
}

/** Un perfil normal de una clienta y uno con un permiso reservado. */
async function perfilNormalDeClienta(): Promise<Perfil> {
  return crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
}

async function perfilReservadoDeClienta(): Promise<Perfil> {
  return crearPerfil({ tipo: "clienta", permisos: ["personas.asignarPerfiles"] });
}

function mensajeDelReparto(perfil: Pick<Perfil, "nombre">): string {
  return `Solo un dueño puede dar o quitar un perfil con permisos reservados: «${perfil.nombre}».`;
}

function mensajeDelTope(clienta: Pick<Clienta, "nombre">, maximo: number): string {
  return maximo === 1
    ? `La clienta ${clienta.nombre} ya tiene la persona que incluye su plan.`
    : `La clienta ${clienta.nombre} ya tiene las ${maximo} personas que incluye su plan.`;
}

async function mensajeDeLaDuena(clienta: Pick<Clienta, "nombre">): Promise<string> {
  return `La clienta ${clienta.nombre} no puede quedarse sin una persona con el perfil «${(await perfilDuena()).nombre}».`;
}

function campoDeUsuarios(nombre: string): RelationshipField {
  const campo = Usuarios.fields.find((candidato) => "name" in candidato && candidato.name === nombre);
  if (!campo || campo.type !== "relationship") throw new Error(`usuarios no tiene la relación ${nombre}`);
  return campo as RelationshipField;
}

/** Llama a `filterOptions` de un campo de `usuarios` como esa persona, con ese documento. */
async function opcionesDe(nombre: string, usuario: UsuarioDeTest, data: Record<string, unknown>) {
  const { filterOptions } = campoDeUsuarios(nombre);
  if (typeof filterOptions !== "function") throw new Error(`${nombre} no tiene filterOptions`);
  const req = { user: comoUsuario(usuario), payload } as unknown as PayloadRequest;
  return filterOptions({ data, req, relationTo: "clientas", siblingData: data, user: req.user, id: undefined, blockData: undefined } as unknown as FilterOptionsProps);
}

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

describe("regla 3: quién da y quita perfiles", () => {
  it("quien asigna perfiles da un perfil normal aunque no tenga sus permisos", async () => {
    const { gestor } = await crearGestorDePerfiles();
    const persona = await deLaClienta(await clientaConLugar());
    const editora = await perfilEditora();

    const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, {
      como: gestor,
      json: { perfiles: [editora.id] },
    });

    expect(respuesta.status).toBe(200);
    expect(accesoDe(await guardada(persona)).perfiles).toEqual([editora.id]);
  });

  it("solo un dueño da un perfil con un permiso reservado", async () => {
    const { gestor } = await crearGestorDePerfiles();
    const clienta = await clientaConLugar();
    const reservado = await perfilReservadoDeClienta();
    const sinPerfiles = await deLaClienta(clienta);
    const conElReservado = await deLaClienta(clienta, [reservado]);

    const dar = await pedir("PATCH", `/api/usuarios/${sinPerfiles.id}`, {
      como: gestor,
      json: { perfiles: [reservado.id] },
    });
    const quitar = await pedir("PATCH", `/api/usuarios/${conElReservado.id}`, {
      como: gestor,
      json: { perfiles: [] },
    });

    expect(dar.status).toBe(403);
    expect(await mensajesDe(dar)).toContain(mensajeDelReparto(reservado));
    expect(quitar.status).toBe(403);
    expect(await mensajesDe(quitar)).toContain(mensajeDelReparto(reservado));
    expect(accesoDe(await guardada(sinPerfiles)).perfiles).toEqual([]);
    expect(accesoDe(await guardada(conElReservado)).perfiles).toEqual([reservado.id]);
  });

  it("nadie se cambia sus propios perfiles", async () => {
    const { gestor, perfilReservado, perfilNormal } = await crearGestorDePerfiles();
    const otroNormal = await crearPerfil({ tipo: "axs", permisos: ["registro.ver"] });

    const respuesta = await pedir("PATCH", `/api/usuarios/${gestor.id}`, {
      como: gestor,
      json: { perfiles: [perfilReservado.id, perfilNormal.id, otroNormal.id] },
    });

    expect(respuesta.status).toBe(403);
    expect(accesoDe(await guardada(gestor)).perfiles.sort()).toEqual([perfilReservado.id, perfilNormal.id].sort());
  });

  it("una dueña da un perfil con personas.asignarPerfiles a una persona de su clienta", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const persona = await deLaClienta(clienta);
    const reservado = await perfilReservadoDeClienta();

    const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, {
      como: duena,
      json: { perfiles: [reservado.id] },
    });

    expect(respuesta.status).toBe(200);
    expect(accesoDe(await guardada(persona)).perfiles).toEqual([reservado.id]);
  });

  it("y no a una persona que tiene una clienta fuera de las suyas", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const deDos = await deLaClienta([clienta, await clientaConLugar()]);
    const reservado = await perfilReservadoDeClienta();

    const respuesta = await pedir("PATCH", `/api/usuarios/${deDos.id}`, {
      como: duena,
      json: { perfiles: [reservado.id] },
    });

    expect(respuesta.status).toBe(403);
    expect(accesoDe(await guardada(deDos)).perfiles).toEqual([]);
  });

  it("el dueño de Axs da el perfil dueña y el perfil dueño de Axs", async () => {
    const dueno = await crearAdministradorAxs();
    const deLaClientaSinPerfiles = await deLaClienta(await clientaConLugar());
    const deAxs = await crearPersona({ tipo: "axs", alcance: "todas" });
    const [duena, duenoDeAxs] = [await perfilDuena(), await perfilDuenoDeAxs()];

    const aLaClienta = await pedir("PATCH", `/api/usuarios/${deLaClientaSinPerfiles.id}`, {
      como: dueno,
      json: { perfiles: [duena.id] },
    });
    const aAxs = await pedir("PATCH", `/api/usuarios/${deAxs.id}`, { como: dueno, json: { perfiles: [duenoDeAxs.id] } });

    expect(aLaClienta.status).toBe(200);
    expect(aAxs.status).toBe(200);
    expect(accesoDe(await guardada(deLaClientaSinPerfiles)).perfiles).toEqual([duena.id]);
    expect(accesoDe(await guardada(deAxs)).perfiles).toEqual([duenoDeAxs.id]);
  });

  it("sin personas.asignarPerfiles no se cambian perfiles, ni con la API local sin reglas", async () => {
    const clienta = await clientaConLugar();
    const conEditar = await deLaClienta(clienta, [await crearPerfil({ tipo: "clienta", permisos: ["personas.editar"] })]);
    const companiera = await deLaClienta(clienta);

    // Por HTTP lo frena antes el acceso de campo; con la API local sin reglas, el hook.
    await debeRechazar(
      payload.update({
        collection: "usuarios",
        id: companiera.id,
        data: { perfiles: [(await perfilNormalDeClienta()).id] },
        ...sinReglas(conEditar),
      }),
      Forbidden,
      'Hace falta el permiso "personas.asignarPerfiles".',
    );
    expect(accesoDe(await guardada(companiera)).perfiles).toEqual([]);
  });

  it("con la API local sin reglas, el gestor no da un perfil con reservados", async () => {
    const { gestor } = await crearGestorDePerfiles();
    const persona = await deLaClienta(await clientaConLugar());
    const reservado = await perfilReservadoDeClienta();

    await debeRechazar(
      payload.update({ collection: "usuarios", id: persona.id, data: { perfiles: [reservado.id] }, ...sinReglas(gestor) }),
      Forbidden,
      mensajeDelReparto(reservado),
    );
    expect(accesoDe(await guardada(persona)).perfiles).toEqual([]);
  });

  it("con la API local sin reglas, quien asigna perfiles sin ser dueña no le da el perfil dueña ni alcance todas a otra persona", async () => {
    // Pasa las comprobaciones anteriores (puede editar personas y cubre a la compañera): la frena
    // solo la regla 3.
    const clienta = await clientaConLugar();
    const asignadora = await deLaClienta(clienta, [await perfilReservadoDeClienta()]);
    const companiera = await crearEditora(clienta);
    const antes = accesoDe(await guardada(companiera));
    const duena = await perfilDuena();

    await debeRechazar(
      payload.update({
        collection: "usuarios",
        id: companiera.id,
        data: { perfiles: [...antes.perfiles, duena.id] },
        ...sinReglas(asignadora),
      }),
      Forbidden,
      mensajeDelReparto(duena),
    );
    expect(accesoDe(await guardada(companiera))).toEqual(antes);
    await debeRechazar(
      payload.update({ collection: "usuarios", id: companiera.id, data: { alcance: "todas" }, ...sinReglas(asignadora) }),
      Forbidden,
      "Nadie da un alcance mayor que el suyo.",
    );
    expect(accesoDe(await guardada(companiera))).toEqual(antes);
  });
});

describe("regla 3: alcance y clientas", () => {
  it("nadie da un alcance mayor que el suyo", async () => {
    const clienta = await clientaConLugar();
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["personas.editar"] });
    const actor = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clienta], perfiles: [perfil] });
    const objetivo = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clienta] });

    const respuesta = await pedir("PATCH", `/api/usuarios/${objetivo.id}`, { como: actor, json: { alcance: "todas" } });

    expect(respuesta.status).toBe(403);
    expect(await mensajesDe(respuesta)).toContain("Nadie da un alcance mayor que el suyo.");
    expect((await guardada(objetivo)).alcance).toBe("asignadas");
  });

  it("nadie da una clienta que no tiene", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const editora = await crearEditora(clienta);
    const ajena = await clientaConLugar();

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: duena,
      json: { clientas: [clienta.id, ajena.id] },
    });

    expect(respuesta.status).toBe(403);
    expect(await mensajesDe(respuesta)).toContain("Nadie da una clienta que no tiene.");
    expect(accesoDe(await guardada(editora)).clientas).toEqual([clienta.id]);
  });

  /** Quien edita personas y tiene alcance todas, sin ser dueño: pasa cada comprobación salvo la regla 3. */
  async function editorDePersonasDeAxs(): Promise<UsuarioDeTest> {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["personas.editar"] });
    return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
  }

  it("quien no es dueño no le da alcance todas a quien tiene un perfil con reservados", async () => {
    const actor = await editorDePersonasDeAxs();
    // Con alcance asignadas, el permiso reservado de plataforma del perfil no vale; con todas, sí.
    const reservado = await crearPerfil({ tipo: "axs", permisos: ["perfiles.crear"] });
    const objetivo = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [await clientaConLugar()], perfiles: [reservado] });
    const antes = accesoDe(await guardada(objetivo));

    const respuesta = await pedir("PATCH", `/api/usuarios/${objetivo.id}`, { como: actor, json: { alcance: "todas" } });

    expect(respuesta.status).toBe(403);
    expect(await mensajesDe(respuesta)).toContain(mensajeDelReparto(reservado));
    expect(accesoDe(await guardada(objetivo))).toEqual(antes);
  });

  it("quien no es dueño no le suma una clienta a una Dueña", async () => {
    const actor = await editorDePersonasDeAxs();
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const otra = await clientaConLugar();
    const antes = accesoDe(await guardada(duena));

    const respuesta = await pedir("PATCH", `/api/usuarios/${duena.id}`, { como: actor, json: { clientas: [clienta.id, otra.id] } });

    expect(respuesta.status).toBe(403);
    expect(await mensajesDe(respuesta)).toContain(mensajeDelReparto(await perfilDuena()));
    expect(accesoDe(await guardada(duena))).toEqual(antes);
  });

  it("el Dueño de Axs sí le da alcance todas a quien tiene un perfil con reservados, y le suma una clienta a una Dueña", async () => {
    const dueno = await crearAdministradorAxs();
    const reservado = await crearPerfil({ tipo: "axs", permisos: ["perfiles.crear"] });
    const objetivo = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [await clientaConLugar()], perfiles: [reservado] });
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const otra = await clientaConLugar();

    const alcance = await pedir("PATCH", `/api/usuarios/${objetivo.id}`, { como: dueno, json: { alcance: "todas" } });
    const clientas = await pedir("PATCH", `/api/usuarios/${duena.id}`, { como: dueno, json: { clientas: [clienta.id, otra.id] } });

    expect(alcance.status).toBe(200);
    expect(clientas.status).toBe(200);
    expect((await guardada(objetivo)).alcance).toBe("todas");
    expect(accesoDe(await guardada(duena)).clientas.sort()).toEqual([clienta.id, otra.id].sort());
  });

  it("al quitarle un perfil con reservados, la dueña mira las clientas de antes y de después juntas: el hook solo, llamado directo", async () => {
    // Por la API lo frena antes `administrarSoloAQuienCabe` (la persona tiene una clienta ajena); la
    // regla 3 tiene su propia barrera, y esta prueba la mira sola.
    const [clienta, ajena] = [await clientaConLugar(), await clientaConLugar()];
    const duena = await crearDuena(clienta);
    const reservado = await perfilReservadoDeClienta();
    const req = await createLocalReq({ user: comoUsuario(duena) }, payload);
    const repartir = repartirSoloLoQueCabe as (args: Record<string, unknown>) => Promise<unknown>;
    const originalDoc = { id: 999_998, tipo: "clienta", alcance: "asignadas", clientas: [clienta.id, ajena.id], perfiles: [reservado.id] };

    await debeRechazar(
      repartir({ data: { perfiles: [], clientas: [clienta.id] }, operation: "update", originalDoc, req }),
      Forbidden,
      mensajeDelReparto(reservado),
    );
  });

  it("quitarle perfiles normales o clientas a quien se administra está permitido", async () => {
    const [una, otra] = [await clientaConLugar(), await clientaConLugar()];
    const duena = await crearPersona({ tipo: "clienta", clientas: [una, otra], perfiles: [await perfilDuena()] });
    const editora = await perfilEditora();
    const persona = await deLaClienta([una, otra], [editora, await perfilNormalDeClienta()]);

    const sinEditora = await pedir("PATCH", `/api/usuarios/${persona.id}`, {
      como: duena,
      json: { perfiles: accesoDe(await guardada(persona)).perfiles.filter((id) => id !== editora.id) },
    });
    const sinOtra = await pedir("PATCH", `/api/usuarios/${persona.id}`, { como: duena, json: { clientas: [una.id] } });

    expect(sinEditora.status).toBe(200);
    expect(sinOtra.status).toBe(200);
    const despues = accesoDe(await guardada(persona));
    expect(despues.perfiles).not.toContain(editora.id);
    expect(despues.perfiles).toHaveLength(1);
    expect(despues.clientas).toEqual([una.id]);
  });
});

describe("nadie con una lista de clientas deja a una persona sin ninguna", () => {
  it("una dueña no le quita a su editora la única clienta", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const editora = await crearEditora(clienta);
    const antes = accesoDe(await guardada(editora));

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, { como: duena, json: { clientas: [] } });

    expect(respuesta.status).toBe(400);
    expect(await erroresDeCampo(respuesta)).toEqual([
      expect.objectContaining({ path: "clientas", message: "Hay que asignarle al menos una clienta." }),
    ]);
    expect(accesoDe(await guardada(editora))).toEqual(antes);
  });

  it("el dueño de Axs sí puede dejar a una persona sin clientas", async () => {
    const clienta = await clientaConLugar();
    const editora = await crearEditora(clienta);
    const dueno = await crearAdministradorAxs();

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, { como: dueno, json: { clientas: [] } });

    expect(respuesta.status).toBe(200);
    expect(accesoDe(await guardada(editora)).clientas).toEqual([]);
  });

  it("crear, sacar y volver a crear no pasa el tope", async () => {
    const clienta = await crearClienta({ maximoDePersonas: 2 });
    const duena = await crearDuena(clienta);
    const alta = () => datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [clienta.id] });
    const primera = alta();
    const segunda = alta();

    expect((await pedir("POST", "/api/usuarios", { como: duena, json: primera })).status).toBe(201);
    const { docs } = await payload.find({ collection: "usuarios", where: { email: { equals: primera.email } }, depth: 0, overrideAccess: true });
    const creada = docs[0]!;
    const sacarla = await pedir("PATCH", `/api/usuarios/${creada.id}`, { como: duena, json: { clientas: [] } });
    const otra = await pedir("POST", "/api/usuarios", { como: duena, json: segunda });

    expect(sacarla.status).toBe(400);
    expect(accesoDe(await guardada(creada)).clientas).toEqual([clienta.id]);
    expect(otra.status).toBe(400);
    expect(await mensajesDe(otra)).toContain(mensajeDelTope(clienta, 2));
    expect(await personasConCorreo(segunda.email)).toBe(0);
  });
});

describe("un id que no existe", () => {
  const INEXISTENTE = 999_999;

  it("un perfil que no existe se rechaza en el campo, y no se guarda nada", async () => {
    const dueno = await crearAdministradorAxs();
    const persona = await deLaClienta(await clientaConLugar());
    const antes = accesoDe(await guardada(persona));

    const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, { como: dueno, json: { perfiles: [INEXISTENTE] } });

    expect(respuesta.status).toBe(400);
    expect((await erroresDeCampo(respuesta)).map((error) => error.path)).toEqual(["perfiles"]);
    expect(accesoDe(await guardada(persona))).toEqual(antes);
  });

  it("una clienta que no existe se rechaza en el campo, y no se guarda nada", async () => {
    const dueno = await crearAdministradorAxs();
    const persona = await deLaClienta(await clientaConLugar());
    const antes = accesoDe(await guardada(persona));

    const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, {
      como: dueno,
      json: { clientas: [...antes.clientas, INEXISTENTE] },
    });

    expect(respuesta.status).toBe(400);
    expect((await erroresDeCampo(respuesta)).map((error) => error.path)).toEqual(["clientas"]);
    expect(accesoDe(await guardada(persona))).toEqual(antes);
  });

  it("al crear, tampoco", async () => {
    const dueno = await crearAdministradorAxs();
    const datos = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [INEXISTENTE] });

    const respuesta = await pedir("POST", "/api/usuarios", { como: dueno, json: datos });

    expect(respuesta.status).toBe(400);
    expect((await erroresDeCampo(respuesta)).map((error) => error.path)).toEqual(["clientas"]);
    expect(await personasConCorreo(datos.email)).toBe(0);
  });

  it("a quien es de una clienta, un perfil de Axs le responde igual que uno que no existe", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const editora = await crearEditora(clienta);
    const deAxs = await crearPerfil({ tipo: "axs", permisos: ["fotos.ver"] });
    const antes = accesoDe(await guardada(editora));

    const conDeAxs = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: duena,
      json: { perfiles: [...antes.perfiles, deAxs.id] },
    });
    const conInexistente = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: duena,
      json: { perfiles: [...antes.perfiles, INEXISTENTE] },
    });

    expect(conDeAxs.status).toBe(403);
    expect({ estado: conInexistente.status, cuerpo: await conInexistente.json() }).toEqual({
      estado: conDeAxs.status,
      cuerpo: await conDeAxs.json(),
    });
    expect(accesoDe(await guardada(editora))).toEqual(antes);
  });

  it("a quien tiene una lista, una clienta ajena le responde igual exista o no: primero va la regla 3", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const editora = await crearEditora(clienta);
    const ajena = await clientaConLugar();
    const antes = accesoDe(await guardada(editora));

    const conAjena = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: duena,
      json: { clientas: [clienta.id, ajena.id] },
    });
    const conInexistente = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: duena,
      json: { clientas: [clienta.id, INEXISTENTE] },
    });

    expect(conAjena.status).toBe(403);
    expect({ estado: conInexistente.status, cuerpo: await conInexistente.json() }).toEqual({
      estado: conAjena.status,
      cuerpo: await conAjena.json(),
    });
    expect(accesoDe(await guardada(editora))).toEqual(antes);
  });
});

describe("la validación de un valor guardado no depende de quien opera", () => {
  it("una persona inactiva cambia su propio correo, aunque sus clientas no le den opciones", async () => {
    const inactiva = await deLaClienta(await clientaConLugar());
    const correo = correoNuevo();

    await payload.update({ collection: "usuarios", id: inactiva.id, data: { email: correo }, ...sinReglas(inactiva) });

    expect((await guardada(inactiva)).email).toBe(correo);
  });

  it("un perfil guardado de otro tipo no impide editar el correo: lo juzgan los hooks cuando cambia", async () => {
    const dueno = await crearAdministradorAxs();
    const persona = await deLaClienta(await clientaConLugar());
    // Una persona guardada antes de las combinaciones válidas, con un perfil de otro tipo.
    const deAxs = await crearPerfil({ tipo: "axs", permisos: ["fotos.ver"] });
    await payload.db.updateOne({ collection: "usuarios", id: persona.id, data: { perfiles: [deAxs.id] }, returning: false });
    const correo = correoNuevo();

    const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, { como: dueno, json: { email: correo } });

    expect(respuesta.status).toBe(200);
    expect((await guardada(persona)).email).toBe(correo);
  });

  it("editar a una persona con clientas fuera del alcance lo rechazan los hooks", async () => {
    const [propia, ajena] = [await clientaConLugar(), await clientaConLugar()];
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["personas.editar"] });
    const actor = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [propia], perfiles: [perfil] });
    const deOtra = await deLaClienta(ajena);

    await debeRechazar(
      payload.update({ collection: "usuarios", id: deOtra.id, data: { email: correoNuevo() }, ...sinReglas(actor) }),
      Forbidden,
      "No se puede modificar a una persona con más acceso.",
    );
    expect((await guardada(deOtra)).email).toBe(deOtra.email);
  });
});

describe("el tipo de una persona no cambia (DP7)", () => {
  it("ni con la API local sin reglas, ni el dueño de Axs", async () => {
    const dueno = await crearAdministradorAxs();
    const persona = await deLaClienta(await clientaConLugar());
    const antes = accesoDe(await guardada(persona));

    await debeRechazar(
      payload.update({ collection: "usuarios", id: persona.id, data: { tipo: "axs" }, ...sinReglas(dueno) }),
      Forbidden,
      "El tipo de una persona no cambia después del alta.",
    );
    expect(accesoDe(await guardada(persona))).toEqual(antes);
  });
});

describe("lo guardado con el cambio encima", () => {
  it("lo que el cambio trae como undefined no pisa lo guardado; un null, sí", () => {
    const guardado = { tipo: "clienta", alcance: "asignadas", perfiles: [1, 2], clientas: [3] };

    expect(conElCambio(guardado, { perfiles: undefined, clientas: null, email: "nuevo@prueba.test" })).toEqual({
      tipo: "clienta",
      alcance: "asignadas",
      perfiles: [1, 2],
      clientas: null,
      email: "nuevo@prueba.test",
    });
  });
});

describe("lo pendiente de cada operación", () => {
  it("una operación que cambia y no tiene lo suyo abierto se rechaza entera", async () => {
    const dueno = await crearAdministradorAxs();
    const req = await createLocalReq({ user: comoUsuario(dueno) }, payload);
    const alTerminar = comprobarAlTerminarLaOperacion as (args: Record<string, unknown>) => Promise<unknown>;

    await debeRechazar(alTerminar({ operation: "updateByID", req, result: {}, args: {} }), ReglaIncumplida);
    // Las que no cambian nada no lo necesitan.
    await expect(alTerminar({ operation: "find", req, result: { docs: [] }, args: {} })).resolves.toEqual({ docs: [] });
  });
});

describe("combinaciones válidas (sección 5)", () => {
  it("un perfil de tipo axs no se asigna a una persona de clienta", async () => {
    const dueno = await crearAdministradorAxs();
    const persona = await deLaClienta(await clientaConLugar());
    const deAxs = await crearPerfil({ tipo: "axs", permisos: ["fotos.ver"] });

    const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, { como: dueno, json: { perfiles: [deAxs.id] } });

    expect(respuesta.status).toBe(400);
    expect(await erroresDeCampo(respuesta)).toEqual([
      expect.objectContaining({
        path: "perfiles",
        message: `Una persona de tipo clienta solo puede tener perfiles de tipo clienta: «${deAxs.nombre}».`,
      }),
    ]);
    expect(accesoDe(await guardada(persona)).perfiles).toEqual([]);
  });

  it("una persona de clienta no puede tener alcance todas", async () => {
    const dueno = await crearAdministradorAxs();
    const persona = await deLaClienta(await clientaConLugar());

    const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, { como: dueno, json: { alcance: "todas" } });

    expect(respuesta.status).toBe(400);
    expect(await erroresDeCampo(respuesta)).toEqual([
      expect.objectContaining({ path: "alcance", message: "Una persona de una clienta no puede tener alcance todas." }),
    ]);
    expect((await guardada(persona)).alcance).toBe("asignadas");
  });

  it("el perfil protegido de Axs exige alcance todas", async () => {
    const dueno = await crearAdministradorAxs();
    const deAxs = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [await clientaConLugar()] });
    const perfil = await perfilDuenoDeAxs();

    const respuesta = await pedir("PATCH", `/api/usuarios/${deAxs.id}`, { como: dueno, json: { perfiles: [perfil.id] } });

    expect(respuesta.status).toBe(400);
    expect(await erroresDeCampo(respuesta)).toEqual([
      expect.objectContaining({
        path: "alcance",
        message: `Quien tiene el perfil «${perfil.nombre}» tiene que tener alcance todas.`,
      }),
    ]);
    expect(accesoDe(await guardada(deAxs)).perfiles).toEqual([]);
  });

  it("un perfil de tipo clienta con la clave del dueño de Axs no exige alcance todas: el hook solo", async () => {
    // La clave es única y la tiene el perfil dueño de Axs, así que la base no guarda un perfil así: la
    // consulta de perfiles devuelve uno armado a mano. Solo cuenta como dueño de Axs uno de tipo axs.
    const armado = { id: 999_997, nombre: "Con la clave ajena", tipo: "clienta", clave: CLAVE_DUENO_AXS, permisos: [] };
    const req = {
      payload: { find: async () => ({ docs: [armado] }) },
      user: ACTOR_DE_SISTEMA,
      t: (clave: string) => clave,
    } as unknown as PayloadRequest;
    const validar = validarCombinacion as (args: Record<string, unknown>) => Promise<unknown>;
    const data = { tipo: "clienta", alcance: "asignadas", perfiles: [armado.id], clientas: [1] };

    await expect(validar({ data, operation: "create", req })).resolves.toEqual(data);
  });

  it("las opciones de perfiles son las del tipo de la persona", async () => {
    const dueno = await crearAdministradorAxs();

    expect(await opcionesDe("perfiles", dueno, { tipo: "clienta" })).toEqual({ tipo: { equals: "clienta" } });
    expect(await opcionesDe("perfiles", dueno, { tipo: "axs" })).toEqual({ tipo: { equals: "axs" } });
    expect(await opcionesDe("perfiles", dueno, {})).toBe(false);
  });

  it("las opciones de clientas son las del alcance de quien edita", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();
    const sinPerfiles = await deLaClienta(clienta);

    expect((await opcionesDe("clientas", duena, {})) as Where).toEqual({ id: { in: [clienta.id] } });
    expect(await opcionesDe("clientas", dueno, {})).toBe(true);
    expect(await opcionesDe("clientas", sinPerfiles, {})).toBe(false);
  });

  it("las clientas se ven en el panel solo con alcance asignadas", () => {
    const condicion = campoDeUsuarios("clientas").admin?.condition;
    if (!condicion) throw new Error("clientas no tiene condition");
    const argumentos = { blockData: {}, operation: "update", path: [], user: null } as unknown as Parameters<typeof condicion>[2];
    expect(condicion({ alcance: "asignadas" }, {}, argumentos)).toBe(true);
    expect(condicion({ alcance: "todas" }, {}, argumentos)).toBe(false);
  });
});

describe("regla 10: el tope de personas de cada clienta", () => {
  it("con el tope en 1, la dueña no puede sumar a nadie a su clienta, ni sin clientas", async () => {
    const clienta = await crearClienta();
    const duena = await crearDuena(clienta);
    const enSuClienta = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [clienta.id] });
    const sinClientas = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [] });

    const conClienta = await pedir("POST", "/api/usuarios", { como: duena, json: enSuClienta });
    const sinNinguna = await pedir("POST", "/api/usuarios", { como: duena, json: sinClientas });

    expect(conClienta.status).toBe(400);
    expect(await erroresDeCampo(conClienta)).toEqual([
      expect.objectContaining({ path: "clientas", message: mensajeDelTope(clienta, 1) }),
    ]);
    expect(sinNinguna.status).toBe(400);
    expect(await erroresDeCampo(sinNinguna)).toEqual([
      expect.objectContaining({ path: "clientas", message: "Hay que asignarle al menos una clienta." }),
    ]);
    expect(await personasConCorreo(enSuClienta.email)).toBe(0);
    expect(await personasConCorreo(sinClientas.email)).toBe(0);
  });

  it("con el tope en 1, Axs tampoco suma una segunda persona", async () => {
    const clienta = await crearClienta();
    await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();
    const datos = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [clienta.id] });

    const respuesta = await pedir("POST", "/api/usuarios", { como: dueno, json: datos });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(mensajeDelTope(clienta, 1));
    expect(await personasConCorreo(datos.email)).toBe(0);
  });

  it("al subir el tope a 2, la dueña suma a una persona y no a una tercera", async () => {
    const clienta = await crearClienta();
    const duena = await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();
    const subir = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: dueno, json: { maximoDePersonas: 2 } });
    expect(subir.status).toBe(200);
    const segunda = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [clienta.id] });
    const tercera = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [clienta.id] });

    const conLugar = await pedir("POST", "/api/usuarios", { como: duena, json: segunda });
    const sinLugar = await pedir("POST", "/api/usuarios", { como: duena, json: tercera });

    expect(conLugar.status).toBe(201);
    expect(await personasConCorreo(segunda.email)).toBe(1);
    expect(sinLugar.status).toBe(400);
    expect(await mensajesDe(sinLugar)).toContain(mensajeDelTope(clienta, 2));
    expect(await personasConCorreo(tercera.email)).toBe(0);
  });

  it("la gente de Axs no cuenta para el tope", async () => {
    const clienta = await crearClienta();
    const dueno = await crearAdministradorAxs();
    await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clienta] });
    const deAxs = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [await clientaConLugar()] });
    const primera = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [clienta.id] });

    const alta = await pedir("POST", "/api/usuarios", { como: dueno, json: primera });
    const otraDeAxs = await pedir("PATCH", `/api/usuarios/${deAxs.id}`, {
      como: dueno,
      json: { clientas: [...accesoDe(await guardada(deAxs)).clientas, clienta.id] },
    });

    expect(alta.status).toBe(201);
    expect(await personasConCorreo(primera.email)).toBe(1);
    expect(otraDeAxs.status).toBe(200);
    expect(accesoDe(await guardada(deAxs)).clientas).toContain(clienta.id);
  });

  it("pasar a una persona a una clienta llena también se rechaza", async () => {
    const llena = await crearClienta();
    await crearDuena(llena);
    const dueno = await crearAdministradorAxs();
    const persona = await deLaClienta(await clientaConLugar(), [await perfilEditora()]);
    const antes = accesoDe(await guardada(persona));

    const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, {
      como: dueno,
      json: { clientas: [...antes.clientas, llena.id] },
    });

    expect(respuesta.status).toBe(400);
    expect(await erroresDeCampo(respuesta)).toEqual([
      expect.objectContaining({ path: "clientas", message: mensajeDelTope(llena, 1) }),
    ]);
    expect(accesoDe(await guardada(persona))).toEqual(antes);
  });

  // Por la API, la edición y el borrado en lote de personas responden 403 (D14 del panel por
  // espacios): los lotes de estos tests los hace el código del servidor, con `overrideAccess: true`
  // y la persona como `user`, que es como todavía se pueden hacer y donde corren los mismos hooks.
  it("una edición masiva no deja a una clienta por encima de su tope", async () => {
    const clienta = await crearClienta({ maximoDePersonas: 2 });
    await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();
    const origen = await clientaConLugar();
    const [una, otra] = [await deLaClienta(origen), await deLaClienta(origen)];

    await debeRechazar(
      payload.update({
        collection: "usuarios",
        where: { id: { in: [una.id, otra.id] } },
        data: { clientas: [clienta.id] },
        ...sinReglas(dueno),
      }),
      ValidationError,
      mensajeDelTope(clienta, 2),
    );

    expect(accesoDe(await guardada(una)).clientas).toEqual([origen.id]);
    expect(accesoDe(await guardada(otra)).clientas).toEqual([origen.id]);
  });
});

describe("regla 4: una clienta con dueña no se queda sin ninguna", () => {
  it("no se borra a la última", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();

    const respuesta = await pedir("DELETE", `/api/usuarios/${duena.id}`, { como: dueno });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(await mensajeDeLaDuena(clienta));
    expect(await existe(duena)).toBe(true);
  });

  it("ni se le quita el perfil", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();

    const respuesta = await pedir("PATCH", `/api/usuarios/${duena.id}`, { como: dueno, json: { perfiles: [] } });

    expect(respuesta.status).toBe(400);
    expect(await erroresDeCampo(respuesta)).toEqual([
      expect.objectContaining({ path: "perfiles", message: await mensajeDeLaDuena(clienta) }),
    ]);
    expect(accesoDe(await guardada(duena)).perfiles).toEqual([(await perfilDuena()).id]);
  });

  it("ni se le quita esa clienta", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();

    const respuesta = await pedir("PATCH", `/api/usuarios/${duena.id}`, { como: dueno, json: { clientas: [] } });

    expect(respuesta.status).toBe(400);
    expect(await erroresDeCampo(respuesta)).toEqual([
      expect.objectContaining({ path: "clientas", message: await mensajeDeLaDuena(clienta) }),
    ]);
    expect(accesoDe(await guardada(duena)).clientas).toEqual([clienta.id]);
  });

  it("tampoco con la API local sin reglas", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();
    const antes = accesoDe(await guardada(duena));
    const mensaje = await mensajeDeLaDuena(clienta);

    await debeRechazar(payload.delete({ collection: "usuarios", id: duena.id, ...sinReglas(dueno) }), ReglaIncumplida, mensaje);
    for (const data of [{ perfiles: [] }, { clientas: [] }]) {
      await debeRechazar(
        payload.update({ collection: "usuarios", id: duena.id, data, ...sinReglas(dueno) }),
        ValidationError,
        mensaje,
      );
    }
    expect(accesoDe(await guardada(duena))).toEqual(antes);
  });

  it("al borrar, la regla se mira antes del borrado: el hook solo, llamado directo", async () => {
    // Por la API, la cuenta del final de la operación da el mismo rechazo y lo taparía.
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();
    const req = await createLocalReq({ user: comoUsuario(dueno) }, payload);
    const borrado = noDejarSinDuenos.borrado as (args: { id: number; req: PayloadRequest }) => Promise<void>;

    // El mensaje se arma antes: si se esperara después de llamar al hook, su rechazo llegaría sin
    // nadie que lo atienda todavía (un rechazo sin atender para Vitest).
    const mensaje = await mensajeDeLaDuena(clienta);
    await debeRechazar(borrado({ id: duena.id, req }), ReglaIncumplida, mensaje);
    await crearDuena(clienta);
    await expect(borrado({ id: duena.id, req })).resolves.toBeUndefined();
  });

  it("con dos dueñas, se puede quitar a una", async () => {
    const clienta = await clientaConLugar();
    const [una, otra] = [await crearDuena(clienta), await crearDuena(clienta)];
    const dueno = await crearAdministradorAxs();

    const respuesta = await pedir("DELETE", `/api/usuarios/${una.id}`, { como: dueno });

    expect(respuesta.status).toBe(200);
    expect(await existe(una)).toBe(false);
    expect(await existe(otra)).toBe(true);
  });

  it("una clienta recién creada todavía no tiene dueña y recibe la primera", async () => {
    const clienta = await crearClienta();
    const dueno = await crearAdministradorAxs();
    const datos = datosDeAlta({
      tipo: "clienta",
      alcance: "asignadas",
      clientas: [clienta.id],
      perfiles: [(await perfilDuena()).id],
    });

    const respuesta = await pedir("POST", "/api/usuarios", { como: dueno, json: datos });

    expect(respuesta.status).toBe(201);
    const { docs } = await payload.find({
      collection: "usuarios",
      where: { email: { equals: datos.email } },
      depth: 0,
      overrideAccess: true,
    });
    expect(docs.map(accesoDe)).toEqual([
      { tipo: "clienta", alcance: "asignadas", perfiles: [(await perfilDuena()).id], clientas: [clienta.id] },
    ]);
  });

  it("borrar una clienta deja a sus personas sin clientas, como antes", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();

    const respuesta = await pedir("DELETE", `/api/clientas/${clienta.id}`, { como: dueno });

    expect(respuesta.status).toBe(200);
    expect(accesoDe(await guardada(duena)).clientas).toEqual([]);
  });

  it("un borrado masivo no se lleva a las dos últimas dueñas de una clienta", async () => {
    const clienta = await clientaConLugar();
    const [una, otra] = [await crearDuena(clienta), await crearDuena(clienta)];
    const dueno = await crearAdministradorAxs();
    const mensaje = await mensajeDeLaDuena(clienta);

    await debeRechazar(
      payload.delete({ collection: "usuarios", where: { id: { in: [una.id, otra.id] } }, ...sinReglas(dueno) }),
      ReglaIncumplida,
      mensaje,
    );

    expect(await existe(una)).toBe(true);
    expect(await existe(otra)).toBe(true);
  });

  it("un borrado masivo no se lleva a la última dueña aunque algo falle después de borrarla", async () => {
    const clienta = await clientaConLugar();
    const duena = await crearDuena(clienta);
    const dueno = await crearAdministradorAxs();
    // Un error entre el borrado de la fila y `afterDelete` (acá, en `afterRead`): en un lote, Payload
    // lo junta en `errors`, no corre los `afterDelete` de ese documento y confirma lo demás.
    const hooks = payload.collections.usuarios.config.hooks;
    const lecturasDeAntes = hooks.afterRead;
    const fallarTrasBorrarla: CollectionAfterReadHook = async ({ doc, req }) => {
      const sigue = await req.payload.db.findOne({ collection: "usuarios", where: { id: { equals: duena.id } }, req });
      if ((doc as { id?: unknown }).id === duena.id && !sigue) throw new Error("Falla después de borrarla.");
      return doc;
    };
    hooks.afterRead = [...lecturasDeAntes, fallarTrasBorrarla];
    const mensaje = await mensajeDeLaDuena(clienta);
    try {
      await debeRechazar(
        payload.delete({ collection: "usuarios", where: { id: { equals: duena.id } }, ...sinReglas(dueno) }),
        ReglaIncumplida,
        mensaje,
      );
    } finally {
      hooks.afterRead = lecturasDeAntes;
    }

    expect(await existe(duena)).toBe(true);
  });

  it("una edición masiva no les quita el perfil a las dos últimas dueñas", async () => {
    const clienta = await clientaConLugar();
    const [una, otra] = [await crearDuena(clienta), await crearDuena(clienta)];
    const dueno = await crearAdministradorAxs();
    const duena = await perfilDuena();
    const mensaje = await mensajeDeLaDuena(clienta);

    await debeRechazar(
      payload.update({ collection: "usuarios", where: { id: { in: [una.id, otra.id] } }, data: { perfiles: [] }, ...sinReglas(dueno) }),
      ReglaIncumplida,
      mensaje,
    );

    expect(accesoDe(await guardada(una)).perfiles).toEqual([duena.id]);
    expect(accesoDe(await guardada(otra)).perfiles).toEqual([duena.id]);
  });

  it("el actor de sistema no pasa por la regla 4 ni por el tope", async () => {
    const clienta = await crearClienta();
    const duena = await crearDuena(clienta);

    // Las fábricas crean como el actor de sistema: una segunda persona en una clienta con tope 1.
    const segunda = await crearEditora(clienta);
    await payload.delete({ collection: "usuarios", id: duena.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(await existe(segunda)).toBe(true);
    expect(await existe(duena)).toBe(false);
  });

  it("un borrado o una edición masiva sin transacción no se hace", async () => {
    const clienta = await clientaConLugar();
    const [una, otra] = [await crearDuena(clienta), await crearDuena(clienta)];
    const dueno = await crearAdministradorAxs();
    const where: Where = { id: { in: [una.id, otra.id] } };

    // Sin transacción no hay qué revertir: la comprobación del final no podría deshacer el lote.
    await debeRechazar(
      payload.delete({ collection: "usuarios", where, disableTransaction: true, ...sinReglas(dueno) }),
      Forbidden,
    );
    await debeRechazar(
      payload.update({ collection: "usuarios", where, data: { perfiles: [] }, disableTransaction: true, ...sinReglas(dueno) }),
      Forbidden,
    );
    expect(await existe(una)).toBe(true);
    expect(accesoDe(await guardada(otra)).perfiles).toEqual([(await perfilDuena()).id]);
  });

  it("el actor de sistema sí hace una edición de varias personas sin transacción", async () => {
    const persona = await deLaClienta(await clientaConLugar());
    const correo = correoNuevo();

    await payload.update({
      collection: "usuarios",
      where: { id: { in: [persona.id] } },
      data: { email: correo },
      disableTransaction: true,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    expect((await guardada(persona)).email).toBe(correo);
  });

  it("una clienta que ya no existe no frena el cambio de quien era su Dueña: el hook solo, llamado directo", async () => {
    // Las filas de una clienta borrada se van solas de `usuarios_rels`: lo guardado no la nombra. El
    // hook recibe acá un documento que todavía la nombra.
    const dueno = await crearAdministradorAxs();
    const req = await createLocalReq({ user: comoUsuario(dueno) }, payload);
    const cambio = noDejarSinDuenos.cambio as (args: Record<string, unknown>) => Promise<unknown>;
    const originalDoc = { id: 999_996, tipo: "clienta", alcance: "asignadas", perfiles: [(await perfilDuena()).id], clientas: [999_995] };
    const data = { clientas: [] };

    await expect(cambio({ data, operation: "update", originalDoc, req })).resolves.toEqual(data);
  });

  it("sin el perfil Dueña en la base (una de push sin adoptar), la regla no rechaza ni se rompe: el hook solo", async () => {
    // La base de los tests tiene el perfil: la consulta de perfiles no devuelve ninguno, y la de
    // clientas, la clienta. La persona trae su perfil poblado, como lo guardaría una base vieja.
    const clienta = await clientaConLugar();
    const req = {
      payload: {
        find: async ({ collection }: { collection: string }) => ({ docs: collection === "clientas" ? [clienta] : [] }),
        count: async () => ({ totalDocs: 0 }),
      },
      user: { id: 999_993, collection: "usuarios" },
    } as unknown as PayloadRequest;
    const cambio = noDejarSinDuenos.cambio as (args: Record<string, unknown>) => Promise<unknown>;
    const perfilDuenaArmado = { id: 999_992, tipo: "clienta", clave: CLAVE_DUENA_CLIENTA, permisos: [] };
    const originalDoc = { id: 999_991, tipo: "clienta", alcance: "asignadas", perfiles: [perfilDuenaArmado], clientas: [clienta.id] };
    const data = { clientas: [] };

    await expect(cambio({ data, operation: "update", originalDoc, req })).resolves.toEqual(data);
  });
});
