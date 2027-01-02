import { describe, expect, it } from "vitest";
import { esEnlaceSeguro, indiceCircular } from "@/lib/reels";

describe("indiceCircular", () => {
  it("vuelve al primero después del último", () => {
    expect(indiceCircular(4, 1, 5)).toBe(0);
    expect(indiceCircular(1, 1, 5)).toBe(2);
  });

  it("antes del primero va al último", () => {
    expect(indiceCircular(0, -1, 5)).toBe(4);
    expect(indiceCircular(3, -1, 5)).toBe(2);
  });

  it("sin reels da 0", () => {
    expect(indiceCircular(0, 1, 0)).toBe(0);
    expect(indiceCircular(0, -1, 0)).toBe(0);
  });
});

describe("esEnlaceSeguro", () => {
  it("acepta https:// y rechaza javascript:", () => {
    expect(esEnlaceSeguro("https://instagram.com/sabrinabaezj")).toBe(true);
    expect(esEnlaceSeguro("javascript:alert(1)")).toBe(false);
    expect(esEnlaceSeguro("http://instagram.com")).toBe(false);
  });
});
