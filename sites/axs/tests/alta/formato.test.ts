import { describe, expect, it } from "vitest";
import { ahorroDelAnual, enPesos, fechaYHora } from "@/lib/alta/formato";

/**
 * Cómo se escriben los montos y las fechas. La fecha sale igual en el servidor (Node) y en el navegador: cada motor de `Intl` arma «largo,
 * corto» a su manera (`17 de enero de 2027 a las 09:00` en uno, `17 de enero de 2027, 09:00` en el otro), y una página que se dibuja en
 * los dos no puede mostrar dos textos (hidratación).
 */

describe("fechaYHora", () => {
  it("escribe día, mes, año y hora de Argentina, con el mismo texto en cualquier motor", () => {
    expect(fechaYHora("2027-01-17T12:00:00.000Z")).toBe("17 de enero de 2027, 09:00");
    expect(fechaYHora("2027-03-01T02:30:00.000Z")).toBe("28 de febrero de 2027, 23:30");
    expect(fechaYHora("2027-01-05T15:05:00.000Z")).toBe("5 de enero de 2027, 12:05");
  });

  it("un valor que no es una fecha vuelve tal cual", () => {
    expect(fechaYHora("mañana")).toBe("mañana");
  });
});

describe("montos", () => {
  it("en pesos sin centavos y el ahorro del anual nunca es negativo", () => {
    expect(enPesos(18000).replace(/\s/g, " ")).toBe("$ 18.000");
    expect(ahorroDelAnual(18000, 172800)).toBe(43200);
    expect(ahorroDelAnual(18000, 300000)).toBe(0);
  });
});
