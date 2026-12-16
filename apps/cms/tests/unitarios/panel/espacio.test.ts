import { describe, expect, it } from "vitest";
import { elegirEspacio, leerEspacio } from "@/panel/eleccionDelEspacio";
import type { Espacio } from "@/panel/eleccionDelEspacio";
import type { Persona, TipoDePersona } from "@/permisos/tipos";

/**
 * El espacio en que está una persona (DP13), decidido sin ir a la base: la forma de la preferencia
 * guardada y qué espacios le corresponden. Las personas se arman acá con un perfil de `fotos.ver`;
 * el espacio no mira permisos, solo el tipo, el alcance y las clientas.
 */

const AXS: Espacio = { tipo: "axs" };

function enLaClienta(clienta: number): Espacio {
  return { tipo: "clienta", clienta };
}

function persona(tipo: TipoDePersona, sobre: Partial<Persona> = {}): Persona {
  return {
    id: 1,
    tipo,
    alcance: "asignadas",
    clientas: [],
    perfiles: [{ id: null, tipo, clave: null, permisos: ["fotos.ver"] }],
    ...sobre,
  };
}

/** Las clientas que existen en la base, en el orden en que llegarían. */
const EXISTENTES = [3, 5, 8, 13] as const;

describe("leerEspacio", () => {
  it("acepta el espacio Axs", () => {
    expect(leerEspacio({ tipo: "axs" })).toEqual(AXS);
  });

  it("acepta el espacio de una clienta con su id", () => {
    expect(leerEspacio({ tipo: "clienta", clienta: 3 })).toEqual(enLaClienta(3));
  });

  it.each([
    ["un texto", "sabrina"],
    ["una clienta con el id como texto", { tipo: "clienta", clienta: "3" }],
    ["una clienta con id 0", { tipo: "clienta", clienta: 0 }],
    ["una clienta con id negativo", { tipo: "clienta", clienta: -2 }],
    ["una clienta con id fraccionario", { tipo: "clienta", clienta: 1.5 }],
    ["una clienta sin id", { tipo: "clienta" }],
    ["un tipo que no existe", { tipo: "otro" }],
    ["un tipo que no existe con una clienta", { tipo: "otro", clienta: 3 }],
    ["null", null],
    ["un número", 7],
  ])("da null para %s", (_caso, valor) => {
    expect(leerEspacio(valor)).toBeNull();
  });
});

describe("elegirEspacio", () => {
  it("una persona de clienta sin preferencia está en su clienta de menor id", () => {
    const ella = persona("clienta", { clientas: [8, 5] });
    expect(elegirEspacio(ella, null, EXISTENTES)).toEqual(enLaClienta(5));
  });

  it("una persona de clienta que eligió una de sus clientas está en esa", () => {
    const ella = persona("clienta", { clientas: [5, 8] });
    expect(elegirEspacio(ella, enLaClienta(8), EXISTENTES)).toEqual(enLaClienta(8));
  });

  it("una clienta elegida fuera del alcance se ignora y queda el primer espacio", () => {
    const ella = persona("clienta", { clientas: [5, 8] });
    expect(elegirEspacio(ella, enLaClienta(13), EXISTENTES)).toEqual(enLaClienta(5));
  });

  it("una persona de clienta no puede estar en el espacio Axs", () => {
    const ella = persona("clienta", { clientas: [5] });
    expect(elegirEspacio(ella, AXS, EXISTENTES)).toEqual(enLaClienta(5));
  });

  it("una persona de clienta solo está en clientas que existen", () => {
    const ella = persona("clienta", { clientas: [2, 8] });
    expect(elegirEspacio(ella, enLaClienta(2), EXISTENTES)).toEqual(enLaClienta(8));
    expect(elegirEspacio(persona("clienta", { clientas: [2] }), null, EXISTENTES)).toBeNull();
  });

  it("una persona de Axs sin preferencia está en el espacio Axs", () => {
    const el = persona("axs", { alcance: "todas" });
    expect(elegirEspacio(el, null, EXISTENTES)).toEqual(AXS);
  });

  it("una persona de Axs con todas puede estar en cualquier clienta que exista, y no en una que no existe", () => {
    const el = persona("axs", { alcance: "todas" });
    for (const clienta of EXISTENTES) {
      expect(elegirEspacio(el, enLaClienta(clienta), EXISTENTES)).toEqual(enLaClienta(clienta));
    }
    expect(elegirEspacio(el, enLaClienta(4), EXISTENTES)).toEqual(AXS);
  });

  it("una persona de Axs con alcance asignadas solo puede estar en Axs y en sus clientas", () => {
    const el = persona("axs", { alcance: "asignadas", clientas: [5] });
    expect(elegirEspacio(el, AXS, EXISTENTES)).toEqual(AXS);
    expect(elegirEspacio(el, enLaClienta(5), EXISTENTES)).toEqual(enLaClienta(5));
    expect(elegirEspacio(el, enLaClienta(8), EXISTENTES)).toEqual(AXS);
  });

  it("una persona inactiva no tiene espacio", () => {
    const sinPerfiles = { perfiles: [] };
    expect(elegirEspacio(persona("axs", { alcance: "todas", ...sinPerfiles }), AXS, EXISTENTES)).toBeNull();
    expect(elegirEspacio(persona("clienta", { clientas: [5], ...sinPerfiles }), enLaClienta(5), EXISTENTES)).toBeNull();
    expect(elegirEspacio(persona("axs", { alcance: "asignadas", clientas: [] }), AXS, EXISTENTES)).toBeNull();
  });
});
