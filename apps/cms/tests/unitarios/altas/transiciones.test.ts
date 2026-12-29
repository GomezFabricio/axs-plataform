import { describe, expect, it } from "vitest";
import { ESTADOS_DEL_ALTA, type ClaveDeEstadoDelAlta } from "@axs/cms-client/claves";
import { cambiarEstado, TRANSICIONES_DEL_ALTA } from "@/altas/dominio/transiciones";

const AHORA = new Date("2027-01-10T15:30:00.000Z");

describe("TRANSICIONES_DEL_ALTA", () => {
  it("nombra cada estado del alta, y solo estados del alta", () => {
    expect(Object.keys(TRANSICIONES_DEL_ALTA).sort()).toEqual([...ESTADOS_DEL_ALTA].sort());
    for (const destinos of Object.values(TRANSICIONES_DEL_ALTA)) {
      for (const destino of destinos) expect(ESTADOS_DEL_ALTA).toContain(destino);
    }
  });

  it("un estado no pasa a sí mismo", () => {
    for (const estado of ESTADOS_DEL_ALTA) expect(TRANSICIONES_DEL_ALTA[estado]).not.toContain(estado);
  });

  it("vencida, descartada y pagada son finales: de ahí no se sale", () => {
    expect(TRANSICIONES_DEL_ALTA.vencida).toEqual([]);
    expect(TRANSICIONES_DEL_ALTA.descartada).toEqual([]);
    expect(TRANSICIONES_DEL_ALTA.pagada).toEqual([]);
  });

  it("los estados de la alta genérica y los de una consulta no se mezclan, salvo descartada", () => {
    const delGenerico: ClaveDeEstadoDelAlta[] = ["vistaPrevia", "pagando", "pagada", "vencida"];
    const deLaConsulta: ClaveDeEstadoDelAlta[] = ["consulta", "contactada"];
    for (const estado of delGenerico) {
      for (const destino of TRANSICIONES_DEL_ALTA[estado]) expect(deLaConsulta).not.toContain(destino);
    }
    for (const estado of deLaConsulta) {
      for (const destino of TRANSICIONES_DEL_ALTA[estado]) expect(delGenerico).not.toContain(destino);
    }
  });
});

describe("cambiarEstado", () => {
  it("de vistaPrevia a pagando devuelve el estado nuevo y la entrada del historial, con la hora de ahora", () => {
    const resultado = cambiarEstado({ estado: "vistaPrevia" }, "pagando", "pidió el pago", "sistema", AHORA);
    expect(resultado).toEqual({
      estado: "pagando",
      entradaDelHistorial: { en: "2027-01-10T15:30:00.000Z", de: "vistaPrevia", a: "pagando", porque: "pidió el pago", quien: "sistema" },
    });
  });

  it("recorre el camino de pago: vistaPrevia, pagando, pagada", () => {
    const primera = cambiarEstado({ estado: "vistaPrevia" }, "pagando", "pidió el pago", "sistema", AHORA);
    const segunda = cambiarEstado({ estado: primera.estado }, "pagada", "entró el pago", "sistema", AHORA);
    expect(segunda.estado).toBe("pagada");
  });

  it("una consulta pasa a contactada y de ahí solo a descartada", () => {
    expect(cambiarEstado({ estado: "consulta" }, "contactada", "le escribimos", "Lucía Benítez", AHORA).estado).toBe("contactada");
    expect(cambiarEstado({ estado: "contactada" }, "descartada", "no respondió", "Lucía Benítez", AHORA).estado).toBe("descartada");
  });

  it("de pagada no se vuelve a vistaPrevia", () => {
    expect(() => cambiarEstado({ estado: "pagada" }, "vistaPrevia", "x", "sistema", AHORA)).toThrow("pagada");
  });

  it("de consulta no se pasa a pagando", () => {
    expect(() => cambiarEstado({ estado: "consulta" }, "pagando", "x", "sistema", AHORA)).toThrow("consulta");
  });

  it("de vencida no se vuelve a vistaPrevia", () => {
    expect(() => cambiarEstado({ estado: "vencida" }, "vistaPrevia", "x", "sistema", AHORA)).toThrow("vencida");
  });

  it("de descartada no se sale a ningún estado", () => {
    for (const destino of ESTADOS_DEL_ALTA) {
      expect(() => cambiarEstado({ estado: "descartada" }, destino, "x", "sistema", AHORA), destino).toThrow();
    }
  });

  it("pasar al mismo estado tampoco es una transición", () => {
    expect(() => cambiarEstado({ estado: "pagando" }, "pagando", "x", "sistema", AHORA)).toThrow();
  });

  it("el mensaje del error dice de qué estado a cuál", () => {
    expect(() => cambiarEstado({ estado: "pagada" }, "vistaPrevia", "x", "sistema", AHORA)).toThrow(
      "Un alta en «pagada» no pasa a «vistaPrevia».",
    );
  });

  it("sin la hora de ahora toma la del reloj", () => {
    const antes = Date.now();
    const { entradaDelHistorial } = cambiarEstado({ estado: "vistaPrevia" }, "vencida", "venció", "sistema");
    const instante = Date.parse(entradaDelHistorial.en);
    expect(instante).toBeGreaterThanOrEqual(antes);
    expect(instante).toBeLessThanOrEqual(Date.now());
  });

  it("no cambia el alta que recibe", () => {
    const alta = { estado: "vistaPrevia" as const };
    cambiarEstado(alta, "pagando", "pidió el pago", "sistema", AHORA);
    expect(alta.estado).toBe("vistaPrevia");
  });
});
