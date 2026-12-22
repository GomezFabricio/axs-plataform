import { describe, expect, it } from "vitest";
import { aContratoPropuestas } from "@/secciones/bloques/propuestas";
import { aPrecio } from "@/secciones/contrato/comunes";
import { promocionVigente } from "@/secciones/contrato/promocion";
import type { Propuestas } from "@/payload-types";

/**
 * La promoción de un precio vale hasta el final de `promocionHasta` en hora de Argentina (diseño del molde de perfumerías,
 * sección 4): el mismo fin de día que la bandera. Argentina es UTC-3 todo el año, así que el día 31 de enero termina el 1 de
 * febrero a las 03:00 UTC. Payload guarda una fecha de solo día a las 12:00 UTC desde el panel y a las 00:00 UTC desde la
 * API: el día elegido es la fecha UTC del valor guardado (D41).
 */

const DESDE_EL_PANEL = "2027-01-31T12:00:00.000Z";
const DESDE_LA_API = "2027-01-31T00:00:00.000Z";
const PROMOCION = { promocional: 68000, promocionHasta: DESDE_EL_PANEL };

describe("promocionVigente", () => {
  it("vale el día 31 a las 23:59 de Argentina", () => {
    expect(promocionVigente(PROMOCION, new Date("2027-02-01T02:59:00Z"))).toBe(true);
  });

  it("vale hasta el último milisegundo del día 31 de Argentina", () => {
    expect(promocionVigente(PROMOCION, new Date("2027-02-01T02:59:59.999Z"))).toBe(true);
  });

  it("no vale el 1 de febrero a las 00:00 de Argentina", () => {
    expect(promocionVigente(PROMOCION, new Date("2027-02-01T03:00:00Z"))).toBe(false);
  });

  it("vale el mismo día por la mañana, y no vale una semana después", () => {
    expect(promocionVigente(PROMOCION, new Date("2027-01-31T09:00:00Z"))).toBe(true);
    expect(promocionVigente(PROMOCION, new Date("2027-02-07T12:00:00Z"))).toBe(false);
  });

  it("sin fecha vale hasta que el cliente la quite", () => {
    for (const promocionHasta of [undefined, null]) {
      expect(promocionVigente({ promocional: 68000, promocionHasta }, new Date("2099-01-01T00:00:00Z")), String(promocionHasta)).toBe(true);
    }
  });

  it("sin monto de promoción no hay promoción, tenga o no fecha", () => {
    for (const promocional of [undefined, null]) {
      expect(promocionVigente({ promocional, promocionHasta: DESDE_EL_PANEL }, new Date("2027-01-31T09:00:00Z")), String(promocional)).toBe(false);
      expect(promocionVigente({ promocional, promocionHasta: null }, new Date("2027-01-31T09:00:00Z")), String(promocional)).toBe(false);
    }
  });

  it("una fecha que no se puede leer no deja la promoción puesta", () => {
    expect(promocionVigente({ promocional: 68000, promocionHasta: "pasado mañana" }, new Date("2027-01-31T09:00:00Z"))).toBe(false);
  });
});

describe("el precio del contrato", () => {
  const ANTES = new Date("2027-01-31T09:00:00Z");
  const DESPUES = new Date("2027-02-01T03:00:00Z");
  const GUARDADO = { monto: 85000, desde: false, promocional: 68000, promocionHasta: DESDE_EL_PANEL };

  it("la fecha guardada desde el panel (12:00 UTC) y desde la API (00:00 UTC) se lee el mismo día", () => {
    for (const promocionHasta of [DESDE_EL_PANEL, DESDE_LA_API]) {
      expect(aPrecio({ ...GUARDADO, promocionHasta }, ANTES), promocionHasta).toEqual({
        monto: 85000,
        desde: false,
        promocional: 68000,
        promocionHasta: "2027-01-31",
      });
    }
  });

  it("el último día del año y del mes se leen enteros", () => {
    expect(aPrecio({ ...GUARDADO, promocionHasta: "2027-12-31T00:00:00.000Z" }, ANTES)?.promocionHasta).toBe("2027-12-31");
    expect(aPrecio({ ...GUARDADO, promocionHasta: "2028-02-29T12:00:00.000Z" }, ANTES)?.promocionHasta).toBe("2028-02-29");
  });

  it("el contrato no trae una promoción vencida: sale el precio sin promoción", () => {
    for (const promocionHasta of [DESDE_EL_PANEL, DESDE_LA_API]) {
      expect(aPrecio({ ...GUARDADO, promocionHasta }, DESPUES), promocionHasta).toEqual({
        monto: 85000,
        desde: false,
        promocional: null,
        promocionHasta: null,
      });
    }
  });

  it("una promoción sin fecha sale vigente y sin día", () => {
    expect(aPrecio({ ...GUARDADO, promocionHasta: null }, DESPUES)).toEqual({ monto: 85000, desde: false, promocional: 68000, promocionHasta: null });
  });

  it("sin promoción sale el precio de siempre, con la promoción y la fecha nulas", () => {
    expect(aPrecio({ monto: 85000, desde: true }, ANTES)).toEqual({ monto: 85000, desde: true, promocional: null, promocionHasta: null });
    expect(aPrecio({ monto: null, desde: false, promocional: null, promocionHasta: DESDE_EL_PANEL }, ANTES)).toEqual({
      monto: null,
      desde: false,
      promocional: null,
      promocionHasta: null,
    });
    expect(aPrecio(null, ANTES)).toBeNull();
  });

  it("una promoción que no es menor que el precio, guardada saltando la regla, no sale", () => {
    for (const guardado of [
      { ...GUARDADO, promocional: 85000 },
      { ...GUARDADO, promocional: 90000 },
      { ...GUARDADO, monto: null },
    ]) {
      expect(aPrecio(guardado, ANTES), JSON.stringify(guardado)).toMatchObject({ promocional: null, promocionHasta: null });
    }
  });

  it("una propuesta lo arma con el instante del armado", () => {
    const bloque = {
      id: "p1",
      blockType: "propuestas",
      variante: "destacadaYLista",
      visible: true,
      titulo: "Lo que ofrezco",
      propuestas: [{ nombre: "Pack", descripcion: "Todo junto", precio: GUARDADO, destacada: false }],
    } as unknown as Propuestas;
    const contexto = { vistaPrevia: false, clientaId: 1 };

    expect(aContratoPropuestas(bloque, { ...contexto, ahora: ANTES }).propuestas[0]?.precio).toMatchObject({ promocional: 68000, promocionHasta: "2027-01-31" });
    expect(aContratoPropuestas(bloque, { ...contexto, ahora: DESPUES }).propuestas[0]?.precio).toMatchObject({ promocional: null, promocionHasta: null });
  });
});
