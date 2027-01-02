import { beforeAll, describe, expect, it } from "vitest";
import { puede } from "@/permisos/motor";
import { resolverPersona } from "@/permisos/persona";
import type { Persona } from "@/permisos/tipos";
import { crearAdministradorAxs, crearClienta, crearDuena, crearEditora, obtenerPayloadDeTest, peticionDe, type UsuarioDeTest } from "../soporte/fabricas";

/**
 * Los siete permisos de cobros con personas de verdad (diseño de suscripciones y cobros, sección 16): la Titular, la Editora y
 * el Dueño de Axs que arman las fábricas, resueltos como los resuelve cada petición. Las pruebas sin base están en
 * `tests/unitarios/permisos/cobros.test.ts`.
 */

const DE_NIVEL_CLIENTA = ["cobros.ver", "cobros.pagar", "cobros.darDeBaja"] as const;
const DE_NIVEL_PLATAFORMA = ["cobros.administrar", "cobros.confirmarTransferencias", "precios.editar", "cupones.editar"] as const;

beforeAll(async () => {
  await obtenerPayloadDeTest();
});

async function personaDe(usuario: UsuarioDeTest): Promise<Persona> {
  const persona = await resolverPersona(await peticionDe(usuario));
  if (!persona) throw new Error("La fábrica no devolvió una persona que se pueda resolver");
  return persona;
}

describe("los permisos de cobros de las personas que arman las fábricas", () => {
  it("la Titular tiene los tres de nivel cliente y ninguno de plataforma", async () => {
    const titular = await personaDe(await crearDuena(await crearClienta()));

    for (const clave of DE_NIVEL_CLIENTA) expect(puede(titular, clave), clave).toBe(true);
    for (const clave of DE_NIVEL_PLATAFORMA) expect(puede(titular, clave), clave).toBe(false);
  });

  it("la Editora no tiene ninguno", async () => {
    const editora = await personaDe(await crearEditora(await crearClienta()));

    for (const clave of [...DE_NIVEL_CLIENTA, ...DE_NIVEL_PLATAFORMA]) expect(puede(editora, clave), clave).toBe(false);
  });

  it("el Dueño de Axs tiene los siete", async () => {
    const dueno = await personaDe(await crearAdministradorAxs());

    for (const clave of [...DE_NIVEL_CLIENTA, ...DE_NIVEL_PLATAFORMA]) expect(puede(dueno, clave), clave).toBe(true);
  });
});
