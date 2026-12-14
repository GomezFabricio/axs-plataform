import { describe, expect, it } from "vitest";
import {
  accesoDe,
  crearAdministradorAxs,
  crearClienta,
  crearEditora,
  obtenerPayloadDeTest,
  perfilEditora,
} from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Los campos del modelo nuevo que suma el movimiento "expandir": todavía no deciden nada y no
 * los escribe ninguna petición. Se comprueba lo que queda guardado, no lo que responde la API.
 */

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

    it("ninguna petición lo cambia, ni al crear ni al editar", async () => {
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
      expect(docs.map((clienta) => clienta.maximoDePersonas)).toEqual([1]);

      const edicion = await pedir("PATCH", `/api/clientas/${docs[0]!.id}`, {
        como: administradora,
        json: { maximoDePersonas: 9 },
      });
      expect(edicion.status).toBe(200);
      const despues = await payload.findByID({
        collection: "clientas",
        id: docs[0]!.id,
        overrideAccess: true,
      });
      expect(despues.maximoDePersonas).toBe(1);
    });
  });

  describe("tipo, perfiles, alcance y clientas de la persona", () => {
    const PEDIDO_DE_ACCESO_TOTAL = async () => ({
      tipo: "axs",
      alcance: "todas",
      perfiles: [(await perfilEditora()).id],
      clientas: [(await crearClienta()).id],
    });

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

    it("ninguna petición los escribe al crear", async () => {
      const administradora = await crearAdministradorAxs();
      const correo = `campos-con-acceso-${Date.now()}@prueba.test`;

      const respuesta = await pedir("POST", "/api/usuarios", {
        como: administradora,
        json: { email: correo, password: "clave-de-prueba-2026", ...(await PEDIDO_DE_ACCESO_TOTAL()) },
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

    it("ninguna petición los cambia al editar", async () => {
      const administradora = await crearAdministradorAxs();
      const editora = await crearEditora(await crearClienta());
      const antes = accesoDe(editora);

      const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
        como: administradora,
        json: await PEDIDO_DE_ACCESO_TOTAL(),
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
