import { describe, expect, it } from "vitest";
import { requisitosDeLaClave } from "@/panel/requisitosDeClave";

/**
 * El único requisito que se comprueba en el navegador mientras se escribe la contraseña nueva: el
 * largo. "Distinta de la provisoria" no se comprueba acá (el navegador no conoce la provisoria): es
 * una regla fija en la pantalla y la decide el servidor. El largo se cuenta igual que él, por
 * caracteres y no por unidades de texto.
 */

const LARGO_MINIMO = 10;

describe("requisitosDeLaClave", () => {
  it("sin texto no cumple el largo", () => {
    expect(requisitosDeLaClave("", LARGO_MINIMO)).toEqual({ largo: false });
  });

  it("con texto corto no cumple el largo", () => {
    expect(requisitosDeLaClave("nueve-123", LARGO_MINIMO)).toEqual({ largo: false });
  });

  it("con el largo justo lo cumple", () => {
    expect(requisitosDeLaClave("diez-chars", LARGO_MINIMO)).toEqual({ largo: true });
  });

  it("no marca nada más que el largo: no hay un requisito que se tilde por haber texto", () => {
    expect(Object.keys(requisitosDeLaClave("cualquier-texto-largo", LARGO_MINIMO))).toEqual(["largo"]);
  });

  it("cuenta los caracteres y no las unidades de texto: un emoji vale uno", () => {
    const nueveConUnEmoji = "ocho-ca-\u{1F600}"; // 9 caracteres, 10 unidades de texto
    expect(nueveConUnEmoji.length).toBe(LARGO_MINIMO);
    expect(requisitosDeLaClave(nueveConUnEmoji, LARGO_MINIMO).largo).toBe(false);
  });

  it("no recorta los espacios: diez espacios son diez caracteres, como los cuenta el servidor", () => {
    expect(requisitosDeLaClave(" ".repeat(10), LARGO_MINIMO).largo).toBe(true);
  });
});
