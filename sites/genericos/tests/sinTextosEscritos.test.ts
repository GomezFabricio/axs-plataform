import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { archivosDe, textosDe } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";

/**
 * Ningún componente de la aplicación genérica escribe un texto visible: todo llega del CMS, y los pocos que la aplicación
 * escribe porque no hay CMS del cual leerlos (el 404) viven en `lib/textosDeLaAplicacion.ts` (DP13, D37). Se lee cada
 * `.tsx` de `components/` y `app/` con el detector del paquete (`@axs/secciones/guardias`), sin excepciones.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const CARPETAS = ["components", "app"];

/** Los `.tsx` que tiene la aplicación hoy: si baja, se quitó uno (y el detector miraría menos). */
const COMPONENTES_DE_LA_APLICACION = 10;

describe("textos escritos en la aplicación genérica", () => {
  const archivos = CARPETAS.flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".tsx"]));

  it("hay componentes que mirar", () => {
    expect(archivos.length).toBeGreaterThanOrEqual(COMPONENTES_DE_LA_APLICACION);
  });

  it("ningún componente escribe un texto visible", () => {
    const escritos = archivos.flatMap((archivo) => textosDe(readFileSync(archivo, "utf8")).map((texto) => `${relative(RAIZ, archivo)}: «${texto}»`));

    expect(escritos).toEqual([]);
  });
});
