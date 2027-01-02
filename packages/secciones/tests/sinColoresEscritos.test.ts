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
});
