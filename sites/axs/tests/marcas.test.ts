import { afterEach, describe, expect, it, vi } from "vitest";
import { completarMarcas, fechaLarga } from "@/lib/marcas";

/**
 * Las marcas de los textos de la vidriera (`{monto}`, `{cuotas}`, `{porcentaje}`, `{fecha}`, `{lugares}`, DP5): el sitio las llena con el
 * dato. Y las fechas de calendario que llegan como `AAAA-MM-DD`, escritas como se dicen en Argentina.
 */

describe("completarMarcas", () => {
  it("completarMarcas reemplaza cada marca y deja el resto igual", () => {
    expect(completarMarcas("Y el diseño, {monto} de contado, o en hasta {cuotas} cuotas.", { monto: "$ 300.000", cuotas: "3" })).toBe(
      "Y el diseño, $ 300.000 de contado, o en hasta 3 cuotas.",
    );
    expect(completarMarcas("Sin marcas.", { monto: "$ 1" })).toBe("Sin marcas.");
  });

  it("una marca que aparece dos veces se llena las dos", () => {
    expect(completarMarcas("{lugares} y {lugares}", { lugares: "5" })).toBe("5 y 5");
  });

  it("una marca sin valor queda como está", () => {
    expect(completarMarcas("Hasta {lugares} secciones, {fecha}.", { lugares: "6" })).toBe("Hasta 6 secciones, {fecha}.");
  });

  it("el valor se escribe tal cual, aunque tenga signos que un reemplazo de texto interpretaría", () => {
    expect(completarMarcas("Cuesta {monto}.", { monto: "$& $1 $$" })).toBe("Cuesta $& $1 $$.");
  });

  it("solo llena los valores propios, no los del prototipo", () => {
    expect(completarMarcas("{toString}", {})).toBe("{toString}");
  });
});

describe("fechaLarga", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("fechaLarga(\"2027-04-01\") es «1 de abril de 2027» con TZ=UTC y con TZ=America/Argentina/Buenos_Aires", () => {
    vi.stubEnv("TZ", "UTC");
    expect(fechaLarga("2027-04-01")).toBe("1 de abril de 2027");
    vi.stubEnv("TZ", "America/Argentina/Buenos_Aires");
    expect(fechaLarga("2027-04-01")).toBe("1 de abril de 2027");
    // Un huso al este de Greenwich tampoco la corre al día siguiente.
    vi.stubEnv("TZ", "Asia/Tokyo");
    expect(fechaLarga("2027-04-01")).toBe("1 de abril de 2027");
  });

  it("el último día del año sigue siendo de ese año", () => {
    vi.stubEnv("TZ", "America/Argentina/Buenos_Aires");
    expect(fechaLarga("2026-12-31")).toBe("31 de diciembre de 2026");
  });

  it("lo que no es un día de calendario vuelve tal cual", () => {
    expect(fechaLarga("2027-02-30")).toBe("2027-02-30");
    expect(fechaLarga("mañana")).toBe("mañana");
  });
});
