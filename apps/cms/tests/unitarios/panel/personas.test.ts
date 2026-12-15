import { describe, expect, it } from "vitest";
import { nombreVisible } from "@/panel/personas";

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
