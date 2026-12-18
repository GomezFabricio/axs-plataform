import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { archivosDe, coloresEscritosEn } from "./soporte/guardias";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const EXTENSIONES = [".ts", ".tsx", ".css"];
/** Los valores de las paletas son los únicos colores que se escriben (DP12): salen como variables CSS. */
const CARPETA_DE_PALETAS = join(RAIZ, "src", "paletas");

describe("colores del paquete", () => {
  it("ningún archivo del paquete tiene un color escrito, salvo las paletas", () => {
    const archivos = archivosDe(join(RAIZ, "src"), EXTENSIONES).filter((archivo) => !archivo.startsWith(CARPETA_DE_PALETAS + "/"));

    const hallados = archivos.flatMap((archivo) => coloresEscritosEn(readFileSync(archivo, "utf8")).map((color) => `${relative(RAIZ, archivo)}:${color}`));

    expect(archivos.length).toBeGreaterThan(5);
    expect(hallados).toEqual([]);
  });

  it("las paletas sí escriben colores: la excepción existe porque hace falta", () => {
    const colores = archivosDe(CARPETA_DE_PALETAS, EXTENSIONES).flatMap((archivo) => coloresEscritosEn(readFileSync(archivo, "utf8")));

    expect(colores.length).toBeGreaterThan(0);
  });

  it("el detector ve un hexadecimal y una función de color", () => {
    expect(coloresEscritosEn('color: "#fff"')).toHaveLength(1);
    expect(coloresEscritosEn('fondo: "rgba(0,0,0,.4)"')).toHaveLength(1);
    expect(coloresEscritosEn('fondo: "var(--fondo)"')).toHaveLength(0);
  });

  it("el detector ve oklch, hsl, color-mix con un color y los nombres white y black", () => {
    for (const fragmento of [
      'fondo: "oklch(0.7 0.1 20)"',
      'fondo: "oklab(0.7 0.1 0.1)"',
      'fondo: "lab(70% 20 10)"',
      'fondo: "lch(70% 20 10)"',
      'fondo: "hwb(20 10% 10%)"',
      'fondo: "color(display-p3 1 0 0)"',
      'fondo: "hsl(20 50% 50%)"',
      'fondo: "hsla(20, 50%, 50%, .4)"',
      'fondo: "color-mix(in srgb, #FFF 40%, var(--superficie))"',
      'fondo: "color-mix(in srgb, white 40%, var(--superficie))"',
      'fondo: "color-mix(in srgb, var(--acento) 40%, black)"',
      'color: "white"',
      "color: 'black'",
      "color: `white`",
      "<div style={{ color: \"black\" }} />",
    ]) {
      expect(coloresEscritosEn(fragmento), fragmento).toHaveLength(1);
    }
  });

  it("no ve un color-mix de variables", () => {
    for (const fragmento of [
      'fondo: "color-mix(in srgb, var(--acento-suave) 40%, var(--superficie))"',
      'whiteSpace: "nowrap"',
      'className="text-white"',
      'texto: "un vestido white y black"',
      "const color = colorDe(seccion);",
      "// el color (de la paleta) llega por variable",
    ]) {
      expect(coloresEscritosEn(fragmento), fragmento).toEqual([]);
    }
  });
});
