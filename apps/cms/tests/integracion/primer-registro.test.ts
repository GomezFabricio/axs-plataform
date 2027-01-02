import { describe, expect, it } from "vitest";
import { MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import type { Usuario } from "@/payload-types";
import { accesoDe, obtenerPayloadDeTest, perfilDuenoDeAxs } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * El primer usuario de una base vacía (regla 11). Este archivo no crea a nadie antes: su base,
 * clonada de la plantilla migrada, empieza sin personas. `first-register` de Payload crea con
 * `overrideAccess: true`, así que lo que la petición pida para su acceso lo decide el hook del alta.
 */

describe("primer registro", () => {
  it("en una base vacía, el primer registro nace dueño de Axs con alcance todas", async () => {
    const payload = await obtenerPayloadDeTest();
    expect((await payload.count({ collection: "usuarios", overrideAccess: true })).totalDocs).toBe(0);
    const correo = "primera-persona@prueba.test";

    const respuesta = await pedir("POST", "/api/usuarios/first-register", {
      json: { email: correo, password: "clave-de-la-primera-2026", tipo: "clienta", alcance: "asignadas" },
    });

    expect(respuesta.status).toBe(200);
    const { docs } = await payload.find({
      collection: "usuarios",
      where: { email: { equals: correo } },
      depth: 0,
      overrideAccess: true,
    });
    expect(docs.map((doc: Usuario) => accesoDe(doc))).toEqual([
      { tipo: "axs", alcance: "todas", perfiles: [(await perfilDuenoDeAxs()).id], clientas: [] },
    ]);

    const { token } = (await respuesta.json()) as { token: string };
    const alta = await pedir("POST", "/api/clientas", {
      cabeceras: { Authorization: `JWT ${token}` },
      json: { nombre: "Primera clienta", slug: "primera-clienta", maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
    });
    expect(alta.status).toBe(201);
  });

  it("el primer registro deja las entradas de sus perfiles y su alcance, sin autor y sin ser del sistema", async () => {
    const payload = await obtenerPayloadDeTest();
    const correo = "primera-persona@prueba.test";
    const { docs } = await payload.find({
      collection: "usuarios",
      where: { email: { equals: correo } },
      depth: 0,
      overrideAccess: true,
    });
    const persona = docs[0];
    expect(persona, "el test anterior crea a la primera persona").toBeDefined();

    const { docs: entradas } = await payload.find({
      collection: "cambios-de-acceso",
      where: { persona: { equals: persona!.id } },
      sort: "id",
      depth: 0,
      overrideAccess: true,
    });

    expect(entradas.map((entrada) => entrada.accion)).toEqual(["perfilesDePersona", "alcanceDePersona"]);
    expect(entradas[0]).toMatchObject({ antes: null, despues: { perfiles: [(await perfilDuenoDeAxs()).id] } });
    expect(entradas[1]).toMatchObject({ antes: null, despues: { alcance: "todas", clientas: [] } });
    for (const entrada of entradas) {
      expect(entrada.autor ?? null).toBeNull();
      expect(entrada.porSistema).toBeFalsy();
      expect(entrada.correoDelAutor ?? null).toBeNull();
      expect(entrada.correoDeLaPersona).toBe(correo);
    }
  });
});
