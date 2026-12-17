import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const EXTENSIONES = new Set([".ts", ".tsx", ".css"]);
/** Los valores de las paletas son los únicos colores que se escriben (DP12): salen como variables CSS. */
const CARPETA_DE_PALETAS = join(RAIZ, "src", "paletas");

/** Un color escrito: `#` con 3, 4, 6 u 8 dígitos hexadecimales, o `rgb(`, `rgba(`, `hsl(`, `hsla(`. */
const COLOR_ESCRITO = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\(/g;

function archivosDe(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return archivosDe(ruta);
    return EXTENSIONES.has(extname(entrada.name)) ? [ruta] : [];
  });
}

function coloresEscritosEn(codigo: string): string[] {
  return codigo.split("\n").flatMap((linea, i) => [...linea.matchAll(COLOR_ESCRITO)].map((coincidencia) => `${i + 1} ${coincidencia[0]}`));
}

describe("colores del paquete", () => {
  it("ningún archivo del paquete tiene un color escrito, salvo las paletas", () => {
    const archivos = archivosDe(join(RAIZ, "src")).filter((archivo) => !archivo.startsWith(CARPETA_DE_PALETAS + "/"));

    const hallados = archivos.flatMap((archivo) => coloresEscritosEn(readFileSync(archivo, "utf8")).map((color) => `${relative(RAIZ, archivo)}:${color}`));

    expect(archivos.length).toBeGreaterThan(5);
    expect(hallados).toEqual([]);
  });

  it("las paletas sí escriben colores: la excepción existe porque hace falta", () => {
    const colores = archivosDe(CARPETA_DE_PALETAS).flatMap((archivo) => coloresEscritosEn(readFileSync(archivo, "utf8")));

    expect(colores.length).toBeGreaterThan(0);
  });

  it("el detector ve un hexadecimal y una función de color", () => {
    expect(coloresEscritosEn('color: "#fff"')).toHaveLength(1);
    expect(coloresEscritosEn('fondo: "rgba(0,0,0,.4)"')).toHaveLength(1);
    expect(coloresEscritosEn('fondo: "var(--fondo)"')).toHaveLength(0);
  });
});
