// Copiado de `sites/perfumerias/casa-benitez/tests/sinColoresEscritos.test.ts` (D18, D36).
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { archivosDe, coloresEscritosEn } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const CARPETAS = ["components", "app", "lib"];
const EXTENSIONES = [".ts", ".tsx", ".css"];

describe("colores del sitio", () => {
  it("ningún archivo del sitio tiene un color escrito", () => {
    const hallados = CARPETAS.flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), EXTENSIONES)).flatMap((archivo) =>
      coloresEscritosEn(readFileSync(archivo, "utf8")).map((color) => `${relative(RAIZ, archivo)}:${color}`),
    );

    // Los colores salen de la paleta (`@axs/secciones/paletas`) como variables CSS.
    expect(hallados).toEqual([]);
  });
});
