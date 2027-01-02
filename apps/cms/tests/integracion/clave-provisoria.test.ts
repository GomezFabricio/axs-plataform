import { sql } from "@payloadcms/db-postgres";
import { initTransaction, killTransaction } from "payload";
import type { Payload, Where } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { aplicarClaveProvisoria, huellaDeClave } from "@/claves/claveProvisoria";
import { HORAS_DE_CLAVE_PROVISORIA_INICIAL, MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA } from "@/globals/Parametros";
import type { CambiosDeAcceso as Entrada, Clienta, Usuario } from "@/payload-types";
import { esActorDeSistema } from "@/permisos/actorDeSistema";
import {
  bloquearCuenta,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  estaBloqueada,
  obtenerPayloadDeTest,
  peticionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { iniciarSesion, pedir } from "../soporte/http";

/**
 * Restablecer la contraseña desde el panel (diseño del panel por espacios, sección 6; DP5 a DP8 del
 * plan): `POST /api/usuarios/:id/clave-provisoria` genera una provisoria, la muestra una sola vez,
 * le pone la marca de elegir la nueva, cierra todas las sesiones de esa persona, la desbloquea y lo
 * anota en el registro sin la contraseña. Lo pide quien tiene `personas.editar` y puede administrar a
 * esa persona (regla 7). Cada test crea sus propios datos.
 */

const MENSAJE_NO_SE_PUEDE = "No se puede restablecer la contraseña de esa persona.";
const MENSAJE_SIN_PERMISO = 'Hace falta el permiso "personas.editar".';
const FORMA_DE_LA_CLAVE = /^[a-z]+-\d{4}-[a-z]+$/;
const UNA_HORA = 60 * 60 * 1000;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await cambiarHoras(HORAS_DE_CLAVE_PROVISORIA_INICIAL);
});

interface Respuesta {
  clave: string;
  vence: string;
  horas: number;
}

/** Una clienta con su Dueña y su Editora. */
async function clientaConEquipo(): Promise<{ clienta: Clienta; duena: UsuarioDeTest; editora: UsuarioDeTest }> {
  const clienta = await crearClienta();
  return { clienta, duena: await crearDuena(clienta), editora: await crearEditora(clienta) };
}

async function restablecer(id: number | string, como?: UsuarioDeTest): Promise<Response> {
  return pedir("POST", `/api/usuarios/${id}/clave-provisoria`, como ? { como } : undefined);
}

/** Restablece y devuelve la respuesta ya leída; falla si no respondió 200. */
async function restablecerBien(id: number, como: UsuarioDeTest): Promise<Respuesta> {
  const respuesta = await restablecer(id, como);
  expect(respuesta.status).toBe(200);
  return (await respuesta.json()) as Respuesta;
}

async function cambiarHoras(horas: number): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { horasDeClaveProvisoria: horas }, overrideAccess: true });
}

/** Las columnas de la provisoria, tal como quedaron en la fila de `usuarios`. */
async function camposDeLaProvisoria(id: number): Promise<{ marca: unknown; vence: unknown; huella: unknown }> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT debe_cambiar_clave, vencimiento_de_clave_provisoria, huella_de_clave_provisoria
    FROM usuarios WHERE id = ${id}`);
  const fila = rows[0];
  if (!fila) throw new Error(`No hay ninguna persona con el id ${id}`);
  return {
    marca: fila["debe_cambiar_clave"],
    vence: fila["vencimiento_de_clave_provisoria"],
    huella: fila["huella_de_clave_provisoria"],
  };
}

/** La fila entera de esa persona, como texto. */
async function filaComoTexto(id: number): Promise<string> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT row_to_json(u)::text AS fila FROM usuarios u WHERE id = ${id}`);
  return String(rows[0]?.["fila"]);
}

/** Todas las filas del registro, como texto. */
async function registroComoTexto(): Promise<string> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT row_to_json(c)::text AS fila FROM cambios_de_acceso c`);
  return rows.map((fila) => String(fila["fila"])).join("\n");
}

async function entradasDe(donde: Where): Promise<Entrada[]> {
  const { docs } = await payload.find({
    collection: "cambios-de-acceso",
    where: donde,
    sort: "id",
    depth: 0,
    pagination: false,
    overrideAccess: true,
  });
  return docs;
}

async function cuantasEntradas(): Promise<number> {
  return (await payload.count({ collection: "cambios-de-acceso", overrideAccess: true })).totalDocs;
}

/** El `user` de `GET /api/usuarios/me` con ese token: `null` si la sesión ya no sirve. */
async function quienEsConElToken(token: string): Promise<{ status: number; id: number | null }> {
  const respuesta = await pedir("GET", "/api/usuarios/me", { token });
  const cuerpo = (await respuesta.json()) as { user?: { id?: number } | null };
  return { status: respuesta.status, id: cuerpo.user?.id ?? null };
}

async function entraCon(usuario: UsuarioDeTest, clave: string): Promise<boolean> {
  return iniciarSesion(usuario, clave).then(
    () => true,
    () => false,
  );
}

function esperarVencimiento(vence: string, horas: number, antes: number, despues: number): void {
  const instante = new Date(vence).getTime();
  expect(instante).toBeGreaterThanOrEqual(antes + horas * UNA_HORA);
  expect(instante).toBeLessThanOrEqual(despues + horas * UNA_HORA);
}

describe("restablecer la contraseña con una provisoria", () => {
  it("una Dueña restablece a una Editora de su clienta", async () => {
    const { duena, editora } = await clientaConEquipo();
    const antes = Date.now();

    const respuesta = await restablecer(editora.id, duena);
    const despues = Date.now();

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("Cache-Control")).toBe("no-store");
    const cuerpo = (await respuesta.json()) as Respuesta;
    expect(Object.keys(cuerpo).sort()).toEqual(["clave", "horas", "vence"]);
    expect(cuerpo.clave).toMatch(FORMA_DE_LA_CLAVE);
    expect(cuerpo.horas).toBe(24);
    esperarVencimiento(cuerpo.vence, 24, antes, despues);
  });

  it("la Editora entra con la provisoria y no con la anterior", async () => {
    const { duena, editora } = await clientaConEquipo();

    const { clave } = await restablecerBien(editora.id, duena);

    expect(await entraCon(editora, clave)).toBe(true);
    expect(await entraCon(editora, editora.clave)).toBe(false);
  });

  it("queda la marca, el vencimiento y la huella de esa provisoria", async () => {
    const { duena, editora } = await clientaConEquipo();

    const { clave, vence } = await restablecerBien(editora.id, duena);

    const campos = await camposDeLaProvisoria(editora.id);
    expect(campos.marca).toBe(true);
    expect(new Date(String(campos.vence)).toISOString()).toBe(vence);
    expect(campos.huella).toBe(huellaDeClave(clave, payload.secret));
  });

  it("la provisoria no se guarda ni se vuelve a mostrar", async () => {
    const { duena, editora } = await clientaConEquipo();

    const { clave } = await restablecerBien(editora.id, duena);

    expect(await filaComoTexto(editora.id)).not.toContain(clave);
    expect(await registroComoTexto()).not.toContain(clave);
    const ficha = await pedir("GET", `/api/usuarios/${editora.id}`, { como: duena });
    expect(ficha.status).toBe(200);
    const texto = await ficha.text();
    expect(texto).not.toContain(clave);
    expect(texto).not.toContain(huellaDeClave(clave, payload.secret));
  });

  it("restablecer cierra todas las sesiones de la persona", async () => {
    const { duena, editora } = await clientaConEquipo();
    const enUnDispositivo = await iniciarSesion(editora);
    const enOtro = await iniciarSesion(editora);
    expect((await quienEsConElToken(enUnDispositivo)).id).toBe(editora.id);
    expect((await quienEsConElToken(enOtro)).id).toBe(editora.id);

    await restablecerBien(editora.id, duena);

    expect(await quienEsConElToken(enUnDispositivo)).toEqual({ status: 200, id: null });
    expect(await quienEsConElToken(enOtro)).toEqual({ status: 200, id: null });
  });

  it("restablecer no cierra la sesión de quien restablece", async () => {
    const { duena, editora } = await clientaConEquipo();
    const token = await iniciarSesion(duena);

    const respuesta = await pedir("POST", `/api/usuarios/${editora.id}/clave-provisoria`, { token });

    expect(respuesta.status).toBe(200);
    expect(await quienEsConElToken(token)).toEqual({ status: 200, id: duena.id });
  });

  it("un segundo restablecimiento deja sin efecto la primera provisoria", async () => {
    const { duena, editora } = await clientaConEquipo();
    const primera = await restablecerBien(editora.id, duena);
    const sesionConLaPrimera = await iniciarSesion(editora, primera.clave);

    const segunda = await restablecerBien(editora.id, duena);

    expect(segunda.clave).not.toBe(primera.clave);
    expect(await entraCon(editora, primera.clave)).toBe(false);
    expect(await entraCon(editora, segunda.clave)).toBe(true);
    expect((await quienEsConElToken(sesionConLaPrimera)).id).toBeNull();
    expect((await camposDeLaProvisoria(editora.id)).huella).toBe(huellaDeClave(segunda.clave, payload.secret));
  });

  it("las horas salen del parámetro", async () => {
    const { duena, editora } = await clientaConEquipo();
    await cambiarHoras(3);
    const antes = Date.now();

    const { horas, vence } = await restablecerBien(editora.id, duena);

    expect(horas).toBe(3);
    esperarVencimiento(vence, 3, antes, Date.now());
  });

  it("con horas absurdas en el parámetro, la provisoria vence en el máximo", async () => {
    const { duena, editora } = await clientaConEquipo();
    // El panel ya no acepta más de 168 (parametros.test.ts); un valor guardado antes de ese tope se
    // escribe directo en la base.
    await payload.db.updateGlobal({ slug: "parametros", data: { horasDeClaveProvisoria: 12_000_000 } });
    const antes = Date.now();

    const { horas, vence } = await restablecerBien(editora.id, duena);

    expect(horas).toBe(MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA);
    esperarVencimiento(vence, MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA, antes, Date.now());
    expect(new Date(String((await camposDeLaProvisoria(editora.id)).vence)).toISOString()).toBe(vence);
  });

  it("restablecer también desbloquea la cuenta", async () => {
    const { duena, editora } = await clientaConEquipo();
    await bloquearCuenta(editora);
    expect(await estaBloqueada(editora)).toBe(true);

    const { clave } = await restablecerBien(editora.id, duena);

    expect(await estaBloqueada(editora)).toBe(false);
    expect(await entraCon(editora, clave)).toBe(true);
  });

  it("restablecer anota claveProvisoria, con quien la restableció y a quién, sin la contraseña", async () => {
    const { duena, editora } = await clientaConEquipo();
    const previas = (await entradasDe({ persona: { equals: editora.id } })).map((entrada) => entrada.id);

    const { clave, vence } = await restablecerBien(editora.id, duena);

    const nuevas = (await entradasDe({ persona: { equals: editora.id } })).filter((entrada) => !previas.includes(entrada.id));
    expect(nuevas).toHaveLength(1);
    const [entrada] = nuevas;
    expect(entrada).toMatchObject({
      accion: "claveProvisoria",
      autor: duena.id,
      persona: editora.id,
      porSistema: false,
      antes: null,
      despues: { vence },
      correoDelAutor: duena.email,
      correoDeLaPersona: editora.email,
    });
    expect(JSON.stringify(entrada)).not.toContain(clave);
  });

  it("si la entrada no se puede escribir, la contraseña no cambia", async () => {
    const { duena, editora } = await clientaConEquipo();
    const sesion = await iniciarSesion(editora);
    const original = payload.db.create.bind(payload.db);
    let fallas = 0;
    vi.spyOn(payload.db, "create").mockImplementation(async (opciones) => {
      if (opciones.collection === "cambios-de-acceso" && fallas === 0) {
        fallas += 1;
        throw new Error("falla simulada");
      }
      return original(opciones);
    });
    const entradasAntes = await cuantasEntradas();

    const respuesta = await restablecer(editora.id, duena);
    vi.restoreAllMocks();

    expect(fallas).toBe(1);
    expect(respuesta.status).toBeGreaterThanOrEqual(400);
    expect(await entraCon(editora, editora.clave)).toBe(true);
    expect(await camposDeLaProvisoria(editora.id)).toEqual({ marca: false, vence: null, huella: null });
    expect((await quienEsConElToken(sesion)).id).toBe(editora.id);
    expect(await cuantasEntradas()).toBe(entradasAntes);
  });

  it("después de restablecer, req.user sigue siendo la persona que pidió", async () => {
    const { duena, editora } = await clientaConEquipo();
    const req = await peticionDe(duena);

    const { clave } = await aplicarClaveProvisoria(req, editora.id);

    expect(req.user?.id).toBe(duena.id);
    expect(esActorDeSistema(req.user)).toBe(false);
    expect(await entraCon(editora, clave)).toBe(true);
  });

  it("con una transacción ya abierta, la confirma quien la abrió", async () => {
    // Si `aplicarClaveProvisoria` confirmara una transacción que no abrió, deshacerla después no
    // serviría: la contraseña ya habría cambiado.
    const { duena, editora } = await clientaConEquipo();
    const req = await peticionDe(duena);
    expect(await initTransaction(req)).toBe(true);

    await aplicarClaveProvisoria(req, editora.id);
    await killTransaction(req);

    expect(await entraCon(editora, editora.clave)).toBe(true);
    expect(await camposDeLaProvisoria(editora.id)).toEqual({ marca: false, vence: null, huella: null });
  });

  it("aplicarClaveProvisoria sin opciones sigue usando horasDeClaveProvisoria (el panel no cambia)", async () => {
    const { duena, editora } = await clientaConEquipo();
    await cambiarHoras(5);
    const antes = Date.now();

    const { horas, vence } = await aplicarClaveProvisoria(await peticionDe(duena), editora.id);

    expect(horas).toBe(5);
    expect(vence.getTime()).toBeGreaterThanOrEqual(antes + 5 * UNA_HORA);
    expect(vence.getTime()).toBeLessThanOrEqual(Date.now() + 5 * UNA_HORA);
  });

  it("con opciones, usa las horas y la hora que se le pasan, acotadas como siempre", async () => {
    const { duena, editora } = await clientaConEquipo();
    await cambiarHoras(5);
    const ahora = new Date("2027-03-10T15:00:00Z");

    const conHoras = await aplicarClaveProvisoria(await peticionDe(duena), editora.id, { horas: 72, ahora });
    const sinTope = await aplicarClaveProvisoria(await peticionDe(duena), editora.id, { horas: 100_000, ahora });
    const conCero = await aplicarClaveProvisoria(await peticionDe(duena), editora.id, { horas: 0, ahora });
    const soloLaHora = await aplicarClaveProvisoria(await peticionDe(duena), editora.id, { ahora });

    expect(conHoras).toMatchObject({ horas: 72, vence: new Date(ahora.getTime() + 72 * UNA_HORA) });
    expect(sinTope).toMatchObject({ horas: MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA, vence: new Date(ahora.getTime() + MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA * UNA_HORA) });
    expect(conCero).toMatchObject({ horas: 1, vence: new Date(ahora.getTime() + UNA_HORA) });
    // Sin horas, las del parámetro; con la hora que se le pasó.
    expect(soloLaHora).toMatchObject({ horas: 5, vence: new Date(ahora.getTime() + 5 * UNA_HORA) });
  });

  it("editar el nombre de una persona restablecida conserva la marca, el vencimiento y la huella", async () => {
    const { duena, editora } = await clientaConEquipo();
    await restablecerBien(editora.id, duena);
    const antes = await camposDeLaProvisoria(editora.id);
    expect(antes.huella).toEqual(expect.any(String));

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, { como: duena, json: { nombre: "Rocío Benítez" } });

    expect(respuesta.status).toBe(200);
    const guardada = await payload.findByID({ collection: "usuarios", id: editora.id, depth: 0, overrideAccess: true });
    expect(guardada.nombre).toBe("Rocío Benítez");
    expect(await camposDeLaProvisoria(editora.id)).toEqual(antes);
  });
});

describe("quién no restablece", () => {
  /** Lo que cambiaría un restablecimiento: la marca, la clave de siempre y el registro. */
  async function estado(persona: UsuarioDeTest): Promise<{ marca: unknown; entra: boolean; entradas: number }> {
    return {
      marca: (await camposDeLaProvisoria(persona.id)).marca,
      entra: await entraCon(persona, persona.clave),
      entradas: await cuantasEntradas(),
    };
  }

  async function mensajeDe(respuesta: Response): Promise<unknown> {
    return respuesta.json();
  }

  it("sin personas.editar no se restablece", async () => {
    const clienta = await crearClienta();
    const [editora, otra] = [await crearEditora(clienta), await crearEditora(clienta)];
    const antes = await estado(otra);

    const respuesta = await restablecer(otra.id, editora);

    expect(respuesta.status).toBe(403);
    expect(await mensajeDe(respuesta)).toEqual({ errors: [{ message: MENSAJE_SIN_PERMISO }] });
    expect(await estado(otra)).toEqual(antes);
  });

  it("nadie restablece a quien puede más", async () => {
    const { clienta, duena } = await clientaConEquipo();
    const soloEditaPersonas = await crearPerfil({ tipo: "clienta", permisos: ["personas.ver", "personas.editar"] });
    const editora = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [soloEditaPersonas] });
    const antes = await estado(duena);

    const respuesta = await restablecer(duena.id, editora);

    expect(respuesta.status).toBe(403);
    expect(await mensajeDe(respuesta)).toEqual({ errors: [{ message: MENSAJE_NO_SE_PUEDE }] });
    expect(await estado(duena)).toEqual(antes);
  });

  /**
   * El mismo 403, con el mismo cuerpo, para quien no se puede restablecer y para un id que no existe:
   * la respuesta no dice si la persona existe (hazard «An error that names something...»).
   */
  async function esperarElMismoRechazo(id: number | string, duena: UsuarioDeTest, persona?: UsuarioDeTest): Promise<void> {
    const antes = persona ? await estado(persona) : await cuantasEntradas();

    const respuesta = await restablecer(id, duena);

    expect(respuesta.status).toBe(403);
    expect(await mensajeDe(respuesta)).toEqual({ errors: [{ message: MENSAJE_NO_SE_PUEDE }] });
    expect(persona ? await estado(persona) : await cuantasEntradas()).toEqual(antes);
  }

  it("una Dueña no restablece a la persona de otra clienta", async () => {
    const { duena } = await clientaConEquipo();
    const { editora: deOtraClienta } = await clientaConEquipo();

    await esperarElMismoRechazo(deOtraClienta.id, duena, deOtraClienta);
  });

  it("una Dueña no restablece al Dueño de Axs", async () => {
    const { duena } = await clientaConEquipo();
    const duenoDeAxs = await crearAdministradorAxs();

    await esperarElMismoRechazo(duenoDeAxs.id, duena, duenoDeAxs);
  });

  it("nadie restablece su propia contraseña por esta vía", async () => {
    const { duena } = await clientaConEquipo();
    const duenoDeAxs = await crearAdministradorAxs();

    await esperarElMismoRechazo(duena.id, duena, duena);
    await esperarElMismoRechazo(duenoDeAxs.id, duenoDeAxs, duenoDeAxs);
  });

  it("un id que no existe responde lo mismo", async () => {
    const { duena } = await clientaConEquipo();

    await esperarElMismoRechazo(99999, duena);
    await esperarElMismoRechazo("abc", duena);
  });

  it("un id que no se escribe como entero responde lo mismo, aunque su número sea el de una persona que se puede restablecer", async () => {
    const { duena, editora } = await clientaConEquipo();

    // `Number` leería "5.0" o "5e0" como 5: la ruta acepta solo dígitos.
    await esperarElMismoRechazo(`${editora.id}.0`, duena, editora);
    await esperarElMismoRechazo(`${editora.id}e0`, duena, editora);
  });

  it("un id más grande que el de cualquier persona responde lo mismo", async () => {
    const { duena } = await clientaConEquipo();

    // `usuarios.id` es un entero de Postgres: 2147483647 es el más grande que puede tener una persona.
    await esperarElMismoRechazo(2147483647, duena);
    await esperarElMismoRechazo(2147483648, duena);
  });

  it("sin sesión no se restablece", async () => {
    const { editora } = await clientaConEquipo();
    const antes = await estado(editora);

    const respuesta = await restablecer(editora.id);

    expect(respuesta.status).toBe(403);
    expect(await mensajeDe(respuesta)).toEqual({ errors: [{ message: MENSAJE_SIN_PERMISO }] });
    expect(await estado(editora)).toEqual(antes);
  });
});

/**
 * El cambio directo de la contraseña de otra persona ("Cambiar contraseña" de Payload en su ficha,
 * DP12) reemplaza la provisoria: en la misma operación se le sacan la marca, el vencimiento y la
 * huella. Si no, con la provisoria vencida la persona no entraría con ninguna contraseña hasta otro
 * restablecimiento. Quién puede cambiarla no cambia.
 */
describe("cambiar directamente la contraseña de una persona con provisoria", () => {
  const CLAVE_DE_QUIEN_ADMINISTRA = "ceibo-del-estero-2026";

  async function cambiarClave(persona: Pick<Usuario, "id">, como: UsuarioDeTest): Promise<Response> {
    return pedir("PATCH", `/api/usuarios/${persona.id}`, { como, json: { password: CLAVE_DE_QUIEN_ADMINISTRA } });
  }

  it("quien puede administrarla le cambia la contraseña, ella entra con esa y ya no tiene la marca", async () => {
    const { duena, editora } = await clientaConEquipo();
    const { clave: provisoria } = await restablecerBien(editora.id, duena);

    const respuesta = await cambiarClave(editora, duena);

    expect(respuesta.status).toBe(200);
    expect(await camposDeLaProvisoria(editora.id)).toEqual({ marca: false, vence: null, huella: null });
    const token = await iniciarSesion(editora, CLAVE_DE_QUIEN_ADMINISTRA);
    // Sin la marca, `me` responde sus datos (con la marca respondería 403).
    expect(await quienEsConElToken(token)).toEqual({ status: 200, id: editora.id });
    expect(await entraCon(editora, provisoria)).toBe(false);
  });

  it("con la provisoria vencida, el cambio de quien la administra la deja entrar", async () => {
    const { duena, editora } = await clientaConEquipo();
    await restablecerBien(editora.id, duena);
    await payload.db.updateOne({
      collection: "usuarios",
      id: editora.id,
      data: { vencimientoDeClaveProvisoria: new Date(Date.now() - UNA_HORA).toISOString() },
      returning: false,
    });

    const respuesta = await cambiarClave(editora, duena);

    expect(respuesta.status).toBe(200);
    expect(await entraCon(editora, CLAVE_DE_QUIEN_ADMINISTRA)).toBe(true);
  });

  it("quien no puede administrarla sigue sin poder cambiarle la contraseña, y la marca queda", async () => {
    const { clienta, duena, editora } = await clientaConEquipo();
    const { clave: provisoria } = await restablecerBien(editora.id, duena);
    const duenaDeOtra = await crearDuena(await crearClienta());
    const soloEditaPersonas = await crearPerfil({ tipo: "clienta", permisos: ["personas.ver", "personas.editar"] });
    const conMenos = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [soloEditaPersonas] });
    // La Dueña también, marcada: quien tiene menos acceso no la administra (regla 7).
    const { clave: provisoriaDeLaDuena } = await restablecerBien(duena.id, await crearAdministradorAxs());
    const antes = { editora: await camposDeLaProvisoria(editora.id), duena: await camposDeLaProvisoria(duena.id) };

    const deOtraClienta = await cambiarClave(editora, duenaDeOtra);
    const conMenosAcceso = await cambiarClave(duena, conMenos);

    expect([deOtraClienta.status, conMenosAcceso.status]).toEqual([403, 403]);
    expect({ editora: await camposDeLaProvisoria(editora.id), duena: await camposDeLaProvisoria(duena.id) }).toEqual(antes);
    expect(antes.editora.marca).toBe(true);
    expect(antes.duena.marca).toBe(true);
    expect(await entraCon(editora, CLAVE_DE_QUIEN_ADMINISTRA)).toBe(false);
    expect(await entraCon(duena, CLAVE_DE_QUIEN_ADMINISTRA)).toBe(false);
    expect(await entraCon(editora, provisoria)).toBe(true);
    expect(await entraCon({ ...duena, clave: provisoriaDeLaDuena }, provisoriaDeLaDuena)).toBe(true);
  });
});
