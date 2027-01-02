import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const CARPETAS = ["components", "app", "lib"];
const EXTENSIONES = new Set([".ts", ".tsx", ".css"]);

/** Un color escrito: `#` con 3, 4, 6 u 8 dígitos hexadecimales, o `rgb(`, `rgba(`, `hsl(`, `hsla(`. */
const COLOR_ESCRITO = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\(/g;

function archivosDe(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return archivosDe(ruta);
    return EXTENSIONES.has(extname(entrada.name)) ? [ruta] : [];
  });
}

describe("colores del sitio", () => {
  it("ningún archivo del sitio tiene un color escrito", () => {
    const hallados: string[] = [];
    for (const archivo of CARPETAS.flatMap((carpeta) => archivosDe(join(RAIZ, carpeta)))) {
      readFileSync(archivo, "utf8")
        .split("\n")
        .forEach((linea, i) => {
          for (const coincidencia of linea.matchAll(COLOR_ESCRITO)) {
            hallados.push(`${relative(RAIZ, archivo)}:${i + 1} ${coincidencia[0]}`);
          }
        });
    }
    // Los colores salen de la paleta (`@axs/secciones/paletas`) como variables CSS.
    expect(hallados).toEqual([]);
  });
});
