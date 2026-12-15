import { describe, expect, it } from "vitest";
import { lineaDeLaPersona, nombreVisible, textoDeLaRelacion } from "@/panel/personas";

/** Cómo se nombra a una persona en el panel: su nombre, o su correo si no tiene. */
describe("nombreVisible", () => {
  it("da el nombre sin los espacios de los costados", () => {
    expect(nombreVisible({ nombre: " Lucía ", email: "l@x.test" })).toBe("Lucía");
  });

  it.each([
    ["vacío", ""],
    ["solo con espacios", "  "],
    ["en null", null],
  ])("da el correo con el nombre %s", (_caso, nombre) => {
    expect(nombreVisible({ nombre, email: "l@x.test" })).toBe("l@x.test");
  });

  it("da el correo cuando la persona no trae nombre", () => {
    expect(nombreVisible({ email: "l@x.test" })).toBe("l@x.test");
  });
});

/** Lo que dice la lista de personas bajo cada nombre: sus perfiles y, donde se pide, sus clientas. */
describe("lineaDeLaPersona", () => {
  const duena = { perfiles: ["Dueña"], clientas: ["Sabrina Báez"], todasLasClientas: false };

  it("en el equipo de una clienta dice solo los perfiles", () => {
    expect(lineaDeLaPersona({ ...duena, perfiles: ["Dueña", "Editora"] }, false)).toBe("Dueña, Editora");
  });

  it("en la lista de todas las personas suma las clientas", () => {
    expect(lineaDeLaPersona({ ...duena, clientas: ["Sabrina Báez", "Lúa"] }, true)).toBe("Dueña, Sabrina Báez, Lúa");
  });

  it("de quien ve todas las clientas dice «todos los clientes»", () => {
    expect(lineaDeLaPersona({ perfiles: ["Dueño de Axs"], clientas: [], todasLasClientas: true }, true)).toBe(
      "Dueño de Axs, todos los clientes",
    );
  });

  it("sin perfiles que mostrar dice solo las clientas, y sin nada dice vacío", () => {
    expect(lineaDeLaPersona({ perfiles: [], clientas: ["Lúa"], todasLasClientas: false }, true)).toBe("Lúa");
    expect(lineaDeLaPersona({ perfiles: [], clientas: [], todasLasClientas: false }, true)).toBe("");
  });
});

/**
 * Lo que dice la ficha de una persona en «Qué puede hacer» o «Clientas» cuando quien mira no puede leer alguno
 * de esos perfiles o clientas: los nombres que sí ve y cuántos no, sin el «Sin título - ID» de Payload.
 */
describe("textoDeLaRelacion", () => {
  const perfil = { singular: "perfil", plural: "perfiles" };

  it("con uno que no se puede ver dice uno, en singular", () => {
    expect(textoDeLaRelacion([], 1, perfil)).toBe("1 perfil que no podés ver");
  });

  it("con varios que no se pueden ver usa el plural", () => {
    expect(textoDeLaRelacion([], 3, perfil)).toBe("3 perfiles que no podés ver");
  });

  it("nombra los que se ven y suma los que no", () => {
    expect(textoDeLaRelacion(["Clienta A", "Clienta C"], 1, { singular: "clienta", plural: "clientas" })).toBe(
      "Clienta A, Clienta C y 1 clienta que no podés ver",
    );
  });

  it("sin ninguno oculto, son solo los nombres", () => {
    expect(textoDeLaRelacion(["Dueña", "Editora"], 0, perfil)).toBe("Dueña, Editora");
  });
});
