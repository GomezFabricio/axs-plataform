import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { puede } from "@/permisos/motor";
import { resolverPersona } from "@/permisos/persona";
import type { Persona } from "@/permisos/tipos";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  peticionDe,
  type UsuarioDeTest,
} from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Los dos permisos de altas con personas de verdad (diseño del alta con vista previa, sección 16): la Titular, la Editora y el Dueño de
 * Axs que arman las fábricas, resueltos como los resuelve cada petición, y lo que guarda un perfil que los lista. Las pruebas sin base
 * están en `tests/unitarios/permisos/altas.test.ts`.
 */

const LOS_DOS = ["altas.ver", "altas.administrar"] as const;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function personaDe(usuario: UsuarioDeTest): Promise<Persona> {
  const persona = await resolverPersona(await peticionDe(usuario));
  if (!persona) throw new Error("La fábrica no devolvió una persona que se pueda resolver");
  return persona;
}

describe("los permisos de altas de las personas que arman las fábricas", () => {
  it("el Dueño de Axs tiene los dos", async () => {
    const dueno = await personaDe(await crearAdministradorAxs());

    for (const clave of LOS_DOS) expect(puede(dueno, clave), clave).toBe(true);
  });

  it("la Titular y la Editora no tienen ninguno", async () => {
    const clienta = await crearClienta();
    const titular = await personaDe(await crearDuena(clienta));
    const editora = await personaDe(await crearEditora(clienta));

    for (const clave of LOS_DOS) {
      expect(puede(titular, clave), clave).toBe(false);
      expect(puede(editora, clave), clave).toBe(false);
    }
  });

  it("una persona de Axs con un perfil que lista altas.ver tiene ese permiso y clientas.ver, y no altas.administrar", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["altas.ver"] });
    const quienMira = await personaDe(await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] }));

    expect(puede(quienMira, "altas.ver")).toBe(true);
    expect(puede(quienMira, "clientas.ver")).toBe(true);
    expect(puede(quienMira, "altas.administrar")).toBe(false);
    expect(puede(quienMira, "clientas.crear")).toBe(false);
  });
});

describe("lo que guarda un perfil con permisos de altas", () => {
  it("altas.administrar sin clientas.crear no se guarda en un perfil: se suman altas.ver, clientas.ver y clientas.crear", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["altas.administrar"] });
    const guardado = await payload.findByID({ collection: "perfiles", id: perfil.id, overrideAccess: true });

    expect(guardado.permisos).toEqual(["altas.administrar", "altas.ver", "clientas.crear", "clientas.ver"]);
  });

  it("un perfil de tipo cliente que lista altas.ver o altas.administrar se rechaza, y no se guarda", async () => {
    const dueno = await crearAdministradorAxs();

    for (const clave of LOS_DOS) {
      const nombre = `Perfil de altas ${clave}`;
      const respuesta = await pedir("POST", "/api/perfiles", { como: dueno, json: { nombre, tipo: "clienta", permisos: [clave] } });

      expect(respuesta.status, clave).toBe(400);
      const cuerpo = (await respuesta.json()) as { errors: Array<{ data?: { errors?: Array<{ message: string }> } }> };
      const mensajes = cuerpo.errors.flatMap((error) => error.data?.errors ?? []).map((error) => error.message);
      expect(mensajes.join(" "), clave).toContain(`nivel cliente: ${clave}`);
      const guardados = await payload.find({ collection: "perfiles", where: { nombre: { equals: nombre } }, overrideAccess: true });
      expect(guardados.totalDocs, clave).toBe(0);
    }
  });
});
