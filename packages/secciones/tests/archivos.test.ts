import { describe, expect, it } from "vitest";
import { hayArchivo } from "../src/archivos";

describe("hayArchivo", () => {
  it("un archivo con dirección está", () => {
    expect(hayArchivo({ url: "/assets/hero-1.png" })).toBe(true);
  });

  it("el CMS manda la dirección vacía cuando el archivo es de otro cliente o ya no existe", () => {
    expect(hayArchivo({ url: "" })).toBe(false);
    expect(hayArchivo({ url: "   " })).toBe(false);
  });
});
