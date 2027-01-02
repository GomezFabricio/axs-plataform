import { Forbidden, NotFound, createLocalReq } from "payload";
import type {
  Access,
  CollectionBeforeChangeHook,
  CollectionBeforeOperationHook,
  Payload,
  PayloadRequest,
} from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { Usuarios } from "@/collections/Usuarios";
import { CATALOGO } from "@/permisos/catalogo";
import type { ClavePermiso } from "@/permisos/catalogo";
import { administrarSoloAQuienCabe, reconocerPedidoDeRecuperarLaClave } from "@/collections/reglasDePersonas";
import type { Clienta, Usuario } from "@/payload-types";
import {
  accesoDe,
  bloquearCuenta,
  clientasDe,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  estaBloqueada,
  obtenerPayloadDeTest,
  perfilDuenoDeAxs,
  perfilEditora,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Las personas por el motor (reglas 7, 8, 9, 11 y 13 del diseño): quién ve, crea, edita, borra y
 * desbloquea a quién, qué cambia cada una de su propia cuenta, y las llamadas internas que
 * saltean las reglas de acceso. Cada rechazo comprueba el efecto: el dato sigue igual y la clave
 * de antes sigue sirviendo. Cada test crea sus propias personas.
 */

const CLAVE_NUEVA = "clave-nueva-de-personas-2026";
const MENSAJE_SIN_CLIENTAS = "Hay que asignarle al menos una clienta.";

let payload: Payload;
let secuencia = 0;

function correoNuevo(): string {
  secuencia += 1;
  return `personas-${secuencia}@prueba.test`;
}

function comoUsuario(usuario: UsuarioDeTest) {
  return { ...usuario, collection: "usuarios" as const };
}

/** La API local sin reglas de acceso, con esa persona como `user` (o sin persona). */
function sinReglas(usuario?: UsuarioDeTest) {
  return { overrideAccess: true as const, ...(usuario ? { user: comoUsuario(usuario) } : {}) };
}

/** La API local con las reglas de acceso activas, como esa persona. */
function conReglas(usuario: UsuarioDeTest) {
  return { overrideAccess: false as const, user: comoUsuario(usuario) };
}

/** Lo que hay guardado de la persona, sin reglas de acceso. */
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

async function iniciaSesion(email: string, password: string): Promise<boolean> {
  const respuesta = await pedir("POST", "/api/usuarios/login", { json: { email, password } });
  return respuesta.status === 200;
}

/** La clave de siempre sigue sirviendo y la nueva no entra. */
async function conservaSuClave(usuario: UsuarioDeTest): Promise<void> {
  expect(await iniciaSesion(usuario.email, CLAVE_NUEVA)).toBe(false);
  expect(await iniciaSesion(usuario.email, usuario.clave)).toBe(true);
}

/** Datos de un alta tal como llegan por la API: correo, clave y lo que se pida. */
function datosDeAlta(extra: Record<string, unknown> = {}) {
  return { email: correoNuevo(), password: CLAVE_NUEVA, ...extra } as unknown as Omit<
    Usuario,
    "id" | "createdAt" | "updatedAt"
  >;
}

/** Los errores de campo de una respuesta de error de Payload. */
async function erroresDeCampo(respuesta: Response): Promise<Array<{ path?: string; message?: string }>> {
  const cuerpo = (await respuesta.json()) as {
    errors?: Array<{ data?: { errors?: Array<{ path?: string; message?: string }> } }>;
  };
  return (cuerpo.errors ?? []).flatMap((error) => error.data?.errors ?? []);
}

/** Los mensajes de una respuesta de error de Payload. */
async function mensajesDe(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ message?: string }> };
  return (cuerpo.errors ?? []).map((error) => error.message ?? "");
}

/** Una clienta con lugar para varias personas, su dueña y una editora. */
async function clientaConDuenaYEditora(): Promise<{ clienta: Clienta; duena: UsuarioDeTest; editora: UsuarioDeTest }> {
  const clienta = await crearClienta({ maximoDePersonas: 5 });
  return { clienta, duena: await crearDuena(clienta), editora: await crearEditora(clienta) };
}

/** Alguien de Axs que trabaja solo para esa clienta. */
async function deAxsAsignadoA(clienta: Clienta): Promise<UsuarioDeTest> {
  const perfil = await crearPerfil({ tipo: "axs", permisos: ["fotos.ver"] });
  return crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clienta], perfiles: [perfil] });
}

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

describe("la propia cuenta", () => {
  it("una editora cambia su propio correo y su clave", async () => {
    const { editora } = await clientaConDuenaYEditora();
    const correo = correoNuevo();

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: editora,
      json: { email: correo, password: CLAVE_NUEVA },
    });

    expect(respuesta.status).toBe(200);
    expect((await guardada(editora)).email).toBe(correo);
    expect(await iniciaSesion(correo, CLAVE_NUEVA)).toBe(true);
    expect(await iniciaSesion(correo, editora.clave)).toBe(false);
  });

  it("una editora no ve a otra persona de su misma clienta", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);

    const respuesta = await pedir("GET", "/api/usuarios", { como: editora });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Usuario[] };
    expect(docs.map((doc) => doc.id)).toEqual([editora.id]);
    await expect(
      payload.findByID({ collection: "usuarios", id: companiera.id, ...conReglas(editora) }),
    ).rejects.toBeInstanceOf(NotFound);
  });

  it("una editora no puede cambiarle la clave a otra persona de su misma clienta", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);

    const respuesta = await pedir("PATCH", `/api/usuarios/${companiera.id}`, {
      como: editora,
      json: { password: CLAVE_NUEVA },
    });

    expect(respuesta.status).toBe(403);
    await conservaSuClave(companiera);
  });

  it("una persona sin perfiles inicia sesión pero no puede leerse ni editarse", async () => {
    const clienta = await crearClienta();
    const sinPerfiles = await crearPersona({ tipo: "clienta", clientas: [clienta] });

    expect(await iniciaSesion(sinPerfiles.email, sinPerfiles.clave)).toBe(true);

    // Payload 3.93.0 lee `me` con las reglas de acceso activas (auth/operations/me.js:15-26): la
    // regla de leer le niega todo y la lectura por id responde 403, sin sus datos.
    const yo = await pedir("GET", "/api/usuarios/me", { como: sinPerfiles });
    expect(yo.status).toBe(403);
    const cuerpo = JSON.stringify(await yo.json());
    expect(cuerpo).not.toContain(sinPerfiles.email);
    expect(cuerpo).not.toContain(`"id":${sinPerfiles.id}`);

    expect((await pedir("GET", "/api/usuarios", { como: sinPerfiles })).status).toBe(403);
    const correo = correoNuevo();
    const edicion = await pedir("PATCH", `/api/usuarios/${sinPerfiles.id}`, {
      como: sinPerfiles,
      json: { email: correo },
    });
    expect(edicion.status).toBe(403);
    expect((await guardada(sinPerfiles)).email).toBe(sinPerfiles.email);
  });
});

describe("nadie se cambia su propio acceso (DP17)", () => {
  it("mandar sus mismos perfiles en otro orden no es cambiarlos: cambia su correo igual", async () => {
    const clienta = await crearClienta();
    const [una, otra] = [await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] }), await crearPerfil({ tipo: "clienta", permisos: ["videos.ver"] })];
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [una, otra] });
    const correo = correoNuevo();

    await payload.update({
      collection: "usuarios",
      id: persona.id,
      data: { email: correo, perfiles: [otra.id, una.id] },
      ...sinReglas(persona),
    });

    const despues = await guardada(persona);
    expect(despues.email).toBe(correo);
    expect(accesoDe(despues).perfiles.sort((a, b) => a - b)).toEqual([una.id, otra.id].sort((a, b) => a - b));
  });

  it("con la API local sin reglas, nadie cambia sus propios perfiles, alcance, clientas ni tipo", async () => {
    const { clienta, duena } = await clientaConDuenaYEditora();
    const otra = await crearClienta();
    const antes = accesoDe(await guardada(duena));
    const cambios: Record<string, Partial<Usuario>> = {
      perfiles: { perfiles: [(await perfilEditora()).id] },
      alcance: { alcance: "todas" },
      clientas: { clientas: [clienta.id, otra.id] },
      tipo: { tipo: "axs" },
    };

    for (const [campo, data] of Object.entries(cambios)) {
      await expect(
        payload.update({ collection: "usuarios", id: duena.id, data, ...sinReglas(duena) }),
        campo,
      ).rejects.toBeInstanceOf(Forbidden);
      expect(accesoDe(await guardada(duena)), campo).toEqual(antes);
    }
  });

  it("con la API local sin reglas, el dueño de Axs tampoco se cambia sus perfiles", async () => {
    const dueno = await crearAdministradorAxs();
    const otroPerfil = await crearPerfil({ tipo: "axs", permisos: ["registro.ver"] });
    const antes = accesoDe(await guardada(dueno));

    await expect(
      payload.update({
        collection: "usuarios",
        id: dueno.id,
        data: { perfiles: [(await perfilDuenoDeAxs()).id, otroPerfil.id] },
        ...sinReglas(dueno),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(accesoDe(await guardada(dueno))).toEqual(antes);
  });

  it("cambiar el propio correo con la API local sí se puede", async () => {
    const { duena } = await clientaConDuenaYEditora();
    const correo = correoNuevo();

    await payload.update({
      collection: "usuarios",
      id: duena.id,
      data: { email: correo, password: CLAVE_NUEVA },
      ...sinReglas(duena),
    });

    expect((await guardada(duena)).email).toBe(correo);
    expect(await iniciaSesion(correo, CLAVE_NUEVA)).toBe(true);
  });
});

describe("nadie administra a quien puede más que él (regla 7)", () => {
  it("una dueña cambia la clave de una editora de su clienta", async () => {
    const { duena, editora } = await clientaConDuenaYEditora();

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: duena,
      json: { password: CLAVE_NUEVA },
    });

    expect(respuesta.status).toBe(200);
    expect(await iniciaSesion(editora.email, CLAVE_NUEVA)).toBe(true);
  });

  it("alguien con todas las claves de su tipo no le cambia la contraseña a un dueño", async () => {
    // Sin ser dueño: un perfil sin proteger con todas las claves. Tiene lo mismo que el dueño de su
    // nivel salvo ser dueño, que cuenta como poder más.
    const { clienta, duena } = await clientaConDuenaYEditora();
    const deLaClienta = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: CATALOGO.delNivel("clienta") as ClavePermiso[] })],
    });
    const dueno = await crearAdministradorAxs();
    const deAxs = await crearPersona({
      tipo: "axs",
      alcance: "todas",
      perfiles: [await crearPerfil({ tipo: "axs", permisos: CATALOGO.claves() as ClavePermiso[] })],
    });

    const aLaDuena = await pedir("PATCH", `/api/usuarios/${duena.id}`, { como: deLaClienta, json: { password: CLAVE_NUEVA } });
    const alDueno = await pedir("PATCH", `/api/usuarios/${dueno.id}`, { como: deAxs, json: { password: CLAVE_NUEVA } });

    expect(aLaDuena.status).toBe(403);
    expect(alDueno.status).toBe(403);
    await conservaSuClave(duena);
    await conservaSuClave(dueno);
  });

  it("una dueña no puede tocar a alguien de Axs asignado a su clienta", async () => {
    const { clienta, duena } = await clientaConDuenaYEditora();
    const deAxs = await deAxsAsignadoA(clienta);

    const edicion = await pedir("PATCH", `/api/usuarios/${deAxs.id}`, { como: duena, json: { password: CLAVE_NUEVA } });
    const borrado = await pedir("DELETE", `/api/usuarios/${deAxs.id}`, { como: duena });

    expect(edicion.status).toBe(403);
    expect(borrado.status).toBe(403);
    expect(await existe(deAxs)).toBe(true);
    await conservaSuClave(deAxs);
  });

  it("con la API local sin reglas, una dueña no puede tocar a alguien de Axs asignado a su clienta", async () => {
    const { clienta, duena } = await clientaConDuenaYEditora();
    const deAxs = await deAxsAsignadoA(clienta);

    await expect(
      payload.update({ collection: "usuarios", id: deAxs.id, data: { password: CLAVE_NUEVA }, ...sinReglas(duena) }),
    ).rejects.toBeInstanceOf(Forbidden);
    await expect(
      payload.delete({ collection: "usuarios", id: deAxs.id, ...sinReglas(duena) }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await existe(deAxs)).toBe(true);
    await conservaSuClave(deAxs);
  });

  it("una dueña no puede tocar a quien también trabaja para otra clienta", async () => {
    const { clienta, duena } = await clientaConDuenaYEditora();
    const deDos = await crearPersona({
      tipo: "clienta",
      clientas: [clienta, await crearClienta()],
      perfiles: [await perfilEditora()],
    });

    const edicion = await pedir("PATCH", `/api/usuarios/${deDos.id}`, { como: duena, json: { password: CLAVE_NUEVA } });
    const borrado = await pedir("DELETE", `/api/usuarios/${deDos.id}`, { como: duena });

    expect(edicion.status).toBe(403);
    expect(borrado.status).toBe(403);
    expect(await existe(deDos)).toBe(true);
    await conservaSuClave(deDos);
  });

  it("quien puede editar personas no puede modificar a quien tiene permisos que ella no tiene", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const perfil = await crearPerfil({ tipo: "clienta", permisos: ["personas.editar"] });
    const actora = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: actora,
      json: { password: CLAVE_NUEVA },
    });

    expect(respuesta.status).toBe(403);
    await conservaSuClave(editora);
  });

  it("con la API local sin reglas, una dueña no puede sacar de otra clienta a quien también trabaja para ella", async () => {
    const { clienta, duena } = await clientaConDuenaYEditora();
    const deDos = await crearPersona({
      tipo: "clienta",
      clientas: [clienta, await crearClienta()],
      perfiles: [await perfilEditora()],
    });
    const antes = accesoDe(await guardada(deDos));

    // Después del cambio sería de su clienta y nada más: lo que se mira es a quién tocaba antes.
    await expect(
      payload.update({ collection: "usuarios", id: deDos.id, data: { clientas: [clienta.id] }, ...sinReglas(duena) }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(accesoDe(await guardada(deDos))).toEqual(antes);
  });

  it("con la API local sin reglas, nadie le da a otra persona un alcance, clientas o un tipo fuera de los suyos", async () => {
    const { clienta, duena, editora } = await clientaConDuenaYEditora();
    const antes = accesoDe(await guardada(editora));
    const cambios: Record<string, Partial<Usuario>> = {
      alcance: { alcance: "todas" },
      clientas: { clientas: [clienta.id, (await crearClienta()).id] },
      tipo: { tipo: "axs" },
    };

    for (const [campo, data] of Object.entries(cambios)) {
      await expect(
        payload.update({ collection: "usuarios", id: editora.id, data, ...sinReglas(duena) }),
        campo,
      ).rejects.toBeInstanceOf(Forbidden);
      expect(accesoDe(await guardada(editora)), campo).toEqual(antes);
    }
  });
});

/**
 * Un cambio mixto toca a la vez lo que se reparte (perfiles, alcance, clientas) y otra cosa (el
 * correo, la clave): no alcanza con cubrir a la persona, hay que poder administrarla antes y después
 * del cambio (regla 7, DP17). Quien opera es de Axs con una clienta, y puede editar personas y
 * asignar perfiles; no tiene `fotos.ver`.
 */
describe("un cambio mixto se juzga como cualquier cambio que no es solo de asignación", () => {
  const MENSAJE = "No se puede modificar a una persona con más acceso.";

  async function escena(permisosDelObjetivo: ClavePermiso[]) {
    const clienta = await crearClienta({ maximoDePersonas: 5 });
    const actor = await crearPersona({
      tipo: "axs",
      alcance: "asignadas",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "axs", permisos: ["personas.editar", "personas.asignarPerfiles"] })],
    });
    const objetivo = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: permisosDelObjetivo.length > 0 ? [await crearPerfil({ tipo: "clienta", permisos: permisosDelObjetivo })] : [],
    });
    const conFotos = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const deVer = await crearPerfil({ tipo: "clienta", permisos: ["personas.ver"] });
    return { actor, objetivo, conFotos, deVer, antes: await guardada(objetivo) };
  }

  async function rechazadoSinCambios(respuesta: Response, objetivo: UsuarioDeTest, antes: Usuario): Promise<void> {
    expect(respuesta.status).toBe(403);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE);
    const despues = await guardada(objetivo);
    expect(despues.email).toBe(antes.email);
    expect(accesoDe(despues)).toEqual(accesoDe(antes));
  }

  it("cambiarle el correo y los perfiles a quien tiene más permisos da Forbidden y no cambia nada", async () => {
    const { actor, objetivo, deVer, antes } = await escena(["fotos.ver"]);

    const respuesta = await pedir("PATCH", `/api/usuarios/${objetivo.id}`, {
      como: actor,
      json: { email: correoNuevo(), perfiles: [...accesoDe(antes).perfiles, deVer.id] },
    });

    await rechazadoSinCambios(respuesta, objetivo, antes);
  });

  it("tampoco si el cambio le quita lo que tiene de más: se mira también cómo estaba", async () => {
    const { actor, objetivo, antes } = await escena(["fotos.ver"]);

    const respuesta = await pedir("PATCH", `/api/usuarios/${objetivo.id}`, {
      como: actor,
      json: { email: correoNuevo(), perfiles: [] },
    });

    await rechazadoSinCambios(respuesta, objetivo, antes);
  });

  it("tampoco si el cambio le da más permisos de los propios: se mira también cómo queda", async () => {
    const { actor, objetivo, conFotos, antes } = await escena(["personas.ver"]);

    const respuesta = await pedir("PATCH", `/api/usuarios/${objetivo.id}`, {
      como: actor,
      json: { email: correoNuevo(), perfiles: [conFotos.id] },
    });

    await rechazadoSinCambios(respuesta, objetivo, antes);
  });

  it("sobre quien administra antes y después, el cambio mixto se hace", async () => {
    const { actor, objetivo, deVer } = await escena([]);
    const correo = correoNuevo();

    const respuesta = await pedir("PATCH", `/api/usuarios/${objetivo.id}`, {
      como: actor,
      json: { email: correo, perfiles: [deVer.id] },
    });

    expect(respuesta.status).toBe(200);
    const despues = await guardada(objetivo);
    expect(despues.email).toBe(correo);
    expect(accesoDe(despues).perfiles).toEqual([deVer.id]);
  });

  it("lo que Payload pone solo (createdAt, updatedAt) no vuelve mixto un cambio de perfiles", async () => {
    // Cubre a la persona pero no la administra (tiene fotos.ver): un cambio solo de perfiles pasa.
    const { actor, objetivo, deVer, antes } = await escena(["fotos.ver"]);
    const perfiles = [...accesoDe(antes).perfiles, deVer.id].sort((a, b) => a - b);

    const respuesta = await pedir("PATCH", `/api/usuarios/${objetivo.id}`, {
      como: actor,
      json: { perfiles, createdAt: "2020-01-01T00:00:00.000Z", updatedAt: "2020-01-01T00:00:00.000Z" },
    });

    expect(respuesta.status).toBe(200);
    expect(accesoDe(await guardada(objetivo)).perfiles.sort((a, b) => a - b)).toEqual(perfiles);
  });
});

describe("las llamadas internas que saltean las reglas (foco 1)", () => {
  it("con la API local sin reglas, una editora no puede cambiarle la clave a otra persona", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);

    await expect(
      payload.update({
        collection: "usuarios",
        id: companiera.id,
        data: { password: CLAVE_NUEVA },
        ...sinReglas(editora),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
    await conservaSuClave(companiera);
  });

  it("sin persona y sin reglas no se cambia el correo de nadie", async () => {
    const { editora } = await clientaConDuenaYEditora();

    await expect(
      payload.update({ collection: "usuarios", id: editora.id, data: { email: correoNuevo() }, ...sinReglas() }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect((await guardada(editora)).email).toBe(editora.email);
  });

  it("sin persona y sin reglas no se cambia la clave, el tipo, los perfiles, el alcance ni las clientas de nadie", async () => {
    const { editora } = await clientaConDuenaYEditora();
    const antes = accesoDe(await guardada(editora));
    const cambios: Record<string, Partial<Usuario>> = {
      password: { password: CLAVE_NUEVA },
      tipo: { tipo: "axs" },
      perfiles: { perfiles: [(await perfilDuenoDeAxs()).id] },
      alcance: { alcance: "todas" },
      clientas: { clientas: [(await crearClienta()).id] },
    };

    for (const [campo, data] of Object.entries(cambios)) {
      await expect(
        payload.update({ collection: "usuarios", id: editora.id, data, ...sinReglas() }),
        campo,
      ).rejects.toBeInstanceOf(Forbidden);
      expect(accesoDe(await guardada(editora)), campo).toEqual(antes);
    }
    await conservaSuClave(editora);
  });

  it("pedir recuperar la clave sigue funcionando sin sesión", async () => {
    const { editora } = await clientaConDuenaYEditora();

    const respuesta = await pedir("POST", "/api/usuarios/forgot-password", { json: { email: editora.email } });

    expect(respuesta.status).toBe(200);
    const enLaBase = await payload.db.findOne<Usuario>({
      collection: "usuarios",
      where: { id: { equals: editora.id } },
    });
    expect(enLaBase?.resetPasswordToken).toBeTruthy();
  });
});

describe("pedir recuperar la clave, con sesión y sin ella", () => {
  const CAMPOS_DEL_TOKEN = () => ({
    resetPasswordToken: `token-a-mano-${Math.random()}`,
    resetPasswordExpiration: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });

  async function pedirRecuperar(email: string, como?: UsuarioDeTest): Promise<{ estado: number; cuerpo: unknown }> {
    const respuesta = await pedir("POST", "/api/usuarios/forgot-password", { ...(como ? { como } : {}), json: { email } });
    return { estado: respuesta.status, cuerpo: await respuesta.json() };
  }

  async function tokenDe(usuario: Pick<Usuario, "id">): Promise<string | null | undefined> {
    const enLaBase = await payload.db.findOne<Usuario>({ collection: "usuarios", where: { id: { equals: usuario.id } } });
    return enLaBase?.resetPasswordToken;
  }

  /**
   * Tres cuentas de la clienta: una que nunca inició sesión, una bloqueada y una con una sesión
   * abierta. `lockUntil` y `sessions` son los campos guardados que más cambian de forma entre lo que
   * se lee y lo que se escribe.
   */
  async function cuentasDe(clienta: Clienta): Promise<Record<string, UsuarioDeTest>> {
    const bloqueada = await crearEditora(clienta);
    await bloquearCuenta(bloqueada);
    const conSesion = await crearEditora(clienta);
    expect(await iniciaSesion(conSesion.email, conSesion.clave)).toBe(true);
    return { nueva: await crearEditora(clienta), bloqueada, conSesion };
  }

  it("con sesión, pedirlo para alguien a quien no se administra responde igual que para un correo que no existe", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const inexistente = await pedirRecuperar(correoNuevo(), editora);
    expect(inexistente.estado).toBe(200);
    // También para alguien de otra clienta: lo guardado de esa persona no se valida contra el alcance
    // de quien tiene la sesión.
    const cuentas = { ...(await cuentasDe(clienta)), deOtraClienta: await crearEditora(await crearClienta()) };

    for (const [cuenta, objetivo] of Object.entries(cuentas)) {
      expect(await pedirRecuperar(objetivo.email, editora), cuenta).toEqual(inexistente);
      expect(await tokenDe(objetivo), cuenta).toBeTruthy();
    }
  });

  it("con sesión, una persona inactiva que pide recuperar su propia clave recibe lo mismo que para un correo que no existe", async () => {
    const inactiva = await crearPersona({ tipo: "clienta", clientas: [await crearClienta()] });
    const inexistente = await pedirRecuperar(correoNuevo(), inactiva);
    expect(inexistente.estado).toBe(200);

    expect(await pedirRecuperar(inactiva.email, inactiva)).toEqual(inexistente);
    expect(await tokenDe(inactiva)).toBeTruthy();
  });

  it("sin sesión, pedirlo para una cuenta que existe responde igual que para un correo que no existe", async () => {
    const { clienta } = await clientaConDuenaYEditora();
    const inexistente = await pedirRecuperar(correoNuevo());
    expect(inexistente.estado).toBe(200);

    for (const [cuenta, objetivo] of Object.entries(await cuentasDe(clienta))) {
      expect(await pedirRecuperar(objetivo.email), cuenta).toEqual(inexistente);
      expect(await tokenDe(objetivo), cuenta).toBeTruthy();
    }
  });

  it("con sesión, una edición común que le pone el token a otra persona se rechaza", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);

    const respuesta = await pedir("PATCH", `/api/usuarios/${companiera.id}`, { como: editora, json: CAMPOS_DEL_TOKEN() });
    expect(respuesta.status).toBe(403);
    await expect(
      payload.update({ collection: "usuarios", id: companiera.id, data: CAMPOS_DEL_TOKEN(), ...sinReglas(editora) }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await tokenDe(companiera)).toBeFalsy();
  });

  it("terminado el pedido de recuperar la clave, la misma petición ya no le pone el token a nadie", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);
    const otra = await crearEditora(clienta);
    const req = await createLocalReq({ user: comoUsuario(editora) }, payload);

    await payload.forgotPassword({ collection: "usuarios", data: { email: companiera.email }, disableEmail: true, req });
    await expect(
      payload.update({ collection: "usuarios", id: otra.id, data: CAMPOS_DEL_TOKEN(), overrideAccess: true, req }),
    ).rejects.toBeInstanceOf(Forbidden);

    expect(await tokenDe(companiera)).toBeTruthy();
    expect(await tokenDe(otra)).toBeFalsy();
  });

  it.each([
    ["con el envío del correo", false],
    ["sin el envío del correo", true],
  ] as const)(
    "%s, después del pedido la petición de quien llamó no le pone otro token a esa cuenta",
    async (_caso, disableEmail) => {
      const { clienta, editora } = await clientaConDuenaYEditora();
      const victima = await crearEditora(clienta);
      const req = await createLocalReq({ user: comoUsuario(editora) }, payload);

      await payload.forgotPassword({ collection: "usuarios", data: { email: victima.email }, disableEmail, req });
      const tokenDelPedido = await tokenDe(victima);
      await expect(
        payload.update({ collection: "usuarios", id: victima.id, data: CAMPOS_DEL_TOKEN(), overrideAccess: true, req }),
      ).rejects.toBeInstanceOf(Forbidden);

      expect(tokenDelPedido).toBeTruthy();
      expect(await tokenDe(victima)).toBe(tokenDelPedido);
    },
  );

  it("un pedido para un correo que no existe no le deja a la misma petición ponerle el token a nadie", async () => {
    // Payload sale antes de su `afterOperation` cuando no encuentra a nadie (forgotPassword.js:150-155).
    const { clienta, editora } = await clientaConDuenaYEditora();
    const otra = await crearEditora(clienta);
    const req = await createLocalReq({ user: comoUsuario(editora) }, payload);

    expect(
      await payload.forgotPassword({ collection: "usuarios", data: { email: correoNuevo() }, disableEmail: true, req }),
    ).toBeNull();
    await expect(
      payload.update({ collection: "usuarios", id: otra.id, data: CAMPOS_DEL_TOKEN(), overrideAccess: true, req }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await tokenDe(otra)).toBeFalsy();
  });

  it("un segundo pedido dentro del intervalo no le deja a la misma petición ponerle un token elegido a esa cuenta", async () => {
    // El segundo pedido no reserva el envío (forgotPassword.js:73-110) y sale antes de su
    // `afterOperation` (:150-155): la marca queda atada a esa misma cuenta.
    const { clienta, editora } = await clientaConDuenaYEditora();
    const victima = await crearEditora(clienta);
    const req = await createLocalReq({ user: comoUsuario(editora) }, payload);
    await payload.forgotPassword({ collection: "usuarios", data: { email: victima.email }, req });
    const tokenDelPrimero = await tokenDe(victima);
    expect(tokenDelPrimero).toBeTruthy();

    expect(await payload.forgotPassword({ collection: "usuarios", data: { email: victima.email }, req })).toBeNull();
    await expect(
      payload.update({ collection: "usuarios", id: victima.id, data: CAMPOS_DEL_TOKEN(), overrideAccess: true, req }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await tokenDe(victima)).toBe(tokenDelPrimero);
  });

  /**
   * Corre los `beforeOperation` de la colección como lo hace Payload al empezar a recuperar la clave
   * (collections/operations/utilities/buildBeforeOperation.js:10-21) y devuelve la petición con la
   * que la operación sigue: la de los argumentos que devuelven los hooks.
   */
  async function empezarPedido(req: PayloadRequest, email: string): Promise<PayloadRequest> {
    let args = { collection: payload.collections.usuarios, data: { email }, disableEmail: true, req };
    for (const hook of Usuarios.hooks?.beforeOperation ?? []) {
      const devuelto = await hook({
        args,
        collection: payload.collections.usuarios.config,
        context: args.req.context,
        operation: "forgotPassword",
        overrideAccess: undefined,
        req: args.req,
      } as unknown as Parameters<CollectionBeforeOperationHook>[0]);
      if (devuelto !== undefined) args = devuelto as typeof args;
    }
    return args.req;
  }

  /** La regla de editar, llamada directo con esa petición, sobre el documento guardado. */
  function editarConLaRegla(req: PayloadRequest, originalDoc: Usuario, data: Record<string, unknown>) {
    return administrarSoloAQuienCabe({
      collection: payload.collections.usuarios.config,
      context: req.context,
      data: { ...originalDoc, ...data },
      operation: "update",
      originalDoc,
      req,
    } as Parameters<CollectionBeforeChangeHook>[0]);
  }

  async function guardadaConTodo(usuario: Pick<Usuario, "id">): Promise<Usuario> {
    return payload.findByID({ collection: "usuarios", id: usuario.id, depth: 0, overrideAccess: true, showHiddenFields: true });
  }

  it("dentro de un pedido de recuperar la clave, solo pasa el token: cualquier otro campo se rechaza", async () => {
    // Ningún pedido real llega a esto: la operación de Payload escribe solo el token y su
    // vencimiento (auth/operations/forgotPassword.js:156-164). Se empieza el pedido con los hooks
    // `beforeOperation` de la colección, como hace Payload, y se llama directo a la regla de editar
    // con la petición que devuelven. La marca sirve una sola vez: se empieza otro pedido antes de
    // cada intento.
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);
    const req = await createLocalReq({ user: comoUsuario(editora) }, payload);
    const originalDoc = await guardadaConTodo(companiera);
    const editar = async (data: Record<string, unknown>) =>
      editarConLaRegla(await empezarPedido(req, companiera.email), originalDoc, data);

    await expect(editar(CAMPOS_DEL_TOKEN())).resolves.toBeDefined();
    const ademas: Record<string, Record<string, unknown>> = {
      email: { email: correoNuevo() },
      password: { password: CLAVE_NUEVA },
      tipo: { tipo: "axs" },
      perfiles: { perfiles: [(await perfilDuenoDeAxs()).id] },
      alcance: { alcance: "todas" },
      clientas: { clientas: [(await crearClienta()).id] },
      salt: { salt: "otra-sal" },
      lockUntil: { lockUntil: new Date(Date.now() + 60_000).toISOString() },
    };
    for (const [campo, data] of Object.entries(ademas)) {
      await expect(editar({ ...CAMPOS_DEL_TOKEN(), ...data }), campo).rejects.toBeInstanceOf(Forbidden);
    }
  });

  it("el reconocimiento del pedido es el último hook beforeOperation de la colección", () => {
    // Payload le pasa a cada hook `req` de los argumentos originales (buildBeforeOperation.js:11-18):
    // uno puesto después vería la petición de quien llamó y no la derivada que lleva la marca.
    expect(Usuarios.hooks?.beforeOperation?.at(-1)).toBe(reconocerPedidoDeRecuperarLaClave);
  });

  it("la petición de quien pide recuperar la clave nunca queda marcada: la marca está en la que sigue Payload", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const victima = await crearEditora(clienta);
    const req = await createLocalReq({ user: comoUsuario(editora) }, payload);
    const originalDoc = await guardadaConTodo(victima);

    const deLaOperacion = await empezarPedido(req, victima.email);

    expect(deLaOperacion).not.toBe(req);
    await expect(editarConLaRegla(req, originalDoc, CAMPOS_DEL_TOKEN())).rejects.toBeInstanceOf(Forbidden);
    await expect(editarConLaRegla(deLaOperacion, originalDoc, CAMPOS_DEL_TOKEN())).resolves.toBeDefined();
  });

  it("la marca de la petición de la operación sirve para una sola escritura", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const victima = await crearEditora(clienta);
    const req = await createLocalReq({ user: comoUsuario(editora) }, payload);
    const originalDoc = await guardadaConTodo(victima);
    const deLaOperacion = await empezarPedido(req, victima.email);

    await expect(editarConLaRegla(deLaOperacion, originalDoc, CAMPOS_DEL_TOKEN())).resolves.toBeDefined();
    await expect(editarConLaRegla(deLaOperacion, originalDoc, CAMPOS_DEL_TOKEN())).rejects.toBeInstanceOf(Forbidden);
  });

  it("la marca compara el correo guardado tal cual: una cuenta guardada con otras mayúsculas no es la del pedido", async () => {
    // Payload busca la cuenta con `equals` sobre el correo limpio (forgotPassword.js:51-55), sin
    // mayúsculas ni minúsculas: una fila escrita fuera de Payload con otras mayúsculas no la encuentra.
    const { clienta, editora } = await clientaConDuenaYEditora();
    const victima = await crearEditora(clienta);
    const req = await createLocalReq({ user: comoUsuario(editora) }, payload);
    const conOtrasMayusculas = { ...(await guardadaConTodo(victima)), email: victima.email.toUpperCase() };

    const deLaOperacion = await empezarPedido(req, victima.email);

    await expect(editarConLaRegla(deLaOperacion, conOtrasMayusculas, CAMPOS_DEL_TOKEN())).rejects.toBeInstanceOf(
      Forbidden,
    );
  });

  it("un pedido que otro termina después no le deja a la petición que quedó a medias ponerle un token elegido a esa cuenta", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const victima = await crearEditora(clienta);
    const req = await createLocalReq({ user: comoUsuario(editora) }, payload);
    const elegido = CAMPOS_DEL_TOKEN();

    // 1. Sin sesión, alguien pide recuperar la clave de la víctima: reserva el envío.
    expect((await pedirRecuperar(victima.email)).estado).toBe(200);
    // 2. Dentro del intervalo, una llamada interna lo pide con su petición: no reserva y sale antes.
    expect(await payload.forgotPassword({ collection: "usuarios", data: { email: victima.email }, req })).toBeNull();
    // 3. Pasado el intervalo, otro pedido reserva y escribe su propio token. El paso del tiempo se
    //    simula llevando la reserva guardada 20 segundos atrás (el intervalo es de 15).
    await payload.db.updateOne({
      collection: "usuarios",
      id: victima.id,
      data: { resetPasswordRequestedAt: new Date(Date.now() - 20_000).toISOString() },
      returning: false,
    });
    expect((await pedirRecuperar(victima.email)).estado).toBe(200);
    const tokenDelTercero = await tokenDe(victima);
    // 4. Con la petición del paso 2, le pone un token elegido.
    await expect(
      payload.update({ collection: "usuarios", id: victima.id, data: elegido, overrideAccess: true, req }),
    ).rejects.toBeInstanceOf(Forbidden);

    expect(await tokenDe(victima)).toBe(tokenDelTercero);
    expect(tokenDelTercero).not.toBe(elegido.resetPasswordToken);
  });

  it("con sesión, pedirlo con el correo en mayúsculas y entre espacios también le deja su token a esa cuenta", async () => {
    // Payload busca la cuenta con el correo en minúsculas y sin espacios (forgotPassword.js:19).
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);

    const respuesta = await pedirRecuperar(`  ${companiera.email.toUpperCase()} `, editora);

    expect(respuesta.estado).toBe(200);
    expect(await tokenDe(companiera)).toBeTruthy();
  });

  it("la marca de un pedido no sirve para otra cuenta que la que nombró", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);
    const otra = await crearEditora(clienta);
    const req = await createLocalReq({ user: comoUsuario(editora) }, payload);
    const deLaOperacion = await empezarPedido(req, ` ${companiera.email.toUpperCase()} `);

    await expect(
      payload.update({ collection: "usuarios", id: otra.id, data: CAMPOS_DEL_TOKEN(), overrideAccess: true, req: deLaOperacion }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await tokenDe(otra)).toBeFalsy();
  });
});

describe("sin una persona que opere no se cambia a nadie (DP11, enmendada)", () => {
  it.each([
    ["hash", () => ({ hash: "hash-puesto-a-mano", salt: "sal-puesta-a-mano" })],
    ["lockUntil", () => ({ lockUntil: null, loginAttempts: 0 })],
    [
      "resetPasswordToken",
      () => ({
        resetPasswordToken: "token-puesto-a-mano",
        resetPasswordExpiration: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      }),
    ],
  ] as const)("con la API local sin reglas y sin persona no se escribe %s", async (_campo, datos) => {
    const { editora } = await clientaConDuenaYEditora();
    await bloquearCuenta(editora);
    const antes = await payload.db.findOne<Usuario>({ collection: "usuarios", where: { id: { equals: editora.id } } });

    await expect(
      payload.update({ collection: "usuarios", id: editora.id, data: datos() as Partial<Usuario>, ...sinReglas() }),
    ).rejects.toBeInstanceOf(Forbidden);

    const despues = await payload.db.findOne<Usuario>({ collection: "usuarios", where: { id: { equals: editora.id } } });
    expect(despues).toEqual(antes);
  });
});

describe("el alta", () => {
  it("el hook rechaza el alta de una editora aun sin reglas de acceso", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const datos = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [clienta.id] });

    await expect(
      payload.create({ collection: "usuarios", data: datos, ...sinReglas(editora) }),
    ).rejects.toMatchObject({ status: 403 });
    expect(await personasConCorreo(datos.email)).toBe(0);
  });

  it("una dueña no puede crear a alguien de Axs", async () => {
    const { clienta, duena } = await clientaConDuenaYEditora();
    const datos = datosDeAlta({ tipo: "axs", alcance: "asignadas", clientas: [clienta.id] });

    const respuesta = await pedir("POST", "/api/usuarios", { como: duena, json: datos });

    expect(respuesta.status).toBe(403);
    expect(await personasConCorreo(datos.email)).toBe(0);
  });

  it("una dueña no puede crear a una persona en otra clienta", async () => {
    const { duena } = await clientaConDuenaYEditora();
    const otra = await crearClienta({ maximoDePersonas: 5 });
    const datos = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [otra.id] });

    const respuesta = await pedir("POST", "/api/usuarios", { como: duena, json: datos });

    expect(respuesta.status).toBe(403);
    expect(await personasConCorreo(datos.email)).toBe(0);
  });

  it("nadie sin alcance todas crea a alguien con alcance todas", async () => {
    const clienta = await crearClienta({ maximoDePersonas: 5 });
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["personas.crear"] });
    const deAxs = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clienta], perfiles: [perfil] });
    // Con una clienta, para que el rechazo sea por el alcance y no por no darle ninguna.
    const datos = datosDeAlta({ tipo: "axs", alcance: "todas", clientas: [clienta.id] });

    const respuesta = await pedir("POST", "/api/usuarios", { como: deAxs, json: datos });

    expect(respuesta.status).toBe(403);
    expect(await personasConCorreo(datos.email)).toBe(0);
  });

  it("una dueña crea a una persona de su clienta", async () => {
    const { clienta, duena } = await clientaConDuenaYEditora();
    const datos = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [clienta.id] });

    const respuesta = await pedir("POST", "/api/usuarios", { como: duena, json: datos });

    expect(respuesta.status).toBe(201);
    const { docs } = await payload.find({
      collection: "usuarios",
      where: { email: { equals: datos.email } },
      depth: 0,
      overrideAccess: true,
    });
    expect(docs.map(accesoDe)).toEqual([{ tipo: "clienta", alcance: "asignadas", perfiles: [], clientas: [clienta.id] }]);
  });

  it("una dueña no puede crear a una persona sin clientas", async () => {
    const { duena } = await clientaConDuenaYEditora();
    const datos = datosDeAlta({ tipo: "clienta", alcance: "asignadas", clientas: [] });

    const respuesta = await pedir("POST", "/api/usuarios", { como: duena, json: datos });

    expect(respuesta.status).toBe(400);
    expect(await erroresDeCampo(respuesta)).toEqual([
      expect.objectContaining({ path: "clientas", message: MENSAJE_SIN_CLIENTAS }),
    ]);
    expect(await personasConCorreo(datos.email)).toBe(0);
  });

  it("pasar context no convierte un alta en el primer registro", async () => {
    await clientaConDuenaYEditora();
    const datos = datosDeAlta();

    await expect(
      payload.create({ collection: "usuarios", data: datos, context: { primerUsuario: true }, ...sinReglas() }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await personasConCorreo(datos.email)).toBe(0);
  });
});

describe("el borrado", () => {
  it("una dueña borra a una editora de su clienta", async () => {
    const { duena, editora } = await clientaConDuenaYEditora();

    const respuesta = await pedir("DELETE", `/api/usuarios/${editora.id}`, { como: duena });

    expect(respuesta.status).toBe(200);
    expect(await existe(editora)).toBe(false);
  });

  it("con la API local sin reglas, una editora no puede borrar a otra persona de su clienta", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);

    await expect(
      payload.delete({ collection: "usuarios", id: companiera.id, ...sinReglas(editora) }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await existe(companiera)).toBe(true);
  });

  it("sin persona no se borra a nadie, ni con la API local sin reglas", async () => {
    const { editora } = await clientaConDuenaYEditora();

    await expect(payload.delete({ collection: "usuarios", id: editora.id, ...sinReglas() })).rejects.toBeInstanceOf(
      Forbidden,
    );
    expect(await existe(editora)).toBe(true);
  });
});

describe("el desbloqueo (regla 9)", () => {
  async function desbloquear(email: string, como?: UsuarioDeTest): Promise<Response> {
    return pedir("POST", "/api/usuarios/unlock", { ...(como ? { como } : {}), json: { email } });
  }

  /** El desbloqueo por la API local sin reglas, como esa persona o sin persona. */
  async function desbloquearSinReglas(email: string, como?: UsuarioDeTest): Promise<boolean> {
    return payload.unlock({
      collection: "usuarios",
      // Los tipos de Payload piden también la clave; el desbloqueo solo lee el correo (unlock.js:17).
      data: { email } as { email: string; password: string },
      overrideAccess: true,
      req: (como ? { user: comoUsuario(como) } : {}) as Partial<PayloadRequest>,
    });
  }

  it("sin sesión no se desbloquea ninguna cuenta", async () => {
    const { editora } = await clientaConDuenaYEditora();
    await bloquearCuenta(editora);

    const respuesta = await desbloquear(editora.email);

    expect(respuesta.status).toBe(403);
    expect(await estaBloqueada(editora)).toBe(true);
  });

  it("una editora no puede desbloquear a otra persona de su clienta", async () => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);
    await bloquearCuenta(companiera);

    const respuesta = await desbloquear(companiera.email, editora);

    expect(respuesta.status).toBe(403);
    expect(await estaBloqueada(companiera)).toBe(true);
  });

  it("una dueña no puede desbloquear a alguien de Axs", async () => {
    const { clienta, duena } = await clientaConDuenaYEditora();
    const deAxs = await deAxsAsignadoA(clienta);
    await bloquearCuenta(deAxs);

    const respuesta = await desbloquear(deAxs.email, duena);

    expect(respuesta.status).toBe(403);
    expect(await estaBloqueada(deAxs)).toBe(true);
  });

  it("una dueña desbloquea a una persona de su clienta", async () => {
    const { duena, editora } = await clientaConDuenaYEditora();
    await bloquearCuenta(editora);

    const respuesta = await desbloquear(editora.email, duena);

    expect(respuesta.status).toBe(200);
    expect(await estaBloqueada(editora)).toBe(false);
  });

  it("con la API local sin reglas, nadie desbloquea sin el permiso sobre esa persona", async () => {
    const { clienta, duena, editora } = await clientaConDuenaYEditora();
    const deAxs = await deAxsAsignadoA(clienta);
    await bloquearCuenta(editora);
    await bloquearCuenta(deAxs);

    await expect(desbloquearSinReglas(editora.email)).rejects.toBeInstanceOf(Forbidden);
    await expect(desbloquearSinReglas(editora.email, editora)).rejects.toBeInstanceOf(Forbidden);
    await expect(desbloquearSinReglas(deAxs.email, duena)).rejects.toBeInstanceOf(Forbidden);
    expect(await estaBloqueada(editora)).toBe(true);
    expect(await estaBloqueada(deAxs)).toBe(true);
  });
});

describe("las reglas de acceso de la colección, llamadas directo", () => {
  type Accion = "read" | "update" | "delete" | "unlock";

  /** Si la regla de esa acción, evaluada como `actor`, alcanza el documento de `objetivo`. */
  async function alcanza(accion: Accion, actor: UsuarioDeTest, objetivo: Pick<Usuario, "id">): Promise<boolean> {
    const regla = Usuarios.access?.[accion] as Access;
    const req = { user: comoUsuario(actor), payload } as unknown as PayloadRequest;
    const resultado = await regla({ req } as Parameters<Access>[0]);
    if (typeof resultado === "boolean") return resultado;
    const { totalDocs } = await payload.count({
      collection: "usuarios",
      where: { and: [resultado, { id: { equals: objetivo.id } }] },
      overrideAccess: true,
    });
    return totalDocs === 1;
  }

  it.each(["read", "update", "delete", "unlock"] as const)(
    "%s: una dueña alcanza a las personas de su clienta, no a alguien de Axs asignado a ella ni a las de otra",
    async (accion) => {
      const { clienta, duena, editora } = await clientaConDuenaYEditora();
      const deAxs = await deAxsAsignadoA(clienta);
      const deOtra = await crearEditora(await crearClienta());

      expect(await alcanza(accion, duena, editora)).toBe(true);
      expect(await alcanza(accion, duena, deAxs)).toBe(false);
      expect(await alcanza(accion, duena, deOtra)).toBe(false);
    },
  );

  it.each(["read", "update"] as const)("%s: sin el permiso, una persona se alcanza solo a sí misma", async (accion) => {
    const { clienta, editora } = await clientaConDuenaYEditora();
    const companiera = await crearEditora(clienta);

    expect(await alcanza(accion, editora, editora)).toBe(true);
    expect(await alcanza(accion, editora, companiera)).toBe(false);
  });

  it.each(["delete", "unlock"] as const)("%s: sin el permiso, nadie se alcanza ni a sí mismo", async (accion) => {
    const { editora } = await clientaConDuenaYEditora();

    expect(await alcanza(accion, editora, editora)).toBe(false);
  });

  it("al listar, una dueña ve a las personas de su clienta y no a alguien de Axs asignado a ella", async () => {
    const { clienta, duena, editora } = await clientaConDuenaYEditora();
    const deAxs = await deAxsAsignadoA(clienta);

    const respuesta = await pedir("GET", "/api/usuarios?limit=100", { como: duena });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Usuario[] };
    const ids = docs.map((doc) => doc.id);
    expect(ids).toEqual(expect.arrayContaining([duena.id, editora.id]));
    expect(ids).not.toContain(deAxs.id);
    expect(docs.every((doc) => clientasDe(doc).includes(clienta.id))).toBe(true);
  });
});
