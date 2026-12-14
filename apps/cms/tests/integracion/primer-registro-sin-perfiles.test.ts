import { sql } from "@payloadcms/db-postgres";
import { describe, expect, it } from "vitest";
import type { Usuario } from "@/payload-types";
import { accesoDe, obtenerPayloadDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * El primer usuario de una base sin el perfil dueño de Axs, como queda una base armada por `push`
 * (que nunca corre la migración de datos). Este archivo no crea a nadie antes. La regla 11 no da
 * nada implícito: la persona nace de Axs, con alcance todas y sin perfiles, y no puede nada hasta
 * que se corra `permisos:adoptar`.
 */

describe("primer registro sin el perfil dueño", () => {
  it("sin el perfil dueño, el primer registro no recibe nada implícito", async () => {
    const payload = await obtenerPayloadDeTest();
    expect((await payload.count({ collection: "usuarios", overrideAccess: true })).totalDocs).toBe(0);
    await payload.db.drizzle.execute(sql`DELETE FROM perfiles`);
    const correo = "primera-sin-perfiles@prueba.test";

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
      { tipo: "axs", alcance: "todas", perfiles: [], clientas: [] },
    ]);

    const { token } = (await respuesta.json()) as { token: string };
    const lista = await pedir("GET", "/api/clientas", { cabeceras: { Authorization: `JWT ${token}` } });
    expect(lista.status).toBe(403);
  });
});
