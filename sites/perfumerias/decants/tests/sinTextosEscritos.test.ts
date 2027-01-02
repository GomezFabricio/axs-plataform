import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { archivosDe, textosDe } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";

/**
 * Copiado de `sites/perfumerias/casa-benitez/tests/sinTextosEscritos.test.ts` (D18, D36).
 *
 * Ningún componente del sitio escribe un texto visible: todo llega del CMS (diseño, sección 12, y la restricción
 * global de la biblioteca). Se lee cada archivo `.tsx` de `components/` y `app/` con el detector del paquete
 * (`@axs/secciones/guardias`, el mismo que vigila las secciones de catálogo): texto suelto entre etiquetas, una
 * cadena escrita dentro de las llaves de un hijo, y los atributos `placeholder`, `title` y `alt` con texto. Las
 * etiquetas de accesibilidad (`aria-label`) quedan permitidas (D36).
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const CARPETAS = ["components", "app"];

/** Los `.tsx` que tiene el sitio hoy (las secciones viven en el paquete): si baja, se quitó uno. */
const COMPONENTES_DEL_SITIO = 18;

describe("textos escritos en el sitio", () => {
  const archivos = CARPETAS.flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".tsx"]));

  it("hay componentes que mirar", () => {
    expect(archivos.length).toBeGreaterThanOrEqual(COMPONENTES_DEL_SITIO);
  });

  it("ningún componente escribe un texto visible", () => {
    const escritos = archivos.flatMap((archivo) => textosDe(readFileSync(archivo, "utf8")).map((texto) => `${relative(RAIZ, archivo)}: «${texto}»`));

    expect(escritos).toEqual([]);
  });
});
