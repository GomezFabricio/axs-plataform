import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { horasDeClaveProvisoria } from "@/globals/Parametros";
import { crearAdministradorAxs, crearClienta, crearDuena, obtenerPayloadDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * El global `parametros` guarda las decisiones de negocio que Axs edita desde el panel. El primero
 * es cuántas horas dura una contraseña provisoria: nace en 24, es un entero desde 1, lo lee quien
 * tiene `parametros.ver` y lo cambia quien tiene `parametros.editar`.
 */

const MENSAJE_ENTERO = "Tiene que ser un número entero de horas.";
const MENSAJE_MAXIMO = "Una contraseña provisoria dura como mucho 168 horas (una semana).";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Una petición interna, como la que reciben los endpoints y el comando que leen el parámetro. */
async function peticionInterna(): Promise<PayloadRequest> {
  return createLocalReq({}, payload);
}

/** Los errores de validación de una respuesta 400 de Payload, por campo. */
async function erroresPorCampo(respuesta: Response): Promise<Array<{ path?: string; message?: string }>> {
  const cuerpo = (await respuesta.json()) as {
    errors?: Array<{ data?: { errors?: Array<{ path?: string; message?: string }> } }>;
  };
  return (cuerpo.errors ?? []).flatMap((error) => error.data?.errors ?? []);
}

describe("parámetro horasDeClaveProvisoria", () => {
  // Este test va primero: los de abajo cambian el valor guardado.
  it("el parámetro nace en 24", async () => {
    expect(await horasDeClaveProvisoria(await peticionInterna())).toBe(24);
  });

  it("acepta solo horas enteras desde 1", async () => {
    const dueno = await crearAdministradorAxs();

    const cero = await pedir("POST", "/api/globals/parametros", { como: dueno, json: { horasDeClaveProvisoria: 0 } });
    expect(cero.status).toBe(400);
    expect(await erroresPorCampo(cero)).toEqual([expect.objectContaining({ path: "horasDeClaveProvisoria" })]);

    const conDecimales = await pedir("POST", "/api/globals/parametros", {
      como: dueno,
      json: { horasDeClaveProvisoria: 1.5 },
    });
    expect(conDecimales.status).toBe(400);
    expect(await erroresPorCampo(conDecimales)).toEqual([
      expect.objectContaining({ path: "horasDeClaveProvisoria", message: MENSAJE_ENTERO }),
    ]);

    const doce = await pedir("POST", "/api/globals/parametros", { como: dueno, json: { horasDeClaveProvisoria: 12 } });
    expect(doce.status).toBe(200);
    expect(await horasDeClaveProvisoria(await peticionInterna())).toBe(12);
  });

  it("acepta como mucho 168 horas, y lo dice al rechazar", async () => {
    const dueno = await crearAdministradorAxs();
    const antes = await horasDeClaveProvisoria(await peticionInterna());

    const demasiadas = await pedir("POST", "/api/globals/parametros", {
      como: dueno,
      json: { horasDeClaveProvisoria: 169 },
    });
    expect(demasiadas.status).toBe(400);
    expect(await erroresPorCampo(demasiadas)).toEqual([
      expect.objectContaining({ path: "horasDeClaveProvisoria", message: MENSAJE_MAXIMO }),
    ]);
    expect(await horasDeClaveProvisoria(await peticionInterna())).toBe(antes);

    const unaSemana = await pedir("POST", "/api/globals/parametros", {
      como: dueno,
      json: { horasDeClaveProvisoria: 168 },
    });
    expect(unaSemana.status).toBe(200);
    expect(await horasDeClaveProvisoria(await peticionInterna())).toBe(168);
  });

  it("una Dueña no lo ve ni lo cambia", async () => {
    const duena = await crearDuena(await crearClienta());
    const antes = await horasDeClaveProvisoria(await peticionInterna());

    const leer = await pedir("GET", "/api/globals/parametros", { como: duena });
    const cambiar = await pedir("POST", "/api/globals/parametros", {
      como: duena,
      json: { horasDeClaveProvisoria: antes + 1 },
    });

    expect(leer.status).toBe(403);
    expect(cambiar.status).toBe(403);
    expect(await horasDeClaveProvisoria(await peticionInterna())).toBe(antes);
  });
});
