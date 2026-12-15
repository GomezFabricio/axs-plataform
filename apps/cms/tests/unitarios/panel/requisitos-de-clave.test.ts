import { describe, expect, it } from "vitest";
import { requisitosDeLaClave } from "@/panel/requisitosDeClave";

/**
 * Los dos requisitos que muestra la pantalla de la contraseña nueva mientras se escribe. El servidor
 * decide de verdad (`POST /api/usuarios/clave-nueva`); esto solo avisa, y cuenta el largo igual que él:
 * por caracteres, no por unidades de texto.
 */

const LARGO_MINIMO = 10;

describe("requisitosDeLaClave", () => {
  it("sin texto no cumple ninguno", () => {
    expect(requisitosDeLaClave("", LARGO_MINIMO)).toEqual({ largo: false, distinta: false });
  });

  it("con texto corto marca solo que es distinta de la provisoria", () => {
    expect(requisitosDeLaClave("nueve-123", LARGO_MINIMO)).toEqual({ largo: false, distinta: true });
  });

  it("con el largo justo marca los dos", () => {
    expect(requisitosDeLaClave("diez-chars", LARGO_MINIMO)).toEqual({ largo: true, distinta: true });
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
