import { describe, expect, it } from "vitest";
import { debeSerEstatica } from "../../src/lujo";

/**
 * Cuándo una sección de lujo se dibuja en su versión estática (diseño del molde de perfumerías, sección 8.1, y DP6): con menos
 * movimiento, con ahorro de datos, con una conexión lenta o sin material. El tiempo de espera del primer video (4 segundos) lo
 * suma el componente.
 */

const CON_TODO = { seMueve: true, ahorroDeDatos: false, tipoDeConexion: "4g", hayMaterial: true } as const;

describe("debeSerEstatica", () => {
  it("con 4g, movimiento y material, no: corre el video", () => {
    expect(debeSerEstatica(CON_TODO)).toBe(false);
  });

  it("sin saber la conexión (Safari no la dice), tampoco: decide la espera del primer video", () => {
    expect(debeSerEstatica({ ...CON_TODO, tipoDeConexion: null })).toBe(false);
  });

  it("con menos movimiento, sí", () => {
    expect(debeSerEstatica({ ...CON_TODO, seMueve: false })).toBe(true);
  });

  it("con ahorro de datos, sí, aunque la conexión sea rápida", () => {
    expect(debeSerEstatica({ ...CON_TODO, ahorroDeDatos: true })).toBe(true);
  });

  it.each(["slow-2g", "2g", "3g"])("con una conexión %s, sí", (tipoDeConexion) => {
    expect(debeSerEstatica({ ...CON_TODO, tipoDeConexion })).toBe(true);
  });

  it("sin material, sí", () => {
    expect(debeSerEstatica({ ...CON_TODO, hayMaterial: false })).toBe(true);
  });
});
