import configPromise from "@payload-config";
import { GRAPHQL_POST } from "@payloadcms/next/routes";
import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it } from "vitest";
import { crearAdministradorAxs, crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { iniciarSesion, pedir } from "../soporte/http";

/**
 * GraphQL está apagado (`graphQL: { disable: true }`). El CMS no monta su ruta, pero la plantilla de Payload la trae y
 * sumarla abriría un camino que las reglas no esperan: restaurar como borrador por GraphQL pasa `draft` como argumento y
 * `soloAxsCambiaMoldeYClienta` lo lee de `req.query` (D66). Apagado, la ruta de Payload responde 404 sin datos aunque
 * alguien la sume, y la API REST no la atiende.
 */

const CONSULTA = JSON.stringify({ query: "{ Sitios { docs { id nombre } } }" });

let axs: UsuarioDeTest;

beforeAll(async () => {
  await obtenerPayloadDeTest();
  axs = await crearAdministradorAxs();
  await crearSitio(await crearClienta({ nombre: "Cliente de GraphQL" }));
});

describe("GraphQL", () => {
  it("está apagado en la configuración", async () => {
    expect((await configPromise).graphQL.disable).toBe(true);
  });

  it("la ruta de GraphQL de Payload, si alguien la suma, responde 404 sin datos, aun con la sesión de Axs", async () => {
    const respuesta = await GRAPHQL_POST(configPromise)(
      new NextRequest("http://localhost:3001/api/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `JWT ${await iniciarSesion(axs)}` },
        body: CONSULTA,
      }),
    );

    expect(respuesta.status).toBe(404);
    expect(await respuesta.text()).not.toContain("Sitios");
  });

  it("/api/graphql no responde datos por la API REST", async () => {
    const respuesta = await pedir("POST", "/api/graphql", { como: axs, texto: CONSULTA, cabeceras: { "Content-Type": "application/json" } });

    expect(respuesta.status).toBeGreaterThanOrEqual(400);
    expect(await respuesta.text()).not.toContain('"data"');
  });
});
