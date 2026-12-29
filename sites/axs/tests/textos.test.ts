import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { archivosDe, coloresEscritosEn, textosDe } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * Ningún componente del sitio de Axs escribe un texto visible: todo sale de `lib/textos.ts` (los del recorrido del alta son del código,
 * D29 y D57) o del CMS. El detector es el del paquete (`@axs/secciones/guardias`), el mismo de la aplicación genérica, sin excepciones.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const CARPETAS = ["components", "app"];

/** Los `.tsx` que tiene el sitio hoy: si baja, se quitó uno (y el detector miraría menos). */
const COMPONENTES_DEL_SITIO = 20;

function textosDelModulo(valor: unknown): string[] {
  if (typeof valor === "string") return [valor];
  if (typeof valor === "object" && valor !== null) return Object.values(valor).flatMap(textosDelModulo);
  return [];
}

describe("textos escritos en el sitio de Axs", () => {
  const archivos = CARPETAS.flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".tsx"]));

  it("hay componentes que mirar", () => {
    expect(archivos.length).toBeGreaterThanOrEqual(COMPONENTES_DEL_SITIO);
  });

  it("ningún .tsx escribe texto", () => {
    const escritos = archivos.flatMap((archivo) => textosDe(readFileSync(archivo, "utf8")).map((texto) => `${relative(RAIZ, archivo)}: «${texto}»`));

    expect(escritos).toEqual([]);
  });

  it("ningún archivo del sitio tiene un color escrito: salen de la paleta", () => {
    const hallados = [...CARPETAS, "lib"]
      .flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".ts", ".tsx", ".css"]))
      .filter((archivo) => !archivo.endsWith(join("lib", "paleta.ts")))
      .flatMap((archivo) => coloresEscritosEn(readFileSync(archivo, "utf8")).map((color) => `${relative(RAIZ, archivo)}:${color}`));

    expect(hallados).toEqual([]);
  });
});

describe("TEXTOS_DEL_SITIO", () => {
  it("tiene la parte del alta, donde van los textos del recorrido", () => {
    expect(TEXTOS_DEL_SITIO.alta).toBeDefined();
  });

  it("ningún texto lleva raya larga ni está vacío", () => {
    const textos = textosDelModulo(TEXTOS_DEL_SITIO);

    expect(textos.length).toBeGreaterThan(0);
    expect(textos.filter((texto) => texto.includes("\u2014"))).toEqual([]);
    expect(textos.filter((texto) => texto.trim() === "")).toEqual([]);
  });

  it("el 404 tiene su frase", () => {
    expect(TEXTOS_DEL_SITIO.noEncontrado).toBe("Esta página no existe.");
  });
});
