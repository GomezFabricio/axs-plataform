import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { archivosDe, textosDe } from "./soporte/guardias";

/**
 * Ningún componente del paquete escribe un texto visible: todo llega del CMS (diseño, sección 12, y la restricción
 * global de la biblioteca). Es la misma comprobación que hace el sitio con sus componentes, con el mismo detector
 * (`tests/soporte/guardias.ts`), sobre los que viven acá: cada `.tsx` de `src/`.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

describe("textos escritos en el paquete", () => {
  const archivos = archivosDe(join(RAIZ, "src"), [".tsx"]);

  it("hay componentes que mirar", () => {
    expect(archivos.length).toBeGreaterThanOrEqual(9);
  });

  it("ningún componente escribe un texto visible", () => {
    const escritos = archivos.flatMap((archivo) => textosDe(readFileSync(archivo, "utf8")).map((texto) => `${relative(RAIZ, archivo)}: «${texto}»`));

    expect(escritos).toEqual([]);
  });

  it("el detector ve un texto suelto, uno entre llaves y un atributo visible, y deja pasar lo que no se ve", () => {
    const muestra = `export const A = () => <p title="Un título" aria-label="Cerrar">Hola {"que tal"}<i alt="" />{valor}.</p>;`;

    expect(textosDe(muestra)).toEqual(["Un título", "Hola", "que tal"]);
  });
});
