import { sql } from "@payloadcms/db-postgres";
import { ValidationError } from "payload";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/permisos/catalogo";
import {
  accesoDe,
  crearAdministradorAxs,
  crearClienta,
  crearEditora,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  perfilEditora,
} from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Los campos del modelo nuevo que suma el movimiento "expandir". `maximoDePersonas` lo escribe Axs
 * desde la tarea 3; `tipo`, `alcance` y `clientas` los fija al crear quien puede crear personas
 * desde la tarea 5; desde la tarea 7 el alcance y las clientas los cambia quien edita personas, los
 * perfiles los da quien los asigna, y el tipo no lo cambia nadie (lo que cada uno puede dar está en
 * asignaciones.test.ts). Se comprueba lo que queda guardado, no lo que responde la API.
 */

const MENSAJE_ENTERO = "Tiene que ser un número entero de personas.";

/** Los mensajes de cada campo inválido de un `ValidationError`. */
function mensajesDe(error: unknown): string[] {
  const { errors } = (error as ValidationError).data;
  return errors.map((campo) => campo.message);
}

describe("campos del modelo nuevo, antes de que decidan algo", () => {
  describe("maximoDePersonas de la clienta", () => {
    it("una clienta que se crea sin ese dato queda con 1", async () => {
      const administradora = await crearAdministradorAxs();
      const slug = `campos-sin-maximo-${Date.now()}`;

      const respuesta = await pedir("POST", "/api/clientas", {
        como: administradora,
        json: { nombre: "Sin máximo", slug },
      });

      expect(respuesta.status).toBe(201);
      const payload = await obtenerPayloadDeTest();
      const { docs } = await payload.find({
        collection: "clientas",
        where: { slug: { equals: slug } },
        overrideAccess: true,
      });
      expect(docs.map((clienta) => clienta.maximoDePersonas)).toEqual([1]);
    });

    // Desde la tarea 3 del plan lo escribe quien crea o edita clientas (el dueño de Axs). Quien no
    // puede está en persona.test.ts.
    it("por HTTP, Axs lo fija al crear y lo cambia al editar", async () => {
      const administradora = await crearAdministradorAxs();
      const slug = `campos-con-maximo-${Date.now()}`;

      const alta = await pedir("POST", "/api/clientas", {
        como: administradora,
        json: { nombre: "Con máximo", slug, maximoDePersonas: 9 },
      });
      expect(alta.status).toBe(201);
      const payload = await obtenerPayloadDeTest();
      const { docs } = await payload.find({
        collection: "clientas",
        where: { slug: { equals: slug } },
        overrideAccess: true,
      });
      expect(docs.map((clienta) => clienta.maximoDePersonas)).toEqual([9]);

      const edicion = await pedir("PATCH", `/api/clientas/${docs[0]!.id}`, {
        como: administradora,
        json: { maximoDePersonas: 4 },
      });
      expect(edicion.status).toBe(200);
      const despues = await payload.findByID({
        collection: "clientas",
        id: docs[0]!.id,
        overrideAccess: true,
      });
      expect(despues.maximoDePersonas).toBe(4);
    });
  });

  describe("maximoDePersonas es una cantidad de personas", () => {
    it("rechaza un número con decimales, al crear y al editar", async () => {
      const payload = await obtenerPayloadDeTest();
      const slug = `campos-decimales-${Date.now()}`;

      const alta = await payload
        .create({
          collection: "clientas",
          data: { nombre: "Con decimales", slug, maximoDePersonas: 1.5 },
          overrideAccess: true,
        })
        .catch((error: unknown) => error);
      expect(alta).toBeInstanceOf(ValidationError);
      expect(mensajesDe(alta)).toEqual([MENSAJE_ENTERO]);

      const clienta = await crearClienta();
      const edicion = await payload
        .update({
          collection: "clientas",
          id: clienta.id,
          data: { maximoDePersonas: 2.5 },
          overrideAccess: true,
        })
        .catch((error: unknown) => error);
      expect(edicion).toBeInstanceOf(ValidationError);
      expect(mensajesDe(edicion)).toEqual([MENSAJE_ENTERO]);
      const intacta = await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true });
      expect(intacta.maximoDePersonas).toBe(1);
    });

    it("acepta un número entero", async () => {
      const payload = await obtenerPayloadDeTest();
      const clienta = await crearClienta();

      const editada = await payload.update({
        collection: "clientas",
        id: clienta.id,
        data: { maximoDePersonas: 3 },
        overrideAccess: true,
      });

      expect(editada.maximoDePersonas).toBe(3);
    });
  });

  describe("permisos de los perfiles", () => {
    it("las opciones del campo y los valores del tipo enumerado de la base son las claves del catálogo", async () => {
      const payload = await obtenerPayloadDeTest();
      const { rows } = await payload.db.drizzle.execute(
        sql`SELECT unnest(enum_range(NULL::enum_perfiles_permisos))::text AS clave`,
      );
      const delEnum = rows.map((fila) => String(fila["clave"])).sort();
      const campo = payload.collections["perfiles"].config.fields.find(
        (campoDelPerfil) => "name" in campoDelPerfil && campoDelPerfil.name === "permisos",
      );
      const delCampo =
        campo?.type === "select"
          ? campo.options.map((opcion) => (typeof opcion === "string" ? opcion : opcion.value)).sort()
          : [];

      expect(delEnum).toEqual(CATALOGO.claves().sort());
      expect(delCampo).toEqual(CATALOGO.claves().sort());
    });
  });

  describe("tipo, perfiles, alcance y clientas de la persona", () => {

    it("una persona que se crea sin esos datos queda como de clienta, con sus clientas y perfiles vacíos", async () => {
      const administradora = await crearAdministradorAxs();
      const correo = `campos-sin-acceso-${Date.now()}@prueba.test`;

      const respuesta = await pedir("POST", "/api/usuarios", {
        como: administradora,
        json: { email: correo, password: "clave-de-prueba-2026" },
      });

      expect(respuesta.status).toBe(201);
      const payload = await obtenerPayloadDeTest();
      const { docs } = await payload.find({
        collection: "usuarios",
        where: { email: { equals: correo } },
        depth: 0,
        overrideAccess: true,
      });
      expect(docs.map(accesoDe)).toEqual([
        { tipo: "clienta", alcance: "asignadas", perfiles: [], clientas: [] },
      ]);
    });

    // Desde la tarea 7 los perfiles se dan al crear: antes ninguna petición los escribía.
    it("al crear, quien puede crear personas fija el tipo, el alcance y las clientas, y quien asigna perfiles los perfiles", async () => {
      const administradora = await crearAdministradorAxs();
      const correo = `campos-con-acceso-${Date.now()}@prueba.test`;
      const pedido = {
        tipo: "axs",
        alcance: "todas",
        perfiles: [(await crearPerfil({ tipo: "axs", permisos: ["fotos.ver"] })).id],
        clientas: [(await crearClienta()).id],
      };

      const respuesta = await pedir("POST", "/api/usuarios", {
        como: administradora,
        json: { email: correo, password: "clave-de-prueba-2026", ...pedido },
      });

      expect(respuesta.status).toBe(201);
      const payload = await obtenerPayloadDeTest();
      const { docs } = await payload.find({
        collection: "usuarios",
        where: { email: { equals: correo } },
        depth: 0,
        overrideAccess: true,
      });
      expect(docs.map(accesoDe)).toEqual([pedido]);
    });

    it("al crear, quien no asigna perfiles no los da: el campo se descarta", async () => {
      const creadora = await crearPersona({
        tipo: "axs",
        alcance: "todas",
        perfiles: [await crearPerfil({ tipo: "axs", permisos: ["personas.crear"] })],
      });
      const correo = `campos-sin-asignar-${Date.now()}@prueba.test`;
      const clientas = [(await crearClienta()).id];

      const respuesta = await pedir("POST", "/api/usuarios", {
        como: creadora,
        json: {
          email: correo,
          password: "clave-de-prueba-2026",
          tipo: "clienta",
          alcance: "asignadas",
          perfiles: [(await perfilEditora()).id],
          clientas,
        },
      });

      expect(respuesta.status).toBe(201);
      const payload = await obtenerPayloadDeTest();
      const { docs } = await payload.find({
        collection: "usuarios",
        where: { email: { equals: correo } },
        depth: 0,
        overrideAccess: true,
      });
      expect(docs.map(accesoDe)).toEqual([{ tipo: "clienta", alcance: "asignadas", perfiles: [], clientas }]);
    });

    // Hasta la tarea 7 ninguna petición cambiaba tampoco el alcance, las clientas ni los perfiles.
    it("ninguna petición cambia el tipo al editar", async () => {
      const administradora = await crearAdministradorAxs();
      const editora = await crearEditora(await crearClienta());
      const antes = accesoDe(editora);

      const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
        como: administradora,
        json: { tipo: "axs" },
      });

      expect(respuesta.status).toBe(200);
      const payload = await obtenerPayloadDeTest();
      const despues = await payload.findByID({
        collection: "usuarios",
        id: editora.id,
        depth: 0,
        overrideAccess: true,
      });
      expect(accesoDe(despues)).toEqual(antes);
    });
  });
});
