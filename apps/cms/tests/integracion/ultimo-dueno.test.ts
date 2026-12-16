import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Perfil, Usuario } from "@/payload-types";
import { ReglaIncumplida } from "@/permisos/errores";
import {
  accesoDe,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPersona,
  obtenerPayloadDeTest,
  perfilDuena,
  perfilDuenoDeAxs,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Regla 4 sobre el dueño de Axs: siempre queda al menos una persona con ese perfil. Va en un
 * archivo aparte para que haya un solo dueño en la base. Con las dos trabas (nadie se cambia su
 * propio acceso) y los reservados (solo un dueño quita un perfil dueño), los únicos caminos que
 * llegan a la regla sin el actor de sistema son borrarse a sí mismo y un dueño que no está en la base.
 */

let payload: Payload;
let dueno: UsuarioDeTest;
let perfil: Perfil;

function comoUsuario<T extends object>(usuario: T) {
  return { ...usuario, collection: "usuarios" as const };
}

/** Un dueño de Axs armado a mano: con los perfiles poblados y un id que no existe en la base. */
function duenoQueNoEstaEnLaBase() {
  return comoUsuario({
    id: 999_999,
    email: "dueno-armado@prueba.test",
    tipo: "axs",
    alcance: "todas",
    clientas: [],
    perfiles: [perfil],
  });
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

async function conElPerfil(): Promise<number> {
  const { totalDocs } = await payload.count({
    collection: "usuarios",
    where: { perfiles: { in: [perfil.id] } },
    overrideAccess: true,
  });
  return totalDocs;
}

function mensajeDeLaRegla(): string {
  return `Tiene que quedar al menos una persona con el perfil «${perfil.nombre}».`;
}

async function mensajesDe(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as {
    errors?: Array<{ message?: string; data?: { errors?: Array<{ message?: string }> } }>;
  };
  return (cuerpo.errors ?? []).flatMap((error) => [
    error.message ?? "",
    ...(error.data?.errors ?? []).map((campo) => campo.message ?? ""),
  ]);
}

/** El error de la llamada, o `undefined` si no la rechazó. */
async function errorDe(intento: Promise<unknown>): Promise<unknown> {
  return intento.then(
    () => undefined,
    (causa: unknown) => causa,
  );
}

function mensajesDelError(error: unknown): string[] {
  const deCampo = (error as { data?: { errors?: Array<{ message?: string; path?: string }> } }).data?.errors ?? [];
  return [(error as Error).message, ...deCampo.map((campo) => campo.message ?? "")];
}

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  perfil = await perfilDuenoDeAxs();
  dueno = await crearAdministradorAxs();
});

describe("el último dueño de Axs", () => {
  it("hay exactamente una persona con el perfil protegido de Axs", async () => {
    expect(await conElPerfil()).toBe(1);
  });

  it("no se puede borrar a la última persona con el perfil protegido de Axs", async () => {
    const porHttp = await pedir("DELETE", `/api/usuarios/${dueno.id}`, { como: dueno });
    const sinReglas = await errorDe(
      payload.delete({ collection: "usuarios", id: dueno.id, overrideAccess: true, user: comoUsuario(dueno) }),
    );

    expect(porHttp.status).toBe(400);
    expect(await mensajesDe(porHttp)).toContain(mensajeDeLaRegla());
    expect(sinReglas).toBeInstanceOf(ReglaIncumplida);
    expect((sinReglas as Error).message).toBe(mensajeDeLaRegla());
    expect(await existe(dueno)).toBe(true);
  });

  it("ni quitarle el perfil", async () => {
    const antes = accesoDe(await guardada(dueno));

    const sinReglas = await errorDe(
      payload.update({
        collection: "usuarios",
        id: dueno.id,
        data: { perfiles: [] },
        overrideAccess: true,
        user: duenoQueNoEstaEnLaBase(),
      }),
    );
    // Por HTTP, el dueño quitándose su propio perfil lo frena la traba sobre sí mismo.
    const porHttp = await pedir("PATCH", `/api/usuarios/${dueno.id}`, { como: dueno, json: { perfiles: [] } });

    expect(sinReglas).toBeInstanceOf(ValidationError);
    expect(mensajesDelError(sinReglas)).toContain(mensajeDeLaRegla());
    expect(porHttp.status).toBe(403);
    expect(accesoDe(await guardada(dueno))).toEqual(antes);
  });

  it("ni bajarle el alcance", async () => {
    const antes = accesoDe(await guardada(dueno));

    const error = await errorDe(
      payload.update({
        collection: "usuarios",
        id: dueno.id,
        data: { alcance: "asignadas" },
        overrideAccess: true,
        user: duenoQueNoEstaEnLaBase(),
      }),
    );

    // Lo frena la combinación válida (el perfil exige alcance todas), antes de la regla 4.
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).data.errors).toEqual([
      expect.objectContaining({ path: "alcance", message: `Quien tiene el perfil «${perfil.nombre}» tiene que tener alcance todas.` }),
    ]);
    expect(accesoDe(await guardada(dueno))).toEqual(antes);
  });

  describe("sin pedir los perfiles en la respuesta (`select`)", () => {
    // Payload aplica el `select` de quien llama al documento que reciben `afterChange` y `afterDelete`:
    // la regla 4 mira lo guardado, no ese documento.
    it("un cambio que no toca el acceso del último dueño no se rechaza", async () => {
      const antes = accesoDe(await guardada(dueno));
      const nuevo = `ultimo-dueno-${Date.now()}@prueba.test`;

      const respuesta = await pedir("PATCH", `/api/usuarios/${dueno.id}?select[perfiles]=false`, {
        como: dueno,
        json: { email: nuevo },
      });

      expect(respuesta.status).toBe(200);
      expect((await guardada(dueno)).email).toBe(nuevo);
      expect(accesoDe(await guardada(dueno))).toEqual(antes);
      // Se deja como estaba: los demás tests inician sesión con el correo de la fábrica.
      await payload.update({ collection: "usuarios", id: dueno.id, data: { email: dueno.email }, overrideAccess: true, user: duenoQueNoEstaEnLaBase() });
    });

    it("borrar al último dueño en lote se rechaza igual", async () => {
      const respuesta = await pedir("DELETE", `/api/usuarios?where[id][equals]=${dueno.id}&select[perfiles]=false`, { como: dueno });
      const sinReglas = await errorDe(
        payload.delete({
          collection: "usuarios",
          where: { id: { equals: dueno.id } },
          select: { perfiles: false },
          overrideAccess: true,
          user: comoUsuario(dueno),
        }),
      );

      expect(respuesta.status).toBe(400);
      expect(await mensajesDe(respuesta)).toContain(mensajeDeLaRegla());
      expect(sinReglas).toBeInstanceOf(ReglaIncumplida);
      expect(await existe(dueno)).toBe(true);
    });

    it("borrar a la última dueña de una clienta en lote se rechaza igual", async () => {
      const clienta = await crearClienta();
      const duena = await crearDuena(clienta);
      const mensaje = `La clienta ${clienta.nombre} no puede quedarse sin una persona con el perfil «${(await perfilDuena()).nombre}».`;

      const respuesta = await pedir("DELETE", `/api/usuarios?where[id][equals]=${duena.id}&select[perfiles]=false`, { como: dueno });
      const sinReglas = await errorDe(
        payload.delete({
          collection: "usuarios",
          where: { id: { equals: duena.id } },
          select: { perfiles: false },
          overrideAccess: true,
          user: comoUsuario(dueno),
        }),
      );

      expect(respuesta.status).toBe(400);
      expect(await mensajesDe(respuesta)).toContain(mensaje);
      expect(sinReglas).toBeInstanceOf(ReglaIncumplida);
      expect((sinReglas as Error).message).toBe(mensaje);
      expect(await existe(duena)).toBe(true);
    });

    it("quitarle el perfil al último dueño en lote se rechaza igual y no deja entrada", async () => {
      const antes = accesoDe(await guardada(dueno));
      const entradas = async () =>
        (await payload.find({ collection: "cambios-de-acceso", where: { persona: { equals: dueno.id } }, depth: 0, overrideAccess: true, pagination: false })).docs;
      const previas = await entradas();

      // Quien opera dice ser dueño de Axs pero no lo es en la base, y existe: la entrada lo puede nombrar.
      const quienDiceSerDueno = comoUsuario({ ...(await crearPersona({ tipo: "axs", alcance: "todas" })), perfiles: [perfil] });

      const error = await errorDe(
        payload.update({
          collection: "usuarios",
          where: { id: { equals: dueno.id } },
          data: { perfiles: [] },
          select: { perfiles: false },
          overrideAccess: true,
          user: quienDiceSerDueno,
        }),
      );

      expect(error).toBeInstanceOf(ReglaIncumplida);
      expect((error as Error).message).toBe(mensajeDeLaRegla());
      expect(accesoDe(await guardada(dueno))).toEqual(antes);
      // El cambio se escribió y se rechazó al terminar la operación: su entrada se fue con él.
      expect(await entradas()).toEqual(previas);
    });
  });

  it("con un segundo dueño, el segundo sí le quita el perfil al primero", async () => {
    const segundo = await crearPersona({ tipo: "axs", alcance: "todas" });

    const darle = await pedir("PATCH", `/api/usuarios/${segundo.id}`, { como: dueno, json: { perfiles: [perfil.id] } });
    expect(darle.status).toBe(200);
    expect(await conElPerfil()).toBe(2);
    const quitarle = await pedir("PATCH", `/api/usuarios/${dueno.id}`, { como: segundo, json: { perfiles: [] } });

    expect(quitarle.status).toBe(200);
    expect(accesoDe(await guardada(dueno)).perfiles).toEqual([]);
    expect(accesoDe(await guardada(segundo)).perfiles).toEqual([perfil.id]);
    // Ahora el segundo es el último: tampoco se lo quita nadie.
    await expect(
      payload.update({
        collection: "usuarios",
        id: segundo.id,
        data: { perfiles: [] },
        overrideAccess: true,
        user: duenoQueNoEstaEnLaBase(),
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
