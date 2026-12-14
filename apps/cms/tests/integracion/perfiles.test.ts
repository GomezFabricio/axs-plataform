import { Forbidden } from "payload";
import type { Access, Payload, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { Perfiles } from "@/collections/Perfiles";
import type { Perfil } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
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
 * Los perfiles en el panel (reglas 3 y 4 del diseño): quién ve, crea, edita y borra un perfil, y qué
 * puede contener. Quien gestiona perfiles pone en ellos cualquier permiso normal, aunque no lo
 * tenga; un perfil con un permiso reservado, antes o después del cambio, lo toca solo el dueño de
 * Axs; nadie edita ni borra un perfil que tiene; los protegidos no se tocan. Cada rechazo comprueba
 * que el perfil sigue igual o que no se creó. Cada test crea sus propios datos.
 */

const MENSAJE_PROTEGIDO = "Este perfil está protegido: no se puede editar ni borrar.";
const MENSAJE_PROPIO = "Nadie puede editar ni borrar un perfil que tiene.";
const MENSAJE_SIN_SESION = "Sin sesión no se cambian perfiles.";
const MENSAJE_SIN_PERMISO = 'Hace falta el permiso "perfiles.crear".';
const MENSAJE_RESERVADOS = "Solo el dueño de Axs crea, edita o borra un perfil con permisos reservados";

let payload: Payload;
let secuencia = 0;

function nombreNuevo(): string {
  secuencia += 1;
  return `Perfil del test ${secuencia}`;
}

function comoUsuario(usuario: UsuarioDeTest) {
  return { ...usuario, collection: "usuarios" as const };
}

/** La API local sin reglas de acceso, con esa persona como `user` (o sin persona). */
function sinReglas(usuario?: UsuarioDeTest) {
  return { overrideAccess: true as const, ...(usuario ? { user: comoUsuario(usuario) } : {}) };
}

async function guardado(id: number): Promise<Perfil | undefined> {
  const { docs } = await payload.find({
    collection: "perfiles",
    where: { id: { equals: id } },
    depth: 0,
    overrideAccess: true,
  });
  return docs[0];
}

async function cuantosConNombre(nombre: string): Promise<number> {
  const { totalDocs } = await payload.count({
    collection: "perfiles",
    where: { nombre: { equals: nombre } },
    overrideAccess: true,
  });
  return totalDocs;
}

/** Un `req` armado a mano para llamar a una regla de acceso directo, como esa persona. */
function peticionDe(usuario: UsuarioDeTest): PayloadRequest {
  return { user: comoUsuario(usuario), payload } as unknown as PayloadRequest;
}

function accesoDePerfiles(accion: "read" | "create" | "update" | "delete"): Access {
  const acceso = Perfiles.access?.[accion];
  if (!acceso) throw new Error(`Perfiles no tiene regla de ${accion}`);
  return acceso;
}

/** La respuesta de Payload a un dato inválido: el mensaje y el campo de cada error. */
async function erroresDeValidacion(respuesta: Response): Promise<Array<{ message: string; path: string }>> {
  const cuerpo = (await respuesta.json()) as { errors: Array<{ data?: { errors?: Array<{ message: string; path: string }> } }> };
  return cuerpo.errors.flatMap((error) => error.data?.errors ?? []);
}

describe("perfiles", () => {
  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
  });

  describe("lo que puede contener un perfil", () => {
    it("al guardar un perfil se suman solos los permisos que requiere", async () => {
      const dueno = await crearAdministradorAxs();

      const creado = await pedir("POST", "/api/perfiles", {
        como: dueno,
        json: { nombre: nombreNuevo(), tipo: "axs", permisos: ["sitio.editar"] },
      });
      expect(creado.status).toBe(201);
      const { doc } = (await creado.json()) as { doc: Perfil };
      expect(doc.permisos).toEqual(["fotos.ver", "sitio.editar", "sitio.ver", "videos.ver"]);

      const editado = await pedir("PATCH", `/api/perfiles/${doc.id}`, { como: dueno, json: { permisos: ["fotos.subir"] } });
      expect(editado.status).toBe(200);
      expect((await guardado(doc.id))?.permisos).toEqual(["fotos.subir", "fotos.ver"]);
    });

    it("un perfil de tipo clienta no acepta permisos de plataforma", async () => {
      const dueno = await crearAdministradorAxs();
      const nombre = nombreNuevo();

      const respuesta = await pedir("POST", "/api/perfiles", {
        como: dueno,
        json: { nombre, tipo: "clienta", permisos: ["perfiles.editar", "clientas.crear", "fotos.ver"] },
      });

      expect(respuesta.status).toBe(400);
      expect(await erroresDeValidacion(respuesta)).toEqual([
        {
          message: "Un perfil de tipo clienta solo puede tener permisos de nivel clienta: clientas.crear, perfiles.editar.",
          path: "permisos",
        },
      ]);
      expect(await cuantosConNombre(nombre)).toBe(0);
    });

    it("un perfil de tipo clienta tampoco los acepta al editarlo", async () => {
      const dueno = await crearAdministradorAxs();
      const perfil = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });

      const respuesta = await pedir("PATCH", `/api/perfiles/${perfil.id}`, {
        como: dueno,
        json: { permisos: ["fotos.ver", "clientas.crear"] },
      });

      expect(respuesta.status).toBe(400);
      expect((await guardado(perfil.id))?.permisos).toEqual(["fotos.ver"]);
    });

    it("protegido y clave no se fijan desde la API", async () => {
      const dueno = await crearAdministradorAxs();

      const creado = await pedir("POST", "/api/perfiles", {
        como: dueno,
        json: { nombre: nombreNuevo(), tipo: "axs", permisos: ["fotos.ver"], protegido: true, clave: "x" },
      });
      expect(creado.status).toBe(201);
      const { doc } = (await creado.json()) as { doc: Perfil };
      expect(doc.protegido).toBe(false);
      expect(doc.clave ?? null).toBeNull();

      const editado = await pedir("PATCH", `/api/perfiles/${doc.id}`, {
        como: dueno,
        json: { protegido: true, clave: "otra" },
      });
      expect(editado.status).toBe(200);
      const actual = await guardado(doc.id);
      expect(actual?.protegido).toBe(false);
      expect(actual?.clave ?? null).toBeNull();
    });

    it("el tipo de un perfil no cambia al editarlo", async () => {
      const dueno = await crearAdministradorAxs();
      const perfil = await crearPerfil({ tipo: "axs", permisos: ["fotos.ver"] });

      const respuesta = await pedir("PATCH", `/api/perfiles/${perfil.id}`, {
        como: dueno,
        json: { tipo: "clienta", descripcion: "cambiada" },
      });

      expect(respuesta.status).toBe(200);
      const actual = await guardado(perfil.id);
      expect(actual?.tipo).toBe("axs");
      expect(actual?.descripcion).toBe("cambiada");
    });
  });

  describe("permisos normales y reservados", () => {
    it("quien gestiona perfiles crea uno con permisos normales que no tiene", async () => {
      const { gestor } = await crearGestorDePerfiles();
      const nombre = nombreNuevo();

      const respuesta = await pedir("POST", "/api/perfiles", {
        como: gestor,
        json: { nombre, tipo: "axs", permisos: ["fotos.subir"] },
      });

      expect(respuesta.status).toBe(201);
      const { doc } = (await respuesta.json()) as { doc: Perfil };
      expect(doc.permisos).toEqual(["fotos.subir", "fotos.ver"]);
      expect((await guardado(doc.id))?.permisos).toEqual(["fotos.subir", "fotos.ver"]);
    });

    it("nadie salvo el dueño de Axs le suma un permiso reservado a un perfil", async () => {
      const { gestor } = await crearGestorDePerfiles();
      const propio = await crearPerfil({ tipo: "axs", permisos: ["fotos.subir"] });
      const nombre = nombreNuevo();

      const sumado = await pedir("PATCH", `/api/perfiles/${propio.id}`, {
        como: gestor,
        json: { permisos: ["fotos.subir", "clientas.borrar"] },
      });
      expect(sumado.status).toBe(403);
      expect((await guardado(propio.id))?.permisos).toEqual(["fotos.subir", "fotos.ver"]);

      const creado = await pedir("POST", "/api/perfiles", {
        como: gestor,
        json: { nombre, tipo: "axs", permisos: ["personas.asignarPerfiles"] },
      });
      expect(creado.status).toBe(403);
      expect(await cuantosConNombre(nombre)).toBe(0);
    });

    it("nadie salvo el dueño de Axs edita un perfil que ya tiene un permiso reservado", async () => {
      const { gestor } = await crearGestorDePerfiles();
      const conReservado = await crearPerfil({ tipo: "axs", permisos: ["clientas.borrar"], nombre: nombreNuevo() });

      const respuesta = await pedir("PATCH", `/api/perfiles/${conReservado.id}`, {
        como: gestor,
        json: { nombre: "Otro nombre" },
      });

      expect(respuesta.status).toBe(403);
      expect((await guardado(conReservado.id))?.nombre).toBe(conReservado.nombre);
    });

    it("nadie salvo el dueño de Axs borra un perfil con un permiso reservado", async () => {
      const { gestor } = await crearGestorDePerfiles();
      const conReservado = await crearPerfil({ tipo: "axs", permisos: ["clientas.borrar"] });

      const respuesta = await pedir("DELETE", `/api/perfiles/${conReservado.id}`, { como: gestor });

      expect(respuesta.status).toBe(403);
      expect(await guardado(conReservado.id)).toBeDefined();
    });

    it("el dueño de Axs crea, edita y borra perfiles con permisos reservados", async () => {
      const dueno = await crearAdministradorAxs();

      const creado = await pedir("POST", "/api/perfiles", {
        como: dueno,
        json: { nombre: nombreNuevo(), tipo: "axs", permisos: ["clientas.borrar"] },
      });
      expect(creado.status).toBe(201);
      const { doc } = (await creado.json()) as { doc: Perfil };

      const editado = await pedir("PATCH", `/api/perfiles/${doc.id}`, {
        como: dueno,
        json: { permisos: ["clientas.borrar", "perfiles.editar"] },
      });
      expect(editado.status).toBe(200);
      expect((await guardado(doc.id))?.permisos).toEqual(["clientas.borrar", "clientas.ver", "perfiles.editar", "perfiles.ver"]);

      const borrado = await pedir("DELETE", `/api/perfiles/${doc.id}`, { como: dueno });
      expect(borrado.status).toBe(200);
      expect(await guardado(doc.id)).toBeUndefined();
    });

    it("nadie edita ni borra un perfil que tiene", async () => {
      // El perfil normal no tiene reservados: así solo esta traba lo rechaza.
      const { gestor, perfilNormal } = await crearGestorDePerfiles();

      const editado = await pedir("PATCH", `/api/perfiles/${perfilNormal.id}`, { como: gestor, json: { nombre: "Otro nombre" } });
      expect(editado.status).toBe(403);
      const borrado = await pedir("DELETE", `/api/perfiles/${perfilNormal.id}`, { como: gestor });
      expect(borrado.status).toBe(403);

      const actual = await guardado(perfilNormal.id);
      expect(actual?.nombre).toBe(perfilNormal.nombre);
    });

    describe("con la API local sin reglas valen las mismas negativas", () => {
      it("sumar un permiso reservado", async () => {
        const { gestor } = await crearGestorDePerfiles();
        const propio = await crearPerfil({ tipo: "axs", permisos: ["fotos.subir"] });

        await expect(
          payload.update({
            collection: "perfiles",
            id: propio.id,
            data: { permisos: ["fotos.subir", "clientas.borrar"] },
            ...sinReglas(gestor),
          }),
        ).rejects.toThrow(MENSAJE_RESERVADOS);

        expect((await guardado(propio.id))?.permisos).toEqual(["fotos.subir", "fotos.ver"]);
      });

      it("editar un perfil que ya tiene un permiso reservado", async () => {
        const { gestor } = await crearGestorDePerfiles();
        const conReservado = await crearPerfil({ tipo: "axs", permisos: ["clientas.borrar"] });

        await expect(
          payload.update({ collection: "perfiles", id: conReservado.id, data: { descripcion: "x" }, ...sinReglas(gestor) }),
        ).rejects.toThrow(MENSAJE_RESERVADOS);

        expect((await guardado(conReservado.id))?.descripcion ?? null).toBeNull();
      });

      it("quitarle el reservado a un perfil que lo tiene no lo deja pasar: cuenta el perfil de antes", async () => {
        const { gestor } = await crearGestorDePerfiles();
        const conReservado = await crearPerfil({ tipo: "axs", permisos: ["clientas.borrar"] });

        await expect(
          payload.update({ collection: "perfiles", id: conReservado.id, data: { permisos: ["fotos.ver"] }, ...sinReglas(gestor) }),
        ).rejects.toThrow(MENSAJE_RESERVADOS);

        expect((await guardado(conReservado.id))?.permisos).toEqual(["clientas.borrar", "clientas.ver"]);
      });

      it("el perfil que se vuelve reservado con el cambio, aunque antes no lo fuera", async () => {
        const { gestor } = await crearGestorDePerfiles();
        const normal = await crearPerfil({ tipo: "axs", permisos: ["fotos.ver"] });

        // `clave` de un perfil dueño: el cambio lo vuelve dueño, y los dueños cuentan siempre.
        await expect(
          payload.update({ collection: "perfiles", id: normal.id, data: { clave: "duenoAxs" }, ...sinReglas(gestor) }),
        ).rejects.toThrow(MENSAJE_RESERVADOS);

        expect((await guardado(normal.id))?.clave ?? null).toBeNull();
      });

      it("editar un perfil que se tiene", async () => {
        const { gestor, perfilNormal } = await crearGestorDePerfiles();

        await expect(
          payload.update({ collection: "perfiles", id: perfilNormal.id, data: { descripcion: "x" }, ...sinReglas(gestor) }),
        ).rejects.toThrow(MENSAJE_PROPIO);

        expect((await guardado(perfilNormal.id))?.descripcion ?? null).toBeNull();
      });

      it("borrar un perfil que se tiene", async () => {
        const { gestor, perfilNormal } = await crearGestorDePerfiles();

        await expect(payload.delete({ collection: "perfiles", id: perfilNormal.id, ...sinReglas(gestor) })).rejects.toThrow(
          MENSAJE_PROPIO,
        );

        expect(await guardado(perfilNormal.id)).toBeDefined();
      });

      it("borrar un perfil con un permiso reservado", async () => {
        const { gestor } = await crearGestorDePerfiles();
        const conReservado = await crearPerfil({ tipo: "axs", permisos: ["clientas.borrar"] });

        await expect(payload.delete({ collection: "perfiles", id: conReservado.id, ...sinReglas(gestor) })).rejects.toThrow(
          MENSAJE_RESERVADOS,
        );

        expect(await guardado(conReservado.id)).toBeDefined();
      });

      it("crear uno con un permiso reservado", async () => {
        const { gestor } = await crearGestorDePerfiles();
        const nombre = nombreNuevo();

        await expect(
          payload.create({
            collection: "perfiles",
            data: { nombre, tipo: "axs", permisos: ["perfiles.borrar"] },
            ...sinReglas(gestor),
          }),
        ).rejects.toThrow(MENSAJE_RESERVADOS);

        expect(await cuantosConNombre(nombre)).toBe(0);
      });

      it("crear uno con un permiso normal funciona", async () => {
        const { gestor } = await crearGestorDePerfiles();

        const creado = await payload.create({
          collection: "perfiles",
          data: { nombre: nombreNuevo(), tipo: "axs", permisos: ["fotos.subir"] },
          ...sinReglas(gestor),
        });

        expect((await guardado(creado.id))?.permisos).toEqual(["fotos.subir", "fotos.ver"]);
      });

      it("sin perfiles.crear no se crea un perfil", async () => {
        const editora = await crearEditora(await crearClienta());
        const nombre = nombreNuevo();

        const intento = payload.create({
          collection: "perfiles",
          data: { nombre, tipo: "clienta", permisos: ["fotos.ver"] },
          ...sinReglas(editora),
        });

        await expect(intento).rejects.toBeInstanceOf(Forbidden);
        await expect(intento).rejects.toThrow(MENSAJE_SIN_PERMISO);
        expect(await cuantosConNombre(nombre)).toBe(0);
      });

      it("sin una persona que opere no se cambia ningún perfil", async () => {
        const perfil = await crearPerfil({ tipo: "axs", permisos: ["fotos.ver"] });
        const nombre = nombreNuevo();

        await expect(
          payload.create({ collection: "perfiles", data: { nombre, tipo: "axs", permisos: [] }, overrideAccess: true }),
        ).rejects.toThrow(MENSAJE_SIN_SESION);
        await expect(
          payload.update({ collection: "perfiles", id: perfil.id, data: { descripcion: "x" }, overrideAccess: true }),
        ).rejects.toThrow(MENSAJE_SIN_SESION);
        await expect(payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true })).rejects.toThrow(
          MENSAJE_SIN_SESION,
        );

        expect(await cuantosConNombre(nombre)).toBe(0);
        expect(await guardado(perfil.id)).toBeDefined();
      });

      it("sin perfiles.editar ni perfiles.borrar no se edita ni se borra", async () => {
        const solo = await crearPerfil({ tipo: "clienta", permisos: ["perfiles.ver"] });
        const persona = await crearPersona({ tipo: "clienta", clientas: [await crearClienta()], perfiles: [solo] });
        const ajeno = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });

        await expect(
          payload.update({ collection: "perfiles", id: ajeno.id, data: { descripcion: "x" }, ...sinReglas(persona) }),
        ).rejects.toThrow('Hace falta el permiso "perfiles.editar".');
        await expect(payload.delete({ collection: "perfiles", id: ajeno.id, ...sinReglas(persona) })).rejects.toThrow(
          'Hace falta el permiso "perfiles.borrar".',
        );

        expect((await guardado(ajeno.id))?.descripcion ?? null).toBeNull();
      });

      it("una edición y un borrado en lote pasan cada perfil por las mismas reglas", async () => {
        const { gestor } = await crearGestorDePerfiles();
        const normal = await crearPerfil({ tipo: "axs", permisos: ["fotos.ver"] });
        const conReservado = await crearPerfil({ tipo: "axs", permisos: ["clientas.borrar"] });
        const donde = { id: { in: [normal.id, conReservado.id] } };

        const editados = await payload.update({
          collection: "perfiles",
          where: donde,
          data: { descripcion: "en lote" },
          ...sinReglas(gestor),
        });
        expect(editados.docs.map((doc) => doc.id)).toEqual([normal.id]);
        expect(editados.errors).toHaveLength(1);
        expect((await guardado(normal.id))?.descripcion).toBe("en lote");
        expect((await guardado(conReservado.id))?.descripcion ?? null).toBeNull();

        const borrados = await payload.delete({ collection: "perfiles", where: donde, ...sinReglas(gestor) });
        expect(borrados.docs.map((doc) => doc.id)).toEqual([normal.id]);
        expect(borrados.errors).toHaveLength(1);
        expect(await guardado(normal.id)).toBeUndefined();
        expect(await guardado(conReservado.id)).toBeDefined();
      });

      it("el dueño de Axs sí puede, con un perfil reservado", async () => {
        const dueno = await crearAdministradorAxs();
        const conReservado = await crearPerfil({ tipo: "axs", permisos: ["clientas.borrar"] });

        await payload.update({ collection: "perfiles", id: conReservado.id, data: { descripcion: "x" }, ...sinReglas(dueno) });
        expect((await guardado(conReservado.id))?.descripcion).toBe("x");
        await payload.delete({ collection: "perfiles", id: conReservado.id, ...sinReglas(dueno) });
        expect(await guardado(conReservado.id)).toBeUndefined();
      });
    });
  });

  describe("los perfiles protegidos", () => {
    it("no se editan ni se borran, ni por la API ni con la API local sin reglas", async () => {
      const dueno = await crearAdministradorAxs();
      for (const protegido of [await perfilDuenoDeAxs(), await perfilDuena()]) {
        const patch = await pedir("PATCH", `/api/perfiles/${protegido.id}`, { como: dueno, json: { descripcion: "x" } });
        expect(patch.status).toBe(403);
        const borrado = await pedir("DELETE", `/api/perfiles/${protegido.id}`, { como: dueno });
        expect(borrado.status).toBe(403);

        // Con la API local el acceso no corre: el que responde es `protegerPerfilesDuenos`.
        await expect(
          payload.update({ collection: "perfiles", id: protegido.id, data: { descripcion: "x" }, ...sinReglas(dueno) }),
        ).rejects.toThrow(MENSAJE_PROTEGIDO);
        await expect(payload.delete({ collection: "perfiles", id: protegido.id, ...sinReglas(dueno) })).rejects.toThrow(
          MENSAJE_PROTEGIDO,
        );

        const actual = await guardado(protegido.id);
        expect(actual?.descripcion ?? null).toBe(protegido.descripcion ?? null);
        expect(actual?.nombre).toBe(protegido.nombre);
      }
    });

    it("el actor de sistema, que opera la carga inicial, sí los cambia", async () => {
      const protegido = await payload.create({
        collection: "perfiles",
        data: { nombre: nombreNuevo(), tipo: "axs", protegido: true, permisos: ["fotos.ver"] },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
      // Un protegido no guarda una lista: tiene todo lo de su tipo.
      expect((await guardado(protegido.id))?.permisos ?? []).toEqual([]);

      await payload.update({
        collection: "perfiles",
        id: protegido.id,
        data: { descripcion: "x" },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
      expect((await guardado(protegido.id))?.descripcion).toBe("x");
      await payload.delete({ collection: "perfiles", id: protegido.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      expect(await guardado(protegido.id)).toBeUndefined();
    });
  });

  describe("las reglas de acceso, sin pasar por los hooks", () => {
    it("la regla de acceso de editar y borrar perfiles deja afuera los protegidos", async () => {
      const dueno = await crearAdministradorAxs();
      const req = peticionDe(dueno);

      for (const accion of ["update", "delete"] as const) {
        const resultado = await accesoDePerfiles(accion)({ req } as Parameters<Access>[0]);
        expect(resultado, accion).toEqual({ protegido: { not_equals: true } });
      }
    });

    it("cada acción pide su permiso y ningún otro", async () => {
      const acciones = [
        ["read", "perfiles.ver"],
        ["create", "perfiles.crear"],
        ["update", "perfiles.editar"],
        ["delete", "perfiles.borrar"],
      ] as const;
      const sin = await crearEditora(await crearClienta());
      for (const [accion] of acciones) {
        const resultado = await accesoDePerfiles(accion)({ req: peticionDe(sin) } as Parameters<Access>[0]);
        expect(resultado, `${accion} sin ningún permiso de perfiles`).toBe(false);
      }

      for (const [accionDelCaso, permiso] of acciones) {
        const perfil = await crearPerfil({ tipo: "axs", permisos: [permiso] });
        const persona = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
        for (const [accion] of acciones) {
          const resultado = await accesoDePerfiles(accion)({ req: peticionDe(persona) } as Parameters<Access>[0]);
          // `perfiles.ver` lo traen los otros tres como requisito: leer pasa siempre que haya alguno.
          const pasa = accion === accionDelCaso || accion === "read";
          expect(resultado === false, `${accion} con solo ${permiso}`).toBe(!pasa);
        }
      }
    });

    it("la regla de leer deja a quien es de una clienta solo los perfiles de tipo clienta", async () => {
      const duena = await crearDuena(await crearClienta());
      const dueno = await crearAdministradorAxs();

      expect(await accesoDePerfiles("read")({ req: peticionDe(duena) } as Parameters<Access>[0])).toEqual({
        tipo: { equals: "clienta" },
      });
      expect(await accesoDePerfiles("read")({ req: peticionDe(dueno) } as Parameters<Access>[0])).toBe(true);
    });

    it("el menú oculta Perfiles a quien no tiene perfiles.ver", async () => {
      const clienta = await crearClienta();
      const sin = await crearEditora(clienta);
      const con = await crearPersona({
        tipo: "clienta",
        clientas: [clienta],
        perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["perfiles.ver"] })],
      });
      const hidden = Perfiles.admin?.hidden;
      if (typeof hidden !== "function") throw new Error("Perfiles no tiene admin.hidden");

      expect(hidden({ user: comoUsuario(sin) } as never)).toBe(true);
      expect(hidden({ user: comoUsuario(con) } as never)).toBe(false);
    });
  });

  describe("quién ve los perfiles", () => {
    it("una persona de clienta ve solo los perfiles de tipo clienta", async () => {
      const duena = await crearDuena(await crearClienta());
      const [editora, protegidaDeLaDuena, deAxs] = [await perfilEditora(), await perfilDuena(), await perfilDuenoDeAxs()];

      const respuesta = await pedir("GET", "/api/perfiles?limit=1000", { como: duena });

      expect(respuesta.status).toBe(200);
      const ids = ((await respuesta.json()) as { docs: Perfil[] }).docs.map((doc) => doc.id);
      expect(ids).toContain(editora.id);
      expect(ids).toContain(protegidaDeLaDuena.id);
      expect(ids).not.toContain(deAxs.id);

      const directo = await pedir("GET", `/api/perfiles/${deAxs.id}`, { como: duena });
      expect(directo.status).toBe(404);
    });

    it("una persona de Axs con perfiles.ver ve los de los dos tipos", async () => {
      const dueno = await crearAdministradorAxs();
      const [editora, deAxs] = [await perfilEditora(), await perfilDuenoDeAxs()];

      const respuesta = await pedir("GET", "/api/perfiles?limit=1000", { como: dueno });

      const ids = ((await respuesta.json()) as { docs: Perfil[] }).docs.map((doc) => doc.id);
      expect(ids).toContain(editora.id);
      expect(ids).toContain(deAxs.id);
    });
  });

  describe("borrar un perfil", () => {
    it("se lo quita a quienes lo tenían", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const compartido = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
      const otro = await crearPerfil({ tipo: "clienta", permisos: ["videos.ver"] });
      const conAmbos = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [compartido, otro] });
      const soloConEse = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [compartido] });
      const antes = await pedir("GET", "/api/medios", { como: soloConEse });
      expect(antes.status).toBe(200);

      const borrado = await pedir("DELETE", `/api/perfiles/${compartido.id}`, { como: dueno });
      expect(borrado.status).toBe(200);

      const personaConAmbos = await payload.findByID({ collection: "usuarios", id: conAmbos.id, depth: 0, overrideAccess: true });
      expect(personaConAmbos.perfiles).toEqual([otro.id]);
      const personaSola = await payload.findByID({ collection: "usuarios", id: soloConEse.id, depth: 0, overrideAccess: true });
      expect(personaSola.perfiles ?? []).toEqual([]);
      // Quien solo tenía ese perfil queda como una persona inactiva: puede entrar y no puede nada.
      expect((await pedir("GET", "/api/medios", { como: soloConEse })).status).toBe(403);
      expect((await pedir("GET", `/api/usuarios/${soloConEse.id}`, { como: soloConEse })).status).toBe(403);
      // Quien tenía otro perfil sigue con lo del otro.
      expect((await pedir("GET", "/api/videos", { como: conAmbos })).status).toBe(200);
      expect((await pedir("GET", "/api/medios", { como: conAmbos })).status).toBe(403);
    });
  });
});
