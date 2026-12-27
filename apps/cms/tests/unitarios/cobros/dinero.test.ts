import { describe, expect, it } from "vitest";
import { nuevaReferencia, pesos, porcentajeHaciaAbajo } from "@/cobros/dominio/dinero";

describe("pesos", () => {
  it("rechaza 10.5, -1 y NaN", () => {
    expect(() => pesos(10.5)).toThrow(RangeError);
    expect(() => pesos(-1)).toThrow(RangeError);
    expect(() => pesos(Number.NaN)).toThrow(RangeError);
  });

  it("rechaza lo que no es un número que un entero pueda guardar", () => {
    expect(() => pesos(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => pesos(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
  });

  it("acepta el cero y los enteros", () => {
    expect(pesos(0)).toBe(0);
    expect(pesos(29900)).toBe(29900);
  });
});

describe("porcentajeHaciaAbajo", () => {
  it("da el porcentaje del monto, redondeado hacia abajo al peso", () => {
    expect(porcentajeHaciaAbajo(pesos(29900), 85)).toBe(25415);
    expect(porcentajeHaciaAbajo(pesos(999), 85)).toBe(849);
    // 850,85: redondear al más cercano daría 851.
    expect(porcentajeHaciaAbajo(pesos(1001), 85)).toBe(850);
    expect(porcentajeHaciaAbajo(pesos(1), 99)).toBe(0);
  });

  it("no pierde un peso por el error de la coma flotante", () => {
    expect(porcentajeHaciaAbajo(pesos(287040), 90)).toBe(258336);
    expect(porcentajeHaciaAbajo(pesos(1_000_000_007), 100)).toBe(1_000_000_007);
  });

  it("rechaza un porcentaje que no es un entero de 0 a 100", () => {
    expect(() => porcentajeHaciaAbajo(pesos(100), -1)).toThrow(RangeError);
    expect(() => porcentajeHaciaAbajo(pesos(100), 101)).toThrow(RangeError);
    expect(() => porcentajeHaciaAbajo(pesos(100), 12.5)).toThrow(RangeError);
    expect(() => porcentajeHaciaAbajo(pesos(100), Number.NaN)).toThrow(RangeError);
  });
});

describe("nuevaReferencia", () => {
  it("da 24 caracteres en minúsculas de base 32 y dos llamadas no se repiten", () => {
    const referencias = Array.from({ length: 500 }, () => nuevaReferencia());
    for (const referencia of referencias) expect(referencia).toMatch(/^[a-z2-7]{24}$/);
    expect(new Set(referencias).size).toBe(referencias.length);
  });
});
