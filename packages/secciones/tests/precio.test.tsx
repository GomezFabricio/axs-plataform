import type { Ajustes, Precio as PrecioDelContrato } from "@axs/cms-client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Precio } from "../src/basicos";

/**
 * El precio de todo lo que se vende (diseño del molde de perfumerías, sección 4, y D31): pesos sin decimales, los textos
 * «Desde» y «A consultar» del sitio y la promoción. Los textos llegan del CMS: el componente no escribe ninguno
 * (`sinTextosEscritos.test.ts`). La fecha de la promoción es un día de calendario, `AAAA-MM-DD` (D41): se escribe en UTC,
 * porque en la zona de Buenos Aires un día guardado a las 00:00 UTC se leería un día antes.
 */

const TEXTOS: Ajustes["textosDePrecios"] = { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" };
const SIN_PROMOCION = { promocional: null, promocionHasta: null };

function precio(parte: Partial<PrecioDelContrato>): PrecioDelContrato {
  return { monto: 85000, desde: false, ...SIN_PROMOCION, ...parte };
}

function dibujar(parte: Partial<PrecioDelContrato> | null, textos: Ajustes["textosDePrecios"] = TEXTOS): string {
  return renderToStaticMarkup(<Precio precio={parte === null ? null : precio(parte)} textos={textos} />);
}

/** El texto que se lee, sin etiquetas y con los espacios sin corte como espacios. */
function leido(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;| /g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

describe("Precio", () => {
  it("el precio se escribe en pesos sin decimales", () => {
    expect(leido(dibujar({ monto: 85000 }))).toBe("$ 85.000");
    expect(leido(dibujar({ monto: 1250000 }))).toBe("$ 1.250.000");
    expect(dibujar({ monto: 85000 })).not.toContain(",");
  });

  it("sin monto dice el texto de a consultar del sitio", () => {
    expect(leido(dibujar({ monto: null }))).toBe("A consultar");
    expect(leido(dibujar({ monto: null }, { ...TEXTOS, aConsultar: "Consultá el precio" }))).toBe("Consultá el precio");
  });

  it("un precio «desde» lleva el texto del sitio antes del monto", () => {
    expect(leido(dibujar({ monto: 40000, desde: true }))).toBe("Desde $ 40.000");
    expect(leido(dibujar({ monto: 40000, desde: true }, { ...TEXTOS, desde: "A partir de" }))).toBe("A partir de $ 40.000");
  });

  it("sin precio no dibuja nada", () => {
    expect(dibujar(null)).toBe("");
  });

  it("Precio tacha el anterior, pone la fecha debajo y no pone porcentajes", () => {
    const html = dibujar({ monto: 85000, promocional: 68000, promocionHasta: "2027-01-31" });

    // El anterior, tachado y en el tono tenue; el de promoción, en el acento del texto; la fecha, debajo de los dos.
    // `<del>` y `<ins>`: el tachado también se anuncia, no solo se ve.
    expect(html).toMatch(/<del\s[^>]*var\(--texto-tenue\)[^>]*>\$\s85\.000<\/del>/);
    expect(html).toMatch(/<ins\s[^>]*var\(--acento-texto\)[^>]*>\$\s68\.000<\/ins>/);
    // El de promoción no se subraya: `<ins>` lo subraya por omisión.
    expect(html).toMatch(/<ins\s[^>]*text-decoration:none/);
    expect(html).not.toMatch(/<s[\s>]/);
    expect(html.indexOf("68.000")).toBeGreaterThan(html.indexOf("85.000"));
    expect(html.indexOf("Hasta el 31 de enero")).toBeGreaterThan(html.indexOf("68.000"));
    expect(leido(html)).toBe("$ 85.000 $ 68.000 Hasta el 31 de enero");
    // Sin «-20 %» en una etiqueta: el tachado ya lo dice (diseño, sección 4).
    expect(html).not.toContain("%");
  });

  it("una promoción sin fecha no escribe ninguna, y sin el texto de la fecha del sitio tampoco", () => {
    expect(leido(dibujar({ monto: 85000, promocional: 68000 }))).toBe("$ 85.000 $ 68.000");
    expect(leido(dibujar({ monto: 85000, promocional: 68000, promocionHasta: "2027-01-31" }, { ...TEXTOS, promocionHasta: "" }))).toBe(
      "$ 85.000 $ 68.000",
    );
  });

  it("con «desde» y promoción, el texto va antes de los dos montos", () => {
    expect(leido(dibujar({ monto: 85000, desde: true, promocional: 68000 }))).toBe("Desde $ 85.000 $ 68.000");
  });

  it("la fecha es el día guardado: el 31 de enero se lee 31 de enero, no 30, aunque el servidor esté en Buenos Aires", () => {
    // Un día de calendario escrito en UTC. Formateado con la zona de Buenos Aires, este día se leería «30 de enero».
    const html = dibujar({ promocional: 68000, promocionHasta: "2027-01-31" });

    expect(html).toContain("Hasta el 31 de enero");
    expect(html).not.toContain("30 de enero");
    expect(html).not.toContain("1 de febrero");
  });

  it("el último día del mes, del año y del bisiesto se leen enteros", () => {
    expect(dibujar({ promocional: 68000, promocionHasta: "2027-12-31" })).toContain("Hasta el 31 de diciembre");
    expect(dibujar({ promocional: 68000, promocionHasta: "2028-02-29" })).toContain("Hasta el 29 de febrero");
    expect(dibujar({ promocional: 68000, promocionHasta: "2027-01-01" })).toContain("Hasta el 1 de enero");
  });

  it("el texto de la fecha lleva el marcador donde el cliente lo puso", () => {
    const html = dibujar({ promocional: 68000, promocionHasta: "2027-01-31" }, { ...TEXTOS, promocionHasta: "Vale hasta el {fecha}, ¡apurate!" });

    expect(leido(html)).toContain("Vale hasta el 31 de enero, ¡apurate!");
  });
});

describe("el formato de los pesos", () => {
  it("pide cero decimales como mínimo y como máximo: un motor viejo no acepta un máximo menor que el mínimo y tiraría al importar", async () => {
    const original = Intl.NumberFormat;
    const pedidas: Intl.NumberFormatOptions[] = [];
    const espia = vi.spyOn(Intl, "NumberFormat").mockImplementation(function (locales?: string | string[], opciones?: Intl.NumberFormatOptions) {
      pedidas.push(opciones ?? {});
      return new original(locales, opciones);
    } as unknown as typeof Intl.NumberFormat);
    try {
      vi.resetModules();
      await import("../src/basicos/Precio");
    } finally {
      espia.mockRestore();
    }

    expect(pedidas).toContainEqual(expect.objectContaining({ style: "currency", minimumFractionDigits: 0, maximumFractionDigits: 0 }));
  });
});
