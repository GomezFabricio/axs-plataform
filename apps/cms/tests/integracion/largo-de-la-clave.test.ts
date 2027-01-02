import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { MENSAJE_CLAVE_CORTA } from "@/claves/claveProvisoria";
import { exigirLargoMinimoDeClave } from "@/claves/reglasDeClaves";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { ReglaIncumplida } from "@/permisos/errores";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  marcarParaCambiarLaClave,
  obtenerPayloadDeTest,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { iniciarSesion, pedir } from "../soporte/http";

/**
 * El mínimo de 10 caracteres de la contraseña vale por todos los caminos (DP29 del plan de la
 * biblioteca de secciones, respuesta de Fabricio a D18 del panel): la cuenta propia, la ficha de
 * otra persona, el alta, el primer registro, restablecer por token y el actor de sistema. Cada
 * rechazo es 400 con el mismo mensaje que `elegirClaveNueva` y no cambia nada.
 *
 * Este archivo empieza con la base vacía (cada archivo tiene la suya): el primer test es el del
 * primer registro, que necesita que todavía no exista nadie, y los demás crean sus propios datos.
 */

const NUEVE = "clave-9ab";
const DIEZ = "clave-10ab";
const CLAVE_ANTERIOR = "clave-de-prueba-2026";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function esperarRechazo(respuesta: Response): Promise<void> {
  expect(respuesta.status).toBe(400);
  expect(await respuesta.json()).toEqual({ errors: [{ message: MENSAJE_CLAVE_CORTA }] });
}

async function entraCon(usuario: UsuarioDeTest, clave: string): Promise<boolean> {
  return iniciarSesion(usuario, clave).then(
    () => true,
    () => false,
  );
}

/** Una Editora con perfil y clienta (sin argumento, `crearEditora` no deja a nadie con permisos). */
async function editoraDeUnCliente(): Promise<UsuarioDeTest> {
  const clienta = await crearClienta({ maximoDePersonas: 5 });
  return crearEditora(clienta);
}

async function marcaDeLaProvisoria(id: number): Promise<unknown> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT debe_cambiar_clave FROM usuarios WHERE id = ${id}`);
  return rows[0]?.["debe_cambiar_clave"];
}

describe("el primer registro", () => {
  it("el primer registro con una contraseña corta se rechaza", async () => {
    expect((await payload.count({ collection: "usuarios", overrideAccess: true })).totalDocs).toBe(0);
    const correo = "primera-corta@prueba.test";

    const respuesta = await pedir("POST", "/api/usuarios/first-register", {
      json: { email: correo, password: NUEVE },
    });

    await esperarRechazo(respuesta);
    expect((await payload.count({ collection: "usuarios", overrideAccess: true })).totalDocs).toBe(0);
  });
});

describe("la cuenta propia", () => {
  it("nadie cambia su propia contraseña por una de 9 caracteres desde su cuenta", async () => {
    const editora = await editoraDeUnCliente();

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, { como: editora, json: { password: NUEVE } });

    await esperarRechazo(respuesta);
    expect(await entraCon(editora, CLAVE_ANTERIOR)).toBe(true);
    expect(await entraCon(editora, NUEVE)).toBe(false);
  });

  it("con 10 sí: se guarda y se entra con la nueva", async () => {
    const editora = await editoraDeUnCliente();

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, { como: editora, json: { password: DIEZ } });

    expect(respuesta.status).toBe(200);
    expect(await entraCon(editora, DIEZ)).toBe(true);
    expect(await entraCon(editora, CLAVE_ANTERIOR)).toBe(false);
  });
});

describe("la ficha de otra persona", () => {
  it("la Titular no le pone una de 9 caracteres a su Editora desde la ficha", async () => {
    const clienta = await crearClienta({ maximoDePersonas: 5 });
    const duena = await crearDuena(clienta);
    const editora = await crearEditora(clienta);
    await marcarParaCambiarLaClave(editora);

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, { como: duena, json: { password: NUEVE } });

    await esperarRechazo(respuesta);
    expect(await entraCon(editora, CLAVE_ANTERIOR)).toBe(true);
    expect(await entraCon(editora, NUEVE)).toBe(false);
    // El hook que suelta la provisoria al cambiar la contraseña (D12 del panel) no llegó a correr.
    expect(await marcaDeLaProvisoria(editora.id)).toBe(true);
  });
});

describe("el alta de una persona", () => {
  it("el alta de una persona con una contraseña corta se rechaza", async () => {
    const administrador = await crearAdministradorAxs();
    const correo = "alta-corta@prueba.test";

    const respuesta = await pedir("POST", "/api/usuarios", {
      como: administrador,
      json: { email: correo, password: NUEVE, tipo: "axs", alcance: "todas" },
    });

    await esperarRechazo(respuesta);
    const { totalDocs } = await payload.count({
      collection: "usuarios",
      where: { email: { equals: correo } },
      overrideAccess: true,
    });
    expect(totalDocs).toBe(0);
  });
});

describe("restablecer por token", () => {
  it("restablecer por token con una contraseña corta se rechaza", async () => {
    const editora = await editoraDeUnCliente();
    const token = await payload.forgotPassword({
      collection: "usuarios",
      data: { email: editora.email },
      disableEmail: true,
    });
    expect(typeof token).toBe("string");

    const respuesta = await pedir("POST", "/api/usuarios/reset-password", { json: { token, password: NUEVE } });

    await esperarRechazo(respuesta);
    expect(await entraCon(editora, CLAVE_ANTERIOR)).toBe(true);
    expect(await entraCon(editora, NUEVE)).toBe(false);
  });

  it("el hook mira la operación resetPassword por sí solo, aparte de la validación del campo de Payload", async () => {
    const llamar = async (password: string) =>
      exigirLargoMinimoDeClave({
        args: { data: { token: "x", password } },
        operation: "resetPassword",
        req: {},
      } as never);

    await expect(llamar(NUEVE)).rejects.toThrow(MENSAJE_CLAVE_CORTA);
    await expect(llamar(DIEZ)).resolves.toBeUndefined();
  });
});

describe("el sistema", () => {
  it("el sistema tampoco escribe una contraseña corta", async () => {
    const editora = await editoraDeUnCliente();

    const intento = payload.update({
      collection: "usuarios",
      id: editora.id,
      data: { password: NUEVE },
      user: ACTOR_DE_SISTEMA,
      overrideAccess: true,
    });

    await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(intento).rejects.toThrow(MENSAJE_CLAVE_CORTA);
    expect(await entraCon(editora, CLAVE_ANTERIOR)).toBe(true);
  });

  it("la provisoria más corta que genera el sistema pasa la regla", async () => {
    const editora = await editoraDeUnCliente();

    await payload.update({
      collection: "usuarios",
      id: editora.id,
      data: { password: "rio-0000-mar" },
      user: ACTOR_DE_SISTEMA,
      overrideAccess: true,
    });

    expect(await entraCon(editora, "rio-0000-mar")).toBe(true);
  });
});
