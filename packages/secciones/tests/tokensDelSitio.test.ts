import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PALETA_SABRINA_ROSA, variablesDePaleta } from "../src/paletas";
import { RESPALDO_DE_LOS_RADIOS, RESPALDO_DEL_ALTO_DE_CABECERA, TOKENS_QUE_PONE_EL_SITIO } from "../src/tokensDelSitio";
import { archivosDe } from "./soporte/guardias";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const DE_LA_PALETA = new Set(Object.keys(variablesDePaleta(PALETA_SABRINA_ROSA)));
const DEL_SITIO = new Set<string>(TOKENS_QUE_PONE_EL_SITIO);

/** Cada `var(--x)` o `var(--x, respaldo)` de los archivos de las secciones y lo básico. */
function usosDeVariables(): Array<{ archivo: string; variable: string; respaldo: string | undefined }> {
  return ["src/catalogo", "src/basicos"]
    .flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".ts", ".tsx", ".css"]))
    .flatMap((archivo) =>
      [...readFileSync(archivo, "utf8").matchAll(/var\((--[a-z0-9-]+)(?:,\s*([^)]*))?\)/g)].map((coincidencia) => ({
        archivo: relative(RAIZ, archivo),
        variable: coincidencia[1]!,
        respaldo: coincidencia[2]?.trim(),
      })),
    );
}

describe("lo que el sitio le pone al paquete", () => {
  const usos = usosDeVariables();

  it("hay variables que mirar", () => {
    expect(usos.length).toBeGreaterThan(50);
  });

  it("toda variable CSS de una sección es de la paleta o la pone el sitio, y está en la lista", () => {
    const desconocidas = usos.filter(({ variable }) => !DE_LA_PALETA.has(variable) && !DEL_SITIO.has(variable)).map(({ archivo, variable }) => `${archivo}: ${variable}`);

    expect(desconocidas).toEqual([]);
  });

  it("todo token de la lista se usa (la lista no guarda lo que ya no hace falta) y ninguno es de la paleta", () => {
    const usadas = new Set(usos.map(({ variable }) => variable));

    for (const token of TOKENS_QUE_PONE_EL_SITIO) {
      expect(usadas.has(token), `${token} no se usa`).toBe(true);
      expect(DE_LA_PALETA.has(token), `${token} ya lo pone la paleta`).toBe(false);
    }
  });

  it("cada radio lleva el respaldo de hoy: un sitio que lo olvide no queda con esquinas cuadradas", () => {
    const radios = usos.filter(({ variable }) => variable.startsWith("--radio-"));

    expect(radios.length).toBeGreaterThan(0);
    for (const { archivo, variable, respaldo } of radios) {
      expect(respaldo, `${archivo}: ${variable}`).toBe(RESPALDO_DE_LOS_RADIOS[variable as keyof typeof RESPALDO_DE_LOS_RADIOS]);
    }
  });

  it("el alto de la cabecera es un token del sitio y lleva el respaldo de hoy: sin él, el título quieto de las preguntas abiertas queda donde quedaba", () => {
    const altos = usos.filter(({ variable }) => variable === "--alto-de-cabecera");

    expect(TOKENS_QUE_PONE_EL_SITIO).toContain("--alto-de-cabecera");
    expect(altos.map(({ archivo }) => archivo)).toContain("src/catalogo/faq/Abierta.tsx");
    for (const { archivo, respaldo } of altos) expect(respaldo, archivo).toBe(RESPALDO_DEL_ALTO_DE_CABECERA);
  });

  it("las fuentes no llevan respaldo: sin la variable el navegador hereda la del documento", () => {
    const conRespaldo = usos.filter(({ variable, respaldo }) => variable.startsWith("--fuente-") && respaldo !== undefined);

    expect(conRespaldo).toEqual([]);
  });
});
