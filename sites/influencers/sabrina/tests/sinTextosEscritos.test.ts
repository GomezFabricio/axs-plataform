import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Ningún componente del sitio escribe un texto visible: todo llega del CMS (diseño, sección 12, y la restricción
 * global de la biblioteca). Se lee cada archivo `.tsx` de `components/` y `app/` con el analizador de TypeScript
 * y se buscan los textos que una persona vería: texto suelto entre etiquetas, una cadena escrita dentro de las
 * llaves de un hijo, y los atributos `placeholder`, `title` y `alt` con texto escrito. Las etiquetas de
 * accesibilidad (`aria-label`) quedan permitidas: describen un control, no se ven y no cambian entre clientas
 * (D36). Un texto sin letras (un punto, una coma) no cuenta.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const CARPETAS = ["components", "app"];
const ATRIBUTOS_VISIBLES = new Set(["placeholder", "title", "alt"]);

/**
 * Lo que todavía no tiene lugar en el contrato. `PasarelaReels.tsx` dice "Ver en Instagram" en el enlace de cada
 * reel y la acción de un reel (`accion`) es solo una dirección, sin texto. Pasarlo al CMS pide un campo nuevo en
 * el contrato, en el bloque y en la copia: queda anotado en D83 y el test se asegura de que esta lista no guarde
 * nada que ya no esté en el código.
 */
const PENDIENTES_DEL_CONTRATO = [{ archivo: "components/PasarelaReels.tsx", texto: "Ver en Instagram" }];

function archivosTsx(carpeta: string): string[] {
  return readdirSync(join(RAIZ, carpeta), { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return archivosTsx(ruta);
    return entrada.name.endsWith(".tsx") ? [ruta] : [];
  });
}

const TIENE_LETRAS = /\p{L}/u;

/** Los textos visibles escritos en un código TSX, sin espacios sobrantes. */
function textosDe(codigo: string): string[] {
  const fuente = ts.createSourceFile("componente.tsx", codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const textos: string[] = [];

  function visitar(nodo: ts.Node): void {
    if (ts.isJsxText(nodo)) {
      const texto = nodo.getText(fuente).replace(/\s+/g, " ").trim();
      if (TIENE_LETRAS.test(texto)) textos.push(texto);
    } else if (ts.isJsxExpression(nodo) && (ts.isJsxElement(nodo.parent) || ts.isJsxFragment(nodo.parent))) {
      // `{"Hola"}` como hijo: un texto escrito con otra forma.
      const dentro = nodo.expression;
      if (dentro && (ts.isStringLiteral(dentro) || ts.isNoSubstitutionTemplateLiteral(dentro)) && TIENE_LETRAS.test(dentro.text)) {
        textos.push(dentro.text.trim());
      }
    } else if (ts.isJsxAttribute(nodo) && ATRIBUTOS_VISIBLES.has(nodo.name.getText(fuente))) {
      const valor = nodo.initializer;
      if (valor && ts.isStringLiteral(valor) && TIENE_LETRAS.test(valor.text)) textos.push(valor.text.trim());
    }
    ts.forEachChild(nodo, visitar);
  }
  visitar(fuente);
  return textos;
}

function textosEscritosEn(archivo: string): string[] {
  return textosDe(readFileSync(join(RAIZ, archivo), "utf8"));
}

describe("textos escritos en el sitio", () => {
  const archivos = CARPETAS.flatMap(archivosTsx);

  it("hay componentes que mirar", () => {
    expect(archivos.length).toBeGreaterThan(10);
  });

  it("ningún componente escribe un texto visible", () => {
    const escritos = archivos.flatMap((archivo) =>
      textosEscritosEn(archivo)
        .filter((texto) => !PENDIENTES_DEL_CONTRATO.some((pendiente) => pendiente.archivo === archivo && pendiente.texto === texto))
        .map((texto) => `${archivo}: «${texto}»`),
    );

    expect(escritos).toEqual([]);
  });

  it("lo pendiente del contrato sigue escrito donde dice la lista", () => {
    for (const { archivo, texto } of PENDIENTES_DEL_CONTRATO) {
      expect(textosEscritosEn(archivo), `${archivo} ya no escribe «${texto}»: sacarlo de la lista`).toContain(texto);
    }
  });

  it("el detector ve un texto suelto, uno entre llaves y un atributo visible, y deja pasar lo que no se ve", () => {
    const muestra = `export const A = () => <p title="Un título" aria-label="Cerrar">Hola {"que tal"}<i alt="" />{valor}.</p>;`;

    expect(textosDe(muestra)).toEqual(["Un título", "Hola", "que tal"]);
  });
});
