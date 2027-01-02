import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { describe, expect, it } from "vitest";
import { RAIZ_DEL_SITIO, archivosDeLaVidriera } from "./soporte/vidriera";

/**
 * Ninguna sección de la vidriera pinta su fondo con el acento (D38, anti-IA §3): el acento va en el botón, los enlaces, el subrayado del
 * precio y el foco. El botón lleno no se escribe acá: usa los estilos que exporta `BotonDeAccion`.
 */

const FONDO_DE_ACENTO = [
  /bg-\[var\(--acento(?:-texto)?\)\]/,
  /background(?:-color|Color)?\s*:\s*["'`]?var\(--acento(?:-texto)?\)/,
];

describe("ningún fondo de acento", () => {
  it("ninguna sección pinta su fondo con --acento ni --acento-texto", () => {
    const hallados = archivosDeLaVidriera().flatMap((archivo) =>
      readFileSync(archivo, "utf8")
        .split("\n")
        .filter((linea) => FONDO_DE_ACENTO.some((patron) => patron.test(linea)))
        .map((linea) => `${relative(RAIZ_DEL_SITIO, archivo)}: ${linea.trim()}`),
    );

    expect(hallados).toEqual([]);
  });

  it("el detector encuentra lo que busca y deja el acento suave", () => {
    const encuentra = (linea: string) => FONDO_DE_ACENTO.some((patron) => patron.test(linea));

    expect(encuentra('className="bg-[var(--acento)] p-4"')).toBe(true);
    expect(encuentra('style={{ background: "var(--acento-texto)" }}')).toBe(true);
    expect(encuentra("background-color: var(--acento);")).toBe(true);
    expect(encuentra('className="bg-[var(--acento-suave)]"')).toBe(false);
    expect(encuentra('className="text-[var(--acento-texto)]"')).toBe(false);
  });
});
