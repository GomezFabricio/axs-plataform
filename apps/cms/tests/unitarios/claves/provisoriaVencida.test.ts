import { describe, expect, it } from "vitest";
import { provisoriaVencida } from "@/claves/reglasDeClaves";

/**
 * Cuándo una contraseña provisoria ya no sirve (diseño del panel por espacios, sección 6): con la
 * marca de elegir la nueva, desde el instante en que vence. Lo usan el ingreso y el endpoint de la
 * contraseña nueva, con el reloj del servidor. Sin la marca no hay provisoria que venza.
 */

const AHORA = new Date("2026-12-15T12:00:00.000Z");
const UN_MINUTO = 60 * 1000;

describe("provisoriaVencida", () => {
  it("con la marca y el vencimiento en el pasado, venció", () => {
    const haceUnMinuto = new Date(AHORA.getTime() - UN_MINUTO);

    expect(provisoriaVencida({ debeCambiarClave: true, vencimientoDeClaveProvisoria: haceUnMinuto }, AHORA)).toBe(true);
    expect(
      provisoriaVencida({ debeCambiarClave: true, vencimientoDeClaveProvisoria: haceUnMinuto.toISOString() }, AHORA),
    ).toBe(true);
  });

  it("con la marca y el vencimiento en el futuro, no venció", () => {
    const enUnMinuto = new Date(AHORA.getTime() + UN_MINUTO).toISOString();

    expect(provisoriaVencida({ debeCambiarClave: true, vencimientoDeClaveProvisoria: enUnMinuto }, AHORA)).toBe(false);
  });

  it("en el instante del vencimiento ya venció", () => {
    expect(provisoriaVencida({ debeCambiarClave: true, vencimientoDeClaveProvisoria: AHORA.toISOString() }, AHORA)).toBe(
      true,
    );
  });

  it("sin la marca, un vencimiento viejo no cuenta", () => {
    const viejo = new Date(AHORA.getTime() - 1000 * UN_MINUTO).toISOString();

    expect(provisoriaVencida({ debeCambiarClave: false, vencimientoDeClaveProvisoria: viejo }, AHORA)).toBe(false);
    expect(provisoriaVencida({ debeCambiarClave: null, vencimientoDeClaveProvisoria: viejo }, AHORA)).toBe(false);
    expect(provisoriaVencida({ vencimientoDeClaveProvisoria: viejo }, AHORA)).toBe(false);
  });

  it("con la marca y sin un vencimiento que se pueda leer, venció", () => {
    expect(provisoriaVencida({ debeCambiarClave: true, vencimientoDeClaveProvisoria: null }, AHORA)).toBe(true);
    expect(provisoriaVencida({ debeCambiarClave: true }, AHORA)).toBe(true);
    expect(provisoriaVencida({ debeCambiarClave: true, vencimientoDeClaveProvisoria: "" }, AHORA)).toBe(true);
    expect(provisoriaVencida({ debeCambiarClave: true, vencimientoDeClaveProvisoria: "mañana" }, AHORA)).toBe(true);
  });
});
