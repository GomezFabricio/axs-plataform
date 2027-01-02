import { describe, expect, it } from "vitest";
import { cuandoFue, fraseDelCambio, iconoDelCambio } from "@/panel/frasesDelRegistro";

/** Las frases del registro de cambios de acceso, como las dice el inicio de Axs. */
describe("fraseDelCambio", () => {
  const entrada = { porSistema: false, autor: "Fabricio", persona: "Lucía", perfil: "Perfil de prueba" } as const;

  it.each([
    ["perfilCreado", "Fabricio creó el perfil Perfil de prueba"],
    ["perfilEditado", "Fabricio editó el perfil Perfil de prueba"],
    ["perfilBorrado", "Fabricio borró el perfil Perfil de prueba"],
    ["perfilesDePersona", "Fabricio cambió los perfiles de Lucía"],
    ["alcanceDePersona", "Fabricio cambió los clientes de Lucía"],
    ["claveProvisoria", "Fabricio restableció la contraseña de Lucía"],
    ["contenidoBorrado", "Fabricio borró el contenido de un cliente"],
    ["correoDePersona", "Fabricio cambió el correo de Lucía"],
  ] as const)("de la acción %s dice «%s»", (accion, frase) => {
    expect(fraseDelCambio({ ...entrada, accion })).toBe(frase);
  });

  it("dice «El sistema» cuando lo hizo el sistema, aunque haya un autor", () => {
    expect(fraseDelCambio({ ...entrada, accion: "perfilCreado", porSistema: true })).toBe(
      "El sistema creó el perfil Perfil de prueba",
    );
    expect(fraseDelCambio({ ...entrada, accion: "perfilCreado", porSistema: true, autor: null })).toBe(
      "El sistema creó el perfil Perfil de prueba",
    );
  });

  it("dice «Alguien» cuando no hay autor ni fue el sistema", () => {
    expect(fraseDelCambio({ ...entrada, accion: "claveProvisoria", autor: null })).toBe(
      "Alguien restableció la contraseña de Lucía",
    );
    expect(fraseDelCambio({ ...entrada, accion: "claveProvisoria", autor: null, porSistema: null })).toBe(
      "Alguien restableció la contraseña de Lucía",
    );
  });

  it("nombra «una persona» o «un perfil» cuando el registro ya no sabe cuál era", () => {
    expect(fraseDelCambio({ ...entrada, accion: "perfilesDePersona", persona: null })).toBe(
      "Fabricio cambió los perfiles de una persona",
    );
    expect(fraseDelCambio({ ...entrada, accion: "perfilBorrado", perfil: null })).toBe("Fabricio borró un perfil");
  });

  it("ninguna frase lleva em-dash", () => {
    const acciones = ["perfilCreado", "perfilEditado", "perfilBorrado", "perfilesDePersona", "alcanceDePersona", "claveProvisoria", "contenidoBorrado", "correoDePersona"] as const;
    for (const accion of acciones) {
      expect(fraseDelCambio({ ...entrada, accion, autor: null, persona: null, perfil: null })).not.toContain("—");
    }
  });
});

/** El ícono de cada acción en la lista del inicio. */
describe("iconoDelCambio", () => {
  it.each([
    ["perfilCreado", "identification-badge"],
    ["perfilEditado", "identification-badge"],
    ["perfilBorrado", "identification-badge"],
    ["perfilesDePersona", "user-switch"],
    ["alcanceDePersona", "storefront"],
    ["claveProvisoria", "key"],
    ["contenidoBorrado", "trash"],
    ["correoDePersona", "envelope-simple"],
  ] as const)("la acción %s lleva el ícono %s", (accion, icono) => {
    expect(iconoDelCambio(accion)).toBe(icono);
  });
});

/** Cuándo pasó algo, en la hora de Formosa (America/Argentina/Cordoba, UTC-3 todo el año: DP24). */
describe("cuandoFue", () => {
  // 15 de diciembre de 2026, 15:30 en Formosa.
  const ahora = new Date("2026-12-15T18:30:00.000Z");

  it("dice «Hoy» con la hora, para algo de este mismo día", () => {
    expect(cuandoFue(new Date("2026-12-15T18:20:00.000Z"), ahora)).toBe("Hoy, 15:20");
  });

  it("dice «Ayer» con la hora, para algo del día anterior", () => {
    expect(cuandoFue(new Date("2026-12-14T21:42:00.000Z"), ahora)).toBe("Ayer, 18:42");
  });

  it("dice el día y el mes en español, con la hora, para algo más viejo", () => {
    expect(cuandoFue(new Date("2026-12-12T13:05:00.000Z"), ahora)).toBe("12 de diciembre, 10:05");
  });

  it("suma el año cuando no es el de ahora", () => {
    expect(cuandoFue(new Date("2025-03-03T12:00:00.000Z"), ahora)).toBe("3 de marzo de 2025, 09:00");
  });

  it("cuenta el día en Formosa y no en UTC: a las 23:30 de Formosa, una hora de la tarde sigue siendo «Hoy»", () => {
    // 14 de diciembre, 23:30 en Formosa: en UTC ya es el 15, 02:30.
    const tarde = new Date("2026-12-15T02:30:00.000Z");
    expect(cuandoFue(new Date("2026-12-14T18:00:00.000Z"), tarde)).toBe("Hoy, 15:00");
    expect(cuandoFue(new Date("2026-12-15T02:10:00.000Z"), tarde)).toBe("Hoy, 23:10");
  });

  it("cuenta el día en Formosa y no en UTC: pasadas las 21 de Formosa ya es otro día en UTC, pero no allá", () => {
    // 15 de diciembre, 00:10 en Formosa (03:10 UTC) es de «Hoy»; lo de las 23:50 del día anterior es de «Ayer».
    const madrugada = new Date("2026-12-15T03:10:00.000Z");
    expect(cuandoFue(new Date("2026-12-15T03:05:00.000Z"), madrugada)).toBe("Hoy, 00:05");
    expect(cuandoFue(new Date("2026-12-15T02:50:00.000Z"), madrugada)).toBe("Ayer, 23:50");
  });

  it("escribe la hora siempre con dos cifras y en 24 horas", () => {
    expect(cuandoFue(new Date("2026-12-15T12:05:00.000Z"), ahora)).toBe("Hoy, 09:05");
    expect(cuandoFue(new Date("2026-12-15T03:00:00.000Z"), ahora)).toBe("Hoy, 00:00");
  });

  it("no dice «Hoy» de algo posterior al día de ahora: da la fecha", () => {
    expect(cuandoFue(new Date("2026-12-20T15:00:00.000Z"), ahora)).toBe("20 de diciembre, 12:00");
  });
});
