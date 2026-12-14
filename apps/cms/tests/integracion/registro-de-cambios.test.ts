import { Forbidden } from "payload";
import type { Access, Payload, PayloadRequest, Where } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CambiosDeAcceso } from "@/collections/CambiosDeAcceso";
import { anotarCambio } from "@/collections/registroDeCambios";
import type { CambiosDeAcceso as Entrada, Perfil, Usuario } from "@/payload-types";
import { ACTOR_DE_SISTEMA, peticionComoSistema } from "@/permisos/actorDeSistema";
import { estaActiva } from "@/permisos/motor";
import { personaDesdeUsuarioPoblado } from "@/permisos/persona";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  perfilEditora,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * El registro de cambios de acceso (diseño, sección 8): quién creó, editó o borró un perfil y quién
 * cambió los perfiles, el alcance o las clientas de una persona, con lo que había antes y lo que
 * quedó después. Dos propiedades importan más que el contenido: nadie cambia ni borra una entrada, y
 * un cambio no ocurre sin su entrada (ni una entrada sobrevive a un cambio que se deshizo). Cada test
 * crea sus propios datos y busca sus entradas por el perfil, la persona o el nombre que creó.
 */

let payload: Payload;
let secuencia = 0;

function nombreNuevo(): string {
  secuencia += 1;
  return `Perfil registrado ${secuencia}`;
}

function comoUsuario<T extends object>(usuario: T) {
  return { ...usuario, collection: "usuarios" as const };
}

/** La API local sin reglas de acceso, con esa persona como `user`. */
function sinReglas(usuario: UsuarioDeTest) {
  return { overrideAccess: true as const, user: comoUsuario(usuario) };
}

/** Las entradas que cumplen la condición, de la más vieja a la más nueva, con las relaciones como ids. */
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

async function entradasDeLaPersona(persona: Pick<Usuario, "id">, accion?: Entrada["accion"]): Promise<Entrada[]> {
  return entradasDe(accion ? { and: [{ persona: { equals: persona.id } }, { accion: { equals: accion } }] } : { persona: { equals: persona.id } });
}

async function entradasConElCorreo(correo: string): Promise<number> {
  return (await entradasDe({ correoDelAutor: { equals: correo } })).length;
}

/** Un perfil de una clienta con esos permisos, creado por el actor de sistema como en las fábricas. */
function perfilDeClienta(permisos: Parameters<typeof crearPerfil>[0]["permisos"] = ["fotos.ver"]): Promise<Perfil> {
  return crearPerfil({ tipo: "clienta", permisos, nombre: nombreNuevo() });
}

/** La llamada se rechaza como `Forbidden` y con ese mensaje: la clase y el texto, los dos. */
async function debeRechazar(intento: Promise<unknown>, mensaje: string): Promise<void> {
  const error = await intento.then(
    () => undefined,
    (causa: unknown) => causa,
  );
  expect(error, "la llamada tendría que haberse rechazado").toBeInstanceOf(Forbidden);
  expect((error as Error).message).toBe(mensaje);
}

const MENSAJE_DEL_REGISTRO = "El registro de cambios no se edita ni se borra.";
const MENSAJE_SOLO_EL_SISTEMA = "El registro de cambios lo escribe solo el sistema.";

describe("registro de cambios", () => {
  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("perfiles", () => {
    it("crear un perfil deja quién, cuándo y qué", async () => {
      const dueno = await crearAdministradorAxs();
      const nombre = nombreNuevo();

      const desde = Date.now();
      const respuesta = await pedir("POST", "/api/perfiles", {
        como: dueno,
        json: { nombre, tipo: "clienta", permisos: ["sitio.editar"] },
      });
      const hasta = Date.now();

      expect(respuesta.status).toBe(201);
      const { doc } = (await respuesta.json()) as { doc: Perfil };
      const entradas = await entradasDe({ perfil: { equals: doc.id } });
      expect(entradas).toHaveLength(1);
      const [entrada] = entradas;
      expect(entrada).toMatchObject({
        accion: "perfilCreado",
        autor: dueno.id,
        correoDelAutor: dueno.email,
        perfil: doc.id,
        nombreDelPerfil: nombre,
        antes: null,
        despues: { nombre, tipo: "clienta", permisos: ["fotos.ver", "sitio.editar", "sitio.ver", "videos.ver"] },
      });
      expect(entrada?.porSistema).toBeFalsy();
      expect(Date.parse(entrada?.createdAt ?? "")).toBeGreaterThanOrEqual(desde);
      expect(Date.parse(entrada?.createdAt ?? "")).toBeLessThanOrEqual(hasta);
    });

    it("editar un perfil deja su entrada", async () => {
      const dueno = await crearAdministradorAxs();
      const perfil = await perfilDeClienta(["fotos.ver"]);
      const nombre = nombreNuevo();

      const respuesta = await pedir("PATCH", `/api/perfiles/${perfil.id}`, {
        como: dueno,
        json: { nombre, permisos: ["fotos.subir"] },
      });

      expect(respuesta.status).toBe(200);
      const editadas = await entradasDe({ and: [{ perfil: { equals: perfil.id } }, { accion: { equals: "perfilEditado" } }] });
      expect(editadas).toHaveLength(1);
      expect(editadas[0]).toMatchObject({
        autor: dueno.id,
        correoDelAutor: dueno.email,
        nombreDelPerfil: nombre,
        antes: { nombre: perfil.nombre, tipo: "clienta", permisos: ["fotos.ver"] },
        despues: { nombre, tipo: "clienta", permisos: ["fotos.subir", "fotos.ver"] },
      });
    });

    it("editar de un perfil lo que no son sus permisos ni su nombre no deja entrada", async () => {
      const dueno = await crearAdministradorAxs();
      const perfil = await perfilDeClienta();

      const respuesta = await pedir("PATCH", `/api/perfiles/${perfil.id}`, { como: dueno, json: { descripcion: "otra" } });

      expect(respuesta.status).toBe(200);
      expect(await entradasDe({ and: [{ perfil: { equals: perfil.id } }, { accion: { equals: "perfilEditado" } }] })).toEqual([]);
    });

    it("borrar un perfil deja su entrada, con quiénes lo tenían", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const perfil = await perfilDeClienta(["fotos.ver", "fotos.subir"]);
      const titular = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });

      const respuesta = await pedir("DELETE", `/api/perfiles/${perfil.id}`, { como: dueno });

      expect(respuesta.status).toBe(200);
      const [entrada, ...otras] = await entradasDe({ nombreDelPerfil: { equals: perfil.nombre } });
      // La de cuando se creó (del sistema) y la del borrado.
      expect(otras.map((otra) => otra.accion)).toEqual(["perfilBorrado"]);
      expect(entrada?.accion).toBe("perfilCreado");
      expect(otras[0]).toMatchObject({
        autor: dueno.id,
        correoDelAutor: dueno.email,
        antes: {
          nombre: perfil.nombre,
          tipo: "clienta",
          permisos: ["fotos.subir", "fotos.ver"],
          // El borrado se lleva los vínculos con las personas sin pasar por los hooks de `usuarios`:
          // quiénes lo tenían se guarda acá, antes de que desaparezcan.
          personas: [{ id: titular.id, correo: titular.email }],
        },
        despues: null,
      });
    });

    it("borrar un perfil deja su nombre en la entrada", async () => {
      const dueno = await crearAdministradorAxs();
      const perfil = await perfilDeClienta();

      const respuesta = await pedir("DELETE", `/api/perfiles/${perfil.id}`, { como: dueno });

      expect(respuesta.status).toBe(200);
      const [borrado] = await entradasDe({
        and: [{ nombreDelPerfil: { equals: perfil.nombre } }, { accion: { equals: "perfilBorrado" } }],
      });
      expect(borrado).toBeDefined();
      // La fila ya no existe: la relación queda vacía y el nombre, como texto, lo nombra.
      expect(borrado?.perfil ?? null).toBeNull();
      expect(borrado?.nombreDelPerfil).toBe(perfil.nombre);
      expect(borrado?.antes).toMatchObject({ personas: [] });
    });

    it("un borrado en lote anota cada perfil con sus propios titulares", async () => {
      const clienta = await crearClienta({ maximoDePersonas: 5 });
      const [uno, otro] = [await perfilDeClienta(), await perfilDeClienta()];
      const [titularDeUno, titularDeOtro] = [
        await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [uno] }),
        await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [otro] }),
      ];
      const dueno = await crearAdministradorAxs();

      await payload.delete({ collection: "perfiles", where: { id: { in: [uno.id, otro.id] } }, ...sinReglas(dueno) });

      for (const [perfil, titular] of [[uno, titularDeUno], [otro, titularDeOtro]] as const) {
        const borrados = await entradasDe({
          and: [{ nombreDelPerfil: { equals: perfil.nombre } }, { accion: { equals: "perfilBorrado" } }],
        });
        expect(borrados).toHaveLength(1);
        expect(borrados[0]?.antes).toMatchObject({ personas: [{ id: titular.id, correo: titular.email }] });
      }
    });
  });

  describe("personas", () => {
    it("cambiar los perfiles de una persona deja su entrada, con los ids de antes y de después", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const [a, b] = [await perfilDeClienta(), await perfilDeClienta()];
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [a] });

      const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, { como: dueno, json: { perfiles: [b.id] } });

      expect(respuesta.status).toBe(200);
      const entradas = await entradasDeLaPersona(persona, "perfilesDePersona");
      // La primera es la del alta, que hizo el sistema; la última, este cambio.
      expect(entradas).toHaveLength(2);
      expect(entradas.at(-1)).toMatchObject({
        autor: dueno.id,
        correoDelAutor: dueno.email,
        correoDeLaPersona: persona.email,
        persona: persona.id,
        antes: { perfiles: [a.id] },
        despues: { perfiles: [b.id] },
      });
      expect(entradas.at(-1)?.porSistema).toBeFalsy();
    });

    it("cambiar el alcance o las clientas de una persona deja su entrada", async () => {
      const dueno = await crearAdministradorAxs();
      const [una, otra] = [await crearClienta(), await crearClienta()];
      const perfil = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] });
      const persona = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [una], perfiles: [perfil] });

      const sumada = await pedir("PATCH", `/api/usuarios/${persona.id}`, {
        como: dueno,
        json: { clientas: [una.id, otra.id] },
      });
      const ampliada = await pedir("PATCH", `/api/usuarios/${persona.id}`, { como: dueno, json: { alcance: "todas" } });

      expect([sumada.status, ampliada.status]).toEqual([200, 200]);
      const entradas = await entradasDeLaPersona(persona, "alcanceDePersona");
      // La del alta, que hizo el sistema, y los dos cambios.
      expect(entradas.map(({ antes, despues }) => [antes, despues])).toEqual([
        [null, { alcance: "asignadas", clientas: [una.id] }],
        [
          { alcance: "asignadas", clientas: [una.id] },
          { alcance: "asignadas", clientas: [una.id, otra.id].sort((x, y) => x - y) },
        ],
        [
          { alcance: "asignadas", clientas: [una.id, otra.id].sort((x, y) => x - y) },
          { alcance: "todas", clientas: [una.id, otra.id].sort((x, y) => x - y) },
        ],
      ]);
      expect(entradas.slice(1).every((entrada) => entrada.autor === dueno.id && !entrada.porSistema)).toBe(true);
    });

    it("el alta de una persona deja la entrada de sus perfiles y la de su alcance", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const perfil = await perfilDeClienta();
      const correo = `alta-registrada-${Date.now()}@prueba.test`;

      const respuesta = await pedir("POST", "/api/usuarios", {
        como: dueno,
        json: {
          email: correo,
          password: "clave-de-prueba-2026",
          tipo: "clienta",
          alcance: "asignadas",
          clientas: [clienta.id],
          perfiles: [perfil.id],
        },
      });

      expect(respuesta.status).toBe(201);
      const { doc } = (await respuesta.json()) as { doc: Usuario };
      const [deLosPerfiles] = await entradasDeLaPersona(doc, "perfilesDePersona");
      const [delAlcance] = await entradasDeLaPersona(doc, "alcanceDePersona");
      expect(deLosPerfiles).toMatchObject({
        autor: dueno.id,
        correoDeLaPersona: correo,
        antes: { perfiles: [] },
        despues: { perfiles: [perfil.id] },
      });
      expect(delAlcance).toMatchObject({
        autor: dueno.id,
        antes: null,
        despues: { alcance: "asignadas", clientas: [clienta.id] },
      });
    });

    it("cambiar solo el correo no deja entrada", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await perfilDeClienta()] });
      const antes = await entradasDeLaPersona(persona);

      const respuesta = await pedir("PATCH", `/api/usuarios/${persona.id}`, {
        como: dueno,
        json: { email: `otro-${Date.now()}@prueba.test` },
      });

      expect(respuesta.status).toBe(200);
      expect(await entradasDeLaPersona(persona)).toEqual(antes);
    });

    it("lo que Payload escribe solo sobre una persona no deja entrada: iniciar sesión y pedir la clave", async () => {
      const clienta = await crearClienta();
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await perfilDeClienta()] });
      const antes = await entradasDeLaPersona(persona);

      await payload.login({ collection: "usuarios", data: { email: persona.email, password: persona.clave } });
      await payload.forgotPassword({ collection: "usuarios", data: { email: persona.email }, disableEmail: true });

      expect(await entradasDeLaPersona(persona)).toEqual(antes);
    });
  });

  describe("quién hizo el cambio", () => {
    it("lo que hace el actor de sistema queda anotado como del sistema", async () => {
      const clienta = await crearClienta();
      const [a, b] = [await perfilDeClienta(), await perfilDeClienta()];
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [a] });

      await payload.update({
        collection: "usuarios",
        id: persona.id,
        data: { perfiles: [b.id] },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });

      const [creado] = await entradasDe({ and: [{ perfil: { equals: a.id } }, { accion: { equals: "perfilCreado" } }] });
      const cambiadas = await entradasDeLaPersona(persona, "perfilesDePersona");
      for (const entrada of [creado, cambiadas.at(-1)]) {
        expect(entrada?.porSistema).toBe(true);
        expect(entrada?.autor ?? null).toBeNull();
        expect(entrada?.correoDelAutor).toBe(ACTOR_DE_SISTEMA.email);
      }
      expect(cambiadas.at(-1)).toMatchObject({ antes: { perfiles: [a.id] }, despues: { perfiles: [b.id] } });
    });

    it("sin ninguna persona que opere, la entrada no tiene autor ni dice que fue el sistema", async () => {
      const clienta = await crearClienta();
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [] });

      await anotarCambio({ payload } as unknown as PayloadRequest, {
        accion: "perfilesDePersona",
        persona: persona.id,
        antes: { perfiles: [] },
        despues: { perfiles: [] },
      });

      const entradas = await entradasDeLaPersona(persona, "perfilesDePersona");
      expect(entradas).toHaveLength(1);
      expect(entradas[0]?.autor ?? null).toBeNull();
      expect(entradas[0]?.porSistema).toBeFalsy();
      expect(entradas[0]?.correoDelAutor ?? null).toBeNull();
      expect(entradas[0]?.correoDeLaPersona).toBe(persona.email);
    });

    it("la entrada sigue diciendo quién y a quién después de borrarlos", async () => {
      const [dueno, otroDueno] = [await crearAdministradorAxs(), await crearAdministradorAxs()];
      const clienta = await crearClienta();
      const [a, b] = [await perfilDeClienta(), await perfilDeClienta()];
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [a] });
      const cambio = await pedir("PATCH", `/api/usuarios/${persona.id}`, { como: dueno, json: { perfiles: [b.id] } });
      expect(cambio.status).toBe(200);

      // El segundo dueño borra a la persona y después al autor (la regla 4 pide que quede otro).
      const sinPersona = await pedir("DELETE", `/api/usuarios/${persona.id}`, { como: otroDueno });
      const sinAutor = await pedir("DELETE", `/api/usuarios/${dueno.id}`, { como: otroDueno });
      expect([sinPersona.status, sinAutor.status]).toEqual([200, 200]);

      const [entrada] = await entradasDe({
        and: [{ correoDeLaPersona: { equals: persona.email } }, { correoDelAutor: { equals: dueno.email } }],
      });
      expect(entrada?.accion).toBe("perfilesDePersona");
      expect(entrada?.autor ?? null).toBeNull();
      expect(entrada?.persona ?? null).toBeNull();
      expect(entrada?.correoDelAutor).toBe(dueno.email);
      expect(entrada?.correoDeLaPersona).toBe(persona.email);
      expect(entrada?.despues).toEqual({ perfiles: [b.id] });
    });
  });

  describe("el cambio y su entrada van juntos", () => {
    it("un cambio rechazado no deja entrada", async () => {
      const clienta = await crearClienta();
      const [a, b] = [await perfilDeClienta(), await perfilDeClienta()];
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [a] });
      const sinPermisos = await crearEditora(clienta);
      const nombre = nombreNuevo();
      const antes = await entradasDeLaPersona(persona);

      await expect(
        payload.update({ collection: "usuarios", id: persona.id, data: { perfiles: [b.id] }, ...sinReglas(sinPermisos) }),
      ).rejects.toThrow();
      await expect(
        payload.create({
          collection: "perfiles",
          data: { nombre, tipo: "clienta", permisos: ["fotos.ver"] },
          ...sinReglas(sinPermisos),
        }),
      ).rejects.toThrow();

      expect(await entradasDeLaPersona(persona)).toEqual(antes);
      expect(await entradasDe({ nombreDelPerfil: { equals: nombre } })).toEqual([]);
    });

    it("una edición en lote que se rechaza al terminar no deja ninguna de sus entradas, y la que se confirma las deja todas", async () => {
      const dueno = await crearAdministradorAxs();
      const origen = await crearClienta({ maximoDePersonas: 5 });
      const [una, otra] = [
        await crearPersona({ tipo: "clienta", clientas: [origen] }),
        await crearPersona({ tipo: "clienta", clientas: [origen] }),
      ];
      // Con un tope de 2 y una dueña ya adentro, sumar a las dos pasa el tope: la comprobación de
      // `afterOperation` deshace el lote, cuando cada persona ya tenía su entrada.
      const llena = await crearClienta({ maximoDePersonas: 2 });
      await crearDuena(llena);
      const where: Where = { id: { in: [una.id, otra.id] } };
      const antes = [await entradasDeLaPersona(una), await entradasDeLaPersona(otra)];

      await expect(
        payload.update({ collection: "usuarios", where, data: { clientas: [llena.id] }, ...sinReglas(dueno) }),
      ).rejects.toThrow();

      expect([await entradasDeLaPersona(una), await entradasDeLaPersona(otra)]).toEqual(antes);

      const conLugar = await crearClienta({ maximoDePersonas: 3 });
      await crearDuena(conLugar);
      const { errors } = await payload.update({
        collection: "usuarios",
        where,
        data: { clientas: [conLugar.id] },
        ...sinReglas(dueno),
      });

      expect(errors).toEqual([]);
      for (const [persona, previas] of [[una, antes[0]], [otra, antes[1]]] as const) {
        const entradas = await entradasDeLaPersona(persona);
        expect(entradas).toHaveLength((previas?.length ?? 0) + 1);
        expect(entradas.at(-1)).toMatchObject({
          accion: "alcanceDePersona",
          autor: dueno.id,
          antes: { alcance: "asignadas", clientas: [origen.id] },
          despues: { alcance: "asignadas", clientas: [conLugar.id] },
        });
      }
    });

    it("una entrada que no se pudo escribir deshace la operación, también en una edición en lote", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const [a, b] = [await perfilDeClienta(), await perfilDeClienta()];
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [a] });
      const original = payload.create.bind(payload);
      vi.spyOn(payload, "create").mockImplementation(async (opciones) => {
        if (opciones.collection === "cambios-de-acceso") throw new Error("falla simulada");
        return original(opciones);
      });

      // En lote, Payload no relanza el error de un documento: lo junta y confirma. Sin la
      // comprobación del final, el cambio quedaría guardado sin su entrada.
      await expect(
        payload.update({
          collection: "usuarios",
          where: { id: { equals: persona.id } },
          data: { perfiles: [b.id] },
          ...sinReglas(dueno),
        }),
      ).rejects.toThrow();
      vi.restoreAllMocks();

      const guardada = await payload.findByID({ collection: "usuarios", id: persona.id, depth: 0, overrideAccess: true });
      expect(guardada.perfiles).toEqual([a.id]);
      expect((await entradasDeLaPersona(persona, "perfilesDePersona")).at(-1)?.despues).toEqual({ perfiles: [a.id] });
    });
  });

  describe("el cambio de un perfil y su entrada van juntos", () => {
    function fallarLasEntradas(): void {
      const original = payload.create.bind(payload);
      vi.spyOn(payload, "create").mockImplementation(async (opciones) => {
        if (opciones.collection === "cambios-de-acceso") throw new Error("falla simulada");
        return original(opciones);
      });
    }

    it("una edición en lote de perfiles cuya entrada no se pudo escribir se deshace", async () => {
      const dueno = await crearAdministradorAxs();
      const perfil = await perfilDeClienta(["fotos.ver"]);
      fallarLasEntradas();

      await expect(
        payload.update({
          collection: "perfiles",
          where: { id: { equals: perfil.id } },
          data: { permisos: ["fotos.subir"] },
          ...sinReglas(dueno),
        }),
      ).rejects.toThrow();
      vi.restoreAllMocks();

      const guardado = await payload.findByID({ collection: "perfiles", id: perfil.id, depth: 0, overrideAccess: true });
      expect(guardado.permisos).toEqual(["fotos.ver"]);
    });

    it("un borrado en lote de perfiles cuya entrada no se pudo escribir se deshace, con los vínculos con sus personas", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const perfil = await perfilDeClienta();
      const titular = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });
      fallarLasEntradas();

      await expect(
        payload.delete({ collection: "perfiles", where: { id: { equals: perfil.id } }, ...sinReglas(dueno) }),
      ).rejects.toThrow();
      vi.restoreAllMocks();

      const guardado = await payload.findByID({ collection: "perfiles", id: perfil.id, depth: 0, overrideAccess: true });
      expect(guardado.id).toBe(perfil.id);
      const persona = await payload.findByID({ collection: "usuarios", id: titular.id, depth: 0, overrideAccess: true });
      expect(persona.perfiles).toEqual([perfil.id]);
    });
  });

  describe("borrar una clienta", () => {
    /** Las entradas de alcance de una persona, de la más vieja a la más nueva. */
    const alcanceDe = (persona: Pick<Usuario, "id">) => entradasDeLaPersona(persona, "alcanceDePersona");

    it("deja una entrada por cada persona que la tenía, con la clienta antes y sin ella después", async () => {
      const dueno = await crearAdministradorAxs();
      const [borrada, otra] = [await crearClienta({ maximoDePersonas: 5 }), await crearClienta()];
      const perfil = await perfilDeClienta();
      const soloEsa = await crearPersona({ tipo: "clienta", clientas: [borrada], perfiles: [perfil] });
      const conOtra = await crearPersona({ tipo: "clienta", clientas: [borrada, otra], perfiles: [perfil] });
      const sinEsa = await crearPersona({ tipo: "clienta", clientas: [otra], perfiles: [perfil] });
      const previas = [(await alcanceDe(soloEsa)).length, (await alcanceDe(conOtra)).length, (await alcanceDe(sinEsa)).length];

      const respuesta = await pedir("DELETE", `/api/clientas/${borrada.id}`, { como: dueno });

      expect(respuesta.status).toBe(200);
      const ids = (...clientas: Array<{ id: number }>) => clientas.map((clienta) => clienta.id).sort((x, y) => x - y);
      const esperadas = [
        [soloEsa, ids(borrada), []],
        [conOtra, ids(borrada, otra), ids(otra)],
      ] as const;
      for (const [persona, antes, despues] of esperadas) {
        const entradas = await alcanceDe(persona);
        expect(entradas, persona.email).toHaveLength(previas[persona === soloEsa ? 0 : 1]! + 1);
        expect(entradas.at(-1)).toMatchObject({
          accion: "alcanceDePersona",
          autor: dueno.id,
          correoDelAutor: dueno.email,
          correoDeLaPersona: persona.email,
          antes: { alcance: "asignadas", clientas: antes },
          despues: { alcance: "asignadas", clientas: despues },
        });
        expect(entradas.at(-1)?.porSistema).toBeFalsy();
      }
      // Quien no la tenía no recibe entrada.
      expect(await alcanceDe(sinEsa)).toHaveLength(previas[2]!);
    });

    it("quien solo tenía esa clienta queda inactiva", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await perfilEditora()] });
      const poblada = async () =>
        personaDesdeUsuarioPoblado(
          comoUsuario(await payload.findByID({ collection: "usuarios", id: persona.id, depth: 1, overrideAccess: true })),
        );
      expect(estaActiva((await poblada())!)).toBe(true);

      await pedir("DELETE", `/api/clientas/${clienta.id}`, { como: dueno });

      expect(estaActiva((await poblada())!)).toBe(false);
      // Y lo que la entrada dice es justo eso: se quedó sin ninguna clienta.
      expect((await alcanceDe(persona)).at(-1)?.despues).toEqual({ alcance: "asignadas", clientas: [] });
    });

    it("un borrado en lote de dos clientas anota las de las dos", async () => {
      const dueno = await crearAdministradorAxs();
      const [una, otra] = [await crearClienta(), await crearClienta()];
      const deUna = await crearPersona({ tipo: "clienta", clientas: [una] });
      const deOtra = await crearPersona({ tipo: "clienta", clientas: [otra] });

      const { errors } = await payload.delete({
        collection: "clientas",
        where: { id: { in: [una.id, otra.id] } },
        ...sinReglas(dueno),
      });

      expect(errors).toEqual([]);
      for (const [persona, clienta] of [[deUna, una], [deOtra, otra]] as const) {
        expect((await alcanceDe(persona)).at(-1)).toMatchObject({
          autor: dueno.id,
          antes: { clientas: [clienta.id] },
          despues: { clientas: [] },
        });
      }
    });

    it("lo que hace el actor de sistema queda anotado como del sistema", async () => {
      const clienta = await crearClienta();
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta] });

      await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

      const entrada = (await alcanceDe(persona)).at(-1);
      expect(entrada).toMatchObject({ porSistema: true, correoDelAutor: ACTOR_DE_SISTEMA.email, despues: { clientas: [] } });
      expect(entrada?.autor ?? null).toBeNull();
    });

    it("una clienta que nadie tiene se borra sin entrada", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const antes = (await entradasDe({ accion: { equals: "alcanceDePersona" } })).length;

      const respuesta = await pedir("DELETE", `/api/clientas/${clienta.id}`, { como: dueno });

      expect(respuesta.status).toBe(200);
      expect(await entradasDe({ accion: { equals: "alcanceDePersona" } })).toHaveLength(antes);
    });

    it("una entrada que no se pudo escribir deja la clienta y sus vínculos en su lugar", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta] });
      const original = payload.create.bind(payload);
      vi.spyOn(payload, "create").mockImplementation(async (opciones) => {
        if (opciones.collection === "cambios-de-acceso") throw new Error("falla simulada");
        return original(opciones);
      });

      await expect(
        payload.delete({ collection: "clientas", where: { id: { equals: clienta.id } }, ...sinReglas(dueno) }),
      ).rejects.toThrow();
      vi.restoreAllMocks();

      const guardada = await payload.findByID({ collection: "clientas", id: clienta.id, depth: 0, overrideAccess: true });
      expect(guardada.id).toBe(clienta.id);
      const titular = await payload.findByID({ collection: "usuarios", id: persona.id, depth: 0, overrideAccess: true });
      expect(titular.clientas).toEqual([clienta.id]);
    });
  });

  describe("solo el sistema escribe una entrada", () => {
    const entradaFalsa = (correo: string) => ({ accion: "perfilCreado" as const, correoDelAutor: correo });

    it("la API local sin reglas, con una persona como usuario, no crea nada", async () => {
      const dueno = await crearAdministradorAxs();
      const correo = `forjada-${Date.now()}@prueba.test`;

      await debeRechazar(
        payload.create({ collection: "cambios-de-acceso", data: entradaFalsa(correo), ...sinReglas(dueno) }),
        MENSAJE_SOLO_EL_SISTEMA,
      );

      expect(await entradasConElCorreo(correo)).toBe(0);
    });

    it("la API local sin reglas y sin ninguna persona no crea nada", async () => {
      const correo = `forjada-sin-persona-${Date.now()}@prueba.test`;

      await debeRechazar(
        payload.create({ collection: "cambios-de-acceso", data: entradaFalsa(correo), overrideAccess: true }),
        MENSAJE_SOLO_EL_SISTEMA,
      );

      expect(await entradasConElCorreo(correo)).toBe(0);
    });

    it("el actor de sistema sí crea, y es lo que usa el registro: las entradas de los hooks se siguen escribiendo", async () => {
      const correo = `del-sistema-${Date.now()}@prueba.test`;

      await payload.create({
        collection: "cambios-de-acceso",
        data: entradaFalsa(correo),
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });

      expect(await entradasConElCorreo(correo)).toBe(1);
    });
  });

  describe("nadie edita ni borra una entrada", () => {
    async function unaEntrada(): Promise<{ dueno: UsuarioDeTest; entrada: Entrada }> {
      const dueno = await crearAdministradorAxs();
      const perfil = await perfilDeClienta();
      const [entrada] = await entradasDe({ perfil: { equals: perfil.id } });
      if (!entrada) throw new Error("El alta del perfil no dejó su entrada");
      return { dueno, entrada };
    }

    async function sigueIgual(entrada: Entrada): Promise<void> {
      const [actual] = await entradasDe({ id: { equals: entrada.id } });
      expect(actual).toEqual(entrada);
    }

    it("ni por la API ni con la API local sin reglas", async () => {
      const { dueno, entrada } = await unaEntrada();

      const editada = await pedir("PATCH", `/api/cambios-de-acceso/${entrada.id}`, {
        como: dueno,
        json: { nombreDelPerfil: "falso" },
      });
      const borrada = await pedir("DELETE", `/api/cambios-de-acceso/${entrada.id}`, { como: dueno });
      expect([editada.status, borrada.status]).toEqual([403, 403]);

      await debeRechazar(
        payload.update({
          collection: "cambios-de-acceso",
          id: entrada.id,
          data: { nombreDelPerfil: "falso" },
          ...sinReglas(dueno),
        }),
        MENSAJE_DEL_REGISTRO,
      );
      await debeRechazar(
        payload.delete({ collection: "cambios-de-acceso", id: entrada.id, ...sinReglas(dueno) }),
        MENSAJE_DEL_REGISTRO,
      );
      await sigueIgual(entrada);
    });

    it("tampoco el actor de sistema ni una edición o un borrado en lote", async () => {
      const { entrada } = await unaEntrada();

      await debeRechazar(
        payload.update({
          collection: "cambios-de-acceso",
          id: entrada.id,
          data: { porSistema: true },
          overrideAccess: true,
          user: ACTOR_DE_SISTEMA,
        }),
        MENSAJE_DEL_REGISTRO,
      );
      await debeRechazar(
        payload.delete({ collection: "cambios-de-acceso", id: entrada.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
        MENSAJE_DEL_REGISTRO,
      );
      // En lote Payload junta el error de cada documento en lugar de lanzarlo: no se hizo nada.
      const editadas = await payload.update({
        collection: "cambios-de-acceso",
        where: { id: { equals: entrada.id } },
        data: { porSistema: true },
        overrideAccess: true,
      });
      const borradas = await payload.delete({
        collection: "cambios-de-acceso",
        where: { id: { equals: entrada.id } },
        overrideAccess: true,
      });
      expect([editadas.docs, borradas.docs]).toEqual([[], []]);
      expect([editadas.errors.length, borradas.errors.length]).toEqual([1, 1]);
      await sigueIgual(entrada);
    });

    it("la regla de acceso de la colección lo cierra por sí sola", async () => {
      const acceso = CambiosDeAcceso.access as Record<string, Access>;
      const req = { user: undefined, payload } as unknown as PayloadRequest;
      for (const accion of ["create", "update", "delete"]) {
        expect(await acceso[accion]?.({ req }), accion).toBe(false);
      }
    });

    it("nadie crea entradas por la API", async () => {
      const dueno = await crearAdministradorAxs();
      const correo = `falso-${Date.now()}@prueba.test`;

      const respuesta = await pedir("POST", "/api/cambios-de-acceso", {
        como: dueno,
        json: { accion: "perfilCreado", correoDelAutor: correo },
      });

      expect(respuesta.status).toBe(403);
      expect(await entradasConElCorreo(correo)).toBe(0);
    });
  });

  describe("quién lo ve", () => {
    it("el menú oculta el Registro a quien no tiene registro.ver", async () => {
      const hidden = CambiosDeAcceso.admin?.hidden;
      if (typeof hidden !== "function") throw new Error("admin.hidden tiene que ser una función");
      const oculta = hidden as (args: { user: unknown }) => boolean;
      const con = await crearPerfil({ tipo: "axs", permisos: ["registro.ver"] });
      const sin = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] });
      const poblada = async (perfil: Perfil) => {
        const persona = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
        return comoUsuario(await payload.findByID({ collection: "usuarios", id: persona.id, depth: 1, overrideAccess: true }));
      };

      expect(oculta({ user: await poblada(con) })).toBe(false);
      expect(oculta({ user: await poblada(sin) })).toBe(true);
      expect(oculta({ user: undefined })).toBe(true);
    });

    it("lo lee solo quien tiene registro.ver con todas las clientas: con una lista no", async () => {
      const perfil = await crearPerfil({ tipo: "axs", permisos: ["registro.ver"] });
      const clienta = await crearClienta();
      const deTodas = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
      const deUnaLista = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clienta], perfiles: [perfil] });

      const con = await pedir("GET", "/api/cambios-de-acceso?limit=1", { como: deTodas });
      const sin = await pedir("GET", "/api/cambios-de-acceso?limit=1", { como: deUnaLista });

      // La razón con la que `reglas-de-aislamiento.test.ts` lista esta colección sin datos de una clienta.
      expect([con.status, sin.status]).toEqual([200, 403]);
    });
  });

  describe("la petición derivada del sistema", () => {
    it("escribe como el sistema y deja la sesión de quien llama como estaba", async () => {
      const dueno = await crearAdministradorAxs();
      const clienta = await crearClienta();
      const [a, b] = [await perfilDeClienta(), await perfilDeClienta()];
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [a] });
      const usuario = comoUsuario(dueno);
      const req = { user: usuario, payload } as unknown as PayloadRequest;

      // El cambio pasa por los hooks con esa petición; el registro se escribe con la derivada.
      await payload.update({ collection: "usuarios", id: persona.id, data: { perfiles: [b.id] }, overrideAccess: true, req });

      expect(req.user).toBe(usuario);
      const entrada = (await entradasDeLaPersona(persona, "perfilesDePersona")).at(-1);
      // La entrada es de quien operaba, no del sistema: el actor de sistema solo escribió la fila.
      expect(entrada).toMatchObject({ autor: dueno.id, despues: { perfiles: [b.id] } });
      expect(entrada?.porSistema).toBeFalsy();
    });

    it("lleva al sistema como usuario y comparte lo demás con la original", async () => {
      const dueno = await crearAdministradorAxs();
      const req = { user: comoUsuario(dueno), payload } as unknown as PayloadRequest;

      const derivada = peticionComoSistema(req);

      expect(derivada.user).toBe(ACTOR_DE_SISTEMA);
      expect(req.user).not.toBe(ACTOR_DE_SISTEMA);
      (derivada as unknown as Record<string, unknown>)["marca"] = "compartida";
      expect((req as unknown as Record<string, unknown>)["marca"]).toBe("compartida");
    });

    it("la escritura interna no cambia lo que la API local le asigna a la petición de quien llama", async () => {
      const dueno = await crearAdministradorAxs();
      const contexto = { marca: "de la petición" };
      const usuario = comoUsuario(dueno);
      const req = { user: usuario, payload, context: contexto } as unknown as PayloadRequest;

      await payload.create({
        collection: "cambios-de-acceso",
        data: { accion: "perfilCreado", correoDelAutor: `intacta-${Date.now()}@prueba.test` },
        overrideAccess: true,
        req: peticionComoSistema(req),
      });

      // `createLocalReq` reemplaza el contexto por una copia y pone `file` en la petición que recibe.
      expect(req.user).toBe(usuario);
      expect(req.context).toBe(contexto);
      expect("file" in req).toBe(false);
    });

    it("se une a la transacción de quien llama: si se deshace, la escritura también", async () => {
      const dueno = await crearAdministradorAxs();
      const escribir = async (correo: string, cerrar: "confirmar" | "deshacer") => {
        const req = { user: comoUsuario(dueno), payload } as unknown as PayloadRequest;
        const transaccion = await payload.db.beginTransaction();
        if (transaccion === null) throw new Error("El adaptador no abrió una transacción");
        req.transactionID = transaccion;
        await payload.create({
          collection: "cambios-de-acceso",
          data: { accion: "perfilCreado", correoDelAutor: correo },
          overrideAccess: true,
          req: peticionComoSistema(req),
        });
        if (cerrar === "deshacer") await payload.db.rollbackTransaction(transaccion);
        else await payload.db.commitTransaction(transaccion);
      };
      const deshecha = `deshecha-${Date.now()}@prueba.test`;
      const confirmada = `confirmada-${Date.now()}@prueba.test`;

      await escribir(deshecha, "deshacer");
      await escribir(confirmada, "confirmar");

      expect(await entradasConElCorreo(deshecha)).toBe(0);
      expect(await entradasConElCorreo(confirmada)).toBe(1);
    });
  });
});
