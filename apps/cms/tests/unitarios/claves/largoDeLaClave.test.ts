import { describe, expect, it } from "vitest";
import { LARGO_MINIMO_DE_CLAVE, MENSAJE_CLAVE_CORTA, claveDemasiadoCorta } from "@/claves/claveProvisoria";

/**
 * El mínimo de la contraseña (DP29 del plan de la biblioteca de secciones): una sola regla para
 * todos los caminos, y se cuenta en caracteres, no en unidades de texto.
 */

describe("claveDemasiadoCorta", () => {
  it("nueve caracteres es corta", () => {
    expect(claveDemasiadoCorta("a".repeat(LARGO_MINIMO_DE_CLAVE - 1))).toBe(true);
  });

  it("diez no", () => {
    expect(claveDemasiadoCorta("a".repeat(LARGO_MINIMO_DE_CLAVE))).toBe(false);
  });

  it("cuenta caracteres y no unidades de texto", () => {
    const nueve = "😀".repeat(9);
    const diez = "😀".repeat(10);
    expect(nueve.length).toBe(18);
    expect(claveDemasiadoCorta(nueve)).toBe(true);
    expect(claveDemasiadoCorta(diez)).toBe(false);
  });

  it("los espacios cuentan", () => {
    expect(claveDemasiadoCorta(" ".repeat(LARGO_MINIMO_DE_CLAVE))).toBe(false);
    expect(claveDemasiadoCorta("abcd efgh")).toBe(true);
  });

  it("el mensaje nombra el mínimo", () => {
    expect(MENSAJE_CLAVE_CORTA).toBe("La contraseña nueva tiene que tener al menos 10 caracteres.");
  });
});
