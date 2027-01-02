import { describe, expect, it } from "vitest";
import { MENSAJE_DE_AHORA_EN_PRODUCCION, ahoraDeLaCorrida } from "@/scripts/cobros/ahoraDeLaCorrida";

/**
 * El `--ahora <ISO>` de los comandos de cobros (DP8): fija el reloj de la corrida para probar fechas a mano, y solo fuera de producción.
 * En producción un reloj inventado movería de verdad el estado de las suscripciones de las clientas.
 */

describe("--ahora de los comandos de cobros", () => {
  it("--ahora no se acepta con NODE_ENV=production", () => {
    expect(() => ahoraDeLaCorrida(["--ahora", "2027-03-18T00:00:00-03:00"], { NODE_ENV: "production" })).toThrow(MENSAJE_DE_AHORA_EN_PRODUCCION);
    expect(() => ahoraDeLaCorrida(["--ahora=2027-03-18T00:00:00-03:00"], { NODE_ENV: "production" })).toThrow(MENSAJE_DE_AHORA_EN_PRODUCCION);
  });

  it("fuera de producción fija el instante, con su zona", () => {
    expect(ahoraDeLaCorrida(["--ahora", "2027-03-18T00:00:00-03:00"], { NODE_ENV: "development" })?.toISOString()).toBe("2027-03-18T03:00:00.000Z");
    expect(ahoraDeLaCorrida(["--ahora=2027-03-18T00:00:00-03:00"], {})?.toISOString()).toBe("2027-03-18T03:00:00.000Z");
  });

  it("sin --ahora la corrida usa el reloj del sistema, también en producción", () => {
    expect(ahoraDeLaCorrida([], { NODE_ENV: "production" })).toBeNull();
    expect(ahoraDeLaCorrida(["--otra", "cosa"], { NODE_ENV: "development" })).toBeNull();
  });

  it("un --ahora sin fecha o que no se entiende se rechaza", () => {
    expect(() => ahoraDeLaCorrida(["--ahora"], { NODE_ENV: "development" })).toThrow("--ahora necesita una fecha ISO, por ejemplo 2027-03-18T00:00:00-03:00.");
    expect(() => ahoraDeLaCorrida(["--ahora", "mañana"], { NODE_ENV: "development" })).toThrow("--ahora necesita una fecha ISO, por ejemplo 2027-03-18T00:00:00-03:00.");
  });
});
