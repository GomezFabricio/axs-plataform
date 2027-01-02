import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { crearClienta, crearDuena, crearEditora, marcarParaCambiarLaClave, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { iniciarSesion, pedir } from "../soporte/http";

/**
 * Elegir la contraseña nueva después de una provisoria, y la provisoria vencida (diseño del panel por
 * espacios, sección 6; DP10 y DP11 del plan). `POST /api/usuarios/clave-nueva` lo pide la persona con
 * la sesión que abrió con la provisoria: si la provisoria sigue vigente y la nueva tiene al menos 10
 * caracteres y es distinta, se guarda como sistema (eso cierra todas sus sesiones), se baja la marca
 * y se entra de nuevo, con la cookie en la respuesta. Vencida, la provisoria no sirve ni para entrar
 * ni para elegir la nueva. Cada test crea sus propios datos.
 */

const MENSAJE_SIN_SESION = "Hace falta iniciar sesión.";
const MENSAJE_SIN_MARCA = "No hay una contraseña provisoria que cambiar.";
const MENSAJE_VENCIDA = "La contraseña provisoria venció. Pedí que te la restablezcan de nuevo.";
const MENSAJE_FALTA = "Falta la contraseña nueva.";
const MENSAJE_CORTA = "La contraseña nueva tiene que tener al menos 10 caracteres.";
const MENSAJE_IGUAL = "La contraseña nueva tiene que ser distinta de la provisoria.";
const CLAVE_NUEVA = "lapacho-del-patio";
const UN_MINUTO = 60 * 1000;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

interface Restablecida {
  editora: UsuarioDeTest;
  provisoria: string;
  token: string;
}

/** Una Editora a la que su Dueña le restableció la contraseña, con la sesión que abrió con la provisoria. */
async function editoraRestablecida(): Promise<Restablecida> {
  const clienta = await crearClienta();
  const duena = await crearDuena(clienta);
  const editora = await crearEditora(clienta);
  const respuesta = await pedir("POST", `/api/usuarios/${editora.id}/clave-provisoria`, { como: duena });
  expect(respuesta.status).toBe(200);
  const { clave } = (await respuesta.json()) as { clave: string };
  return { editora, provisoria: clave, token: await iniciarSesion(editora, clave) };
}

async function elegir(token: string | undefined, json?: unknown): Promise<Response> {
  return pedir("POST", "/api/usuarios/clave-nueva", { ...(token === undefined ? {} : { token }), json });
}

async function esperarRechazo(respuesta: Response, status: number, mensaje: string): Promise<void> {
  expect(respuesta.status).toBe(status);
  expect(await respuesta.json()).toEqual({ errors: [{ message: mensaje }] });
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

/** Las sesiones guardadas de esa persona (filas de `usuarios_sessions`), en orden. */
async function sesionesDe(id: number): Promise<unknown[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT id, created_at, expires_at FROM usuarios_sessions WHERE _parent_id = ${id} ORDER BY id`);
  return rows;
}

async function cuantasEntradas(): Promise<number> {
  return (await payload.count({ collection: "cambios-de-acceso", overrideAccess: true })).totalDocs;
}

async function entraCon(usuario: UsuarioDeTest, clave: string): Promise<boolean> {
  return iniciarSesion(usuario, clave).then(
    () => true,
    () => false,
  );
}

/** El `user` de `GET /api/usuarios/me` con ese token: `null` si la sesión ya no sirve. */
async function quienEsConElToken(token: string): Promise<{ status: number; id: number | null }> {
  const respuesta = await pedir("GET", "/api/usuarios/me", { token });
  const cuerpo = (await respuesta.json()) as { user?: { id?: number } | null };
  return { status: respuesta.status, id: cuerpo.user?.id ?? null };
}

function ingresar(usuario: UsuarioDeTest, clave: string): Promise<Response> {
  return pedir("POST", "/api/usuarios/login", { json: { email: usuario.email, password: clave } });
}

function haceUnMinuto(): Date {
  return new Date(Date.now() - UN_MINUTO);
}

describe("elegir la contraseña nueva después de una provisoria", () => {
  it("elegir la nueva baja la marca, deja entrar con la nueva y no con la provisoria", async () => {
    const { editora, provisoria, token } = await editoraRestablecida();

    const respuesta = await elegir(token, { clave: CLAVE_NUEVA });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ ok: true });
    expect(await camposDeLaProvisoria(editora.id)).toEqual({ marca: false, vence: null, huella: null });
    expect(await entraCon(editora, CLAVE_NUEVA)).toBe(true);
    expect(await entraCon(editora, provisoria)).toBe(false);
  });

  it("con 10 caracteres justos se acepta", async () => {
    const { editora, token } = await editoraRestablecida();

    const respuesta = await elegir(token, { clave: "abcdefghij" });

    expect(respuesta.status).toBe(200);
    expect(await entraCon(editora, "abcdefghij")).toBe(true);
  });

  it("responde una sesión nueva en la cookie, que ya puede usar el panel", async () => {
    const { editora, token } = await editoraRestablecida();

    const respuesta = await elegir(token, { clave: CLAVE_NUEVA });

    expect(respuesta.status).toBe(200);
    const cookie = respuesta.headers.get("Set-Cookie") ?? "";
    expect(cookie).toContain("payload-token=");
    expect(cookie).toContain("HttpOnly");
    const nuevo = /payload-token=([^;]+)/.exec(cookie)?.[1];
    if (!nuevo) throw new Error("La respuesta no trae el token en la cookie");
    expect(nuevo).not.toBe(token);
    expect((await pedir("GET", "/api/medios", { token: nuevo })).status).toBe(200);
    expect(await quienEsConElToken(nuevo)).toEqual({ status: 200, id: editora.id });
  });

  it("elegir la nueva cierra todas las sesiones abiertas con la provisoria, no solo la que eligió", async () => {
    const { editora, provisoria, token } = await editoraRestablecida();
    // Otro dispositivo, con la misma provisoria.
    const otroToken = await iniciarSesion(editora, provisoria);
    expect(await sesionesDe(editora.id)).toHaveLength(2);

    const respuesta = await elegir(token, { clave: CLAVE_NUEVA });

    expect(respuesta.status).toBe(200);
    expect(await quienEsConElToken(token)).toEqual({ status: 200, id: null });
    expect(await quienEsConElToken(otroToken)).toEqual({ status: 200, id: null });
    // Queda solo la sesión nueva, la del ingreso con la nueva.
    expect(await sesionesDe(editora.id)).toHaveLength(1);
  });

  it("con menos de 10 caracteres se rechaza y no cambia nada", async () => {
    const { editora, provisoria, token } = await editoraRestablecida();
    const antes = await camposDeLaProvisoria(editora.id);

    await esperarRechazo(await elegir(token, { clave: "abcdefghi" }), 400, MENSAJE_CORTA);
    // Nueve caracteres, aunque el último ocupe dos unidades de texto.
    await esperarRechazo(await elegir(token, { clave: "abcdefgh🌿" }), 400, MENSAJE_CORTA);

    expect(await camposDeLaProvisoria(editora.id)).toEqual(antes);
    expect(await entraCon(editora, provisoria)).toBe(true);
  });

  it("igual a la provisoria se rechaza", async () => {
    const { editora, provisoria, token } = await editoraRestablecida();
    const antes = await camposDeLaProvisoria(editora.id);

    await esperarRechazo(await elegir(token, { clave: provisoria }), 400, MENSAJE_IGUAL);

    expect(await camposDeLaProvisoria(editora.id)).toEqual(antes);
  });

  it("sin cuerpo o con otra forma se rechaza", async () => {
    const { editora, token } = await editoraRestablecida();
    const antes = await camposDeLaProvisoria(editora.id);

    await esperarRechazo(await elegir(token, {}), 400, MENSAJE_FALTA);
    await esperarRechazo(await elegir(token, { clave: 123 }), 400, MENSAJE_FALTA);
    await esperarRechazo(await elegir(token), 400, MENSAJE_FALTA);

    expect(await camposDeLaProvisoria(editora.id)).toEqual(antes);
  });

  it("vencida se rechaza y la marca sigue", async () => {
    const { editora, token } = await editoraRestablecida();
    await marcarParaCambiarLaClave(editora, { vence: haceUnMinuto() });
    const antes = await camposDeLaProvisoria(editora.id);

    await esperarRechazo(await elegir(token, { clave: CLAVE_NUEVA }), 403, MENSAJE_VENCIDA);

    expect(await camposDeLaProvisoria(editora.id)).toEqual(antes);
    expect(antes.marca).toBe(true);
    expect(await entraCon(editora, CLAVE_NUEVA)).toBe(false);
  });

  it("sin la marca se rechaza", async () => {
    const editora = await crearEditora(await crearClienta());
    const token = await iniciarSesion(editora);

    await esperarRechazo(await elegir(token, { clave: CLAVE_NUEVA }), 403, MENSAJE_SIN_MARCA);

    expect(await entraCon(editora, editora.clave)).toBe(true);
    expect(await entraCon(editora, CLAVE_NUEVA)).toBe(false);
  });

  it("sin sesión se rechaza", async () => {
    await esperarRechazo(await elegir(undefined, { clave: CLAVE_NUEVA }), 403, MENSAJE_SIN_SESION);
  });

  it("los rechazos van en orden: sesión, marca, vencida, cuerpo, largo y provisoria", async () => {
    const sinMarca = await crearEditora(await crearClienta());
    const { editora, token } = await editoraRestablecida();

    await esperarRechazo(await elegir(undefined, {}), 403, MENSAJE_SIN_SESION);
    await esperarRechazo(await elegir(await iniciarSesion(sinMarca), {}), 403, MENSAJE_SIN_MARCA);
    await esperarRechazo(await elegir(token, { clave: "corta" }), 400, MENSAJE_CORTA);
    await marcarParaCambiarLaClave(editora, { vence: haceUnMinuto() });
    await esperarRechazo(await elegir(token, {}), 403, MENSAJE_VENCIDA);
  });

  it("elegir la nueva no escribe en el registro", async () => {
    const { token } = await editoraRestablecida();
    const antes = await cuantasEntradas();

    const respuesta = await elegir(token, { clave: CLAVE_NUEVA });

    expect(respuesta.status).toBe(200);
    expect(await cuantasEntradas()).toBe(antes);
  });
});

describe("ingresar con la provisoria", () => {
  it("con la provisoria vencida no se entra y no queda ninguna sesión", async () => {
    const { editora, provisoria } = await editoraRestablecida();
    await marcarParaCambiarLaClave(editora, { vence: haceUnMinuto() });
    const antes = await sesionesDe(editora.id);
    expect(antes).toHaveLength(1);

    await esperarRechazo(await ingresar(editora, provisoria), 403, MENSAJE_VENCIDA);

    expect(await sesionesDe(editora.id)).toEqual(antes);
  });

  it("con la provisoria vigente se entra", async () => {
    const { editora, provisoria } = await editoraRestablecida();

    const respuesta = await ingresar(editora, provisoria);

    expect(respuesta.status).toBe(200);
    expect(((await respuesta.json()) as { token?: string }).token).toEqual(expect.any(String));
  });

  it("sin la marca, un vencimiento viejo guardado no impide entrar", async () => {
    const editora = await crearEditora(await crearClienta());
    await payload.db.updateOne({
      collection: "usuarios",
      id: editora.id,
      data: { debeCambiarClave: false, vencimientoDeClaveProvisoria: haceUnMinuto().toISOString() },
      returning: false,
    });

    const respuesta = await ingresar(editora, editora.clave);

    expect(respuesta.status).toBe(200);
  });
});
