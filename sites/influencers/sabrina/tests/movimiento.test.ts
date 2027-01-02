import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { archivosDe } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";

/**
 * Los estilos de animación en el sitio (diseño, sección 7): `sin-animacion` hace lo mismo que quien pidió menos
 * movimiento. En JavaScript lo decide `useSeMueve` (paquete `@axs/secciones`); en CSS, cada regla de
 * `@media (prefers-reduced-motion: reduce)` tiene su par bajo `[data-movimiento="sin-animacion"]`.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const CARPETAS = ["components", "app", "lib"];
const SELECTOR_DEL_ESTILO = '[data-movimiento="sin-animacion"]';
/**
 * Gana el proveedor más cercano: lo que está dentro de un proveedor de otro estilo que a su vez está dentro de uno de
 * `sin-animacion` no es de `sin-animacion`. Un proveedor de otro estilo que envuelve al de `sin-animacion` no excluye nada.
 */
const FUERA_DE_OTRO_ESTILO = ':not([data-movimiento="sin-animacion"] [data-movimiento]:not([data-movimiento="sin-animacion"]) *)';

/** El selector de menos movimiento como se escribe bajo `sin-animacion`: con el alcance antes del pseudoelemento, si lo hay. */
function conAlcance(selector: string): string {
  const [elemento, pseudo] = selector.split(/(?=::)/);
  return `${SELECTOR_DEL_ESTILO} ${elemento}${FUERA_DE_OTRO_ESTILO}${pseudo ?? ""}`;
}

function leerArchivo(ruta: string): string {
  return readFileSync(join(RAIZ, ruta), "utf8");
}

/** La hoja sin comentarios. */
function sinComentarios(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** El contenido entre llaves que abre en `desde` (la posición de `{`), con las llaves anidadas balanceadas. */
function bloqueDesde(css: string, desde: number): { contenido: string; fin: number } {
  let profundidad = 0;
  for (let i = desde; i < css.length; i++) {
    if (css[i] === "{") profundidad++;
    if (css[i] === "}") {
      profundidad--;
      if (profundidad === 0) return { contenido: css.slice(desde + 1, i), fin: i + 1 };
    }
  }
  throw new Error("Llaves sin cerrar en la hoja de estilos.");
}

interface Regla {
  selectores: string[];
  declaraciones: string;
}

/** Las reglas planas de un trozo de hoja (sin arrobas anidadas), con selectores y declaraciones normalizados. */
function reglasDe(css: string): Regla[] {
  const reglas: Regla[] = [];
  let resto = css;
  while (resto.trim() !== "") {
    const abre = resto.indexOf("{");
    if (abre === -1) break;
    const cabecera = resto.slice(0, abre).trim();
    const { contenido, fin } = bloqueDesde(resto, abre);
    if (!cabecera.startsWith("@")) {
      reglas.push({
        selectores: cabecera.split(",").map((selector) => selector.trim().replace(/\s+/g, " ")),
        declaraciones: contenido.trim().replace(/\s+/g, " "),
      });
    }
    resto = resto.slice(fin);
  }
  return reglas;
}

/** Separa la hoja en lo que está dentro de `@media (prefers-reduced-motion: reduce)` y lo demás. */
function separarMenosMovimiento(css: string): { dentro: Regla[]; fuera: Regla[] } {
  const limpia = sinComentarios(css);
  const dentro: string[] = [];
  let fuera = "";
  let cursor = 0;
  const arranque = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/g;
  for (const coincidencia of limpia.matchAll(arranque)) {
    const abre = coincidencia.index + coincidencia[0].length - 1;
    const { contenido, fin } = bloqueDesde(limpia, abre);
    fuera += limpia.slice(cursor, coincidencia.index);
    dentro.push(contenido);
    cursor = fin;
  }
  fuera += limpia.slice(cursor);
  return { dentro: reglasDe(dentro.join("\n")), fuera: reglasDe(fuera) };
}

/** Los selectores de menos movimiento que no tienen su par bajo `sin-animacion` con las mismas declaraciones. */
function sinPar(css: string): string[] {
  const { dentro, fuera } = separarMenosMovimiento(css);
  return dentro.flatMap((regla) =>
    regla.selectores.filter((selector) => {
      const par = conAlcance(selector);
      return !fuera.some((candidata) => candidata.selectores.includes(par) && candidata.declaraciones === regla.declaraciones);
    }).map((selector) => `${selector} { ${regla.declaraciones} }`),
  );
}

describe("nadie más pregunta al dispositivo", () => {
  it("useReducedMotion y prefers-reduced-motion en JavaScript no aparecen en el sitio (solo en movimiento/seMueve.ts del paquete)", () => {
    const archivos = CARPETAS.flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".ts", ".tsx"]));
    const hallados = archivos
      .map((archivo) => relative(RAIZ, archivo))
      .filter((archivo) => /useReducedMotion|prefers-reduced-motion/.test(leerArchivo(archivo)));

    expect(archivos.length).toBeGreaterThanOrEqual(15);
    expect(hallados).toEqual([]);
  });
});

describe("cada regla de menos movimiento vale también para sin-animacion", () => {
  it("globals.css tiene reglas de menos movimiento que mirar", () => {
    expect(separarMenosMovimiento(leerArchivo("app/globals.css")).dentro.length).toBeGreaterThan(0);
  });

  it("cada selector de @media (prefers-reduced-motion: reduce) tiene su par con [data-movimiento=\"sin-animacion\"] y las mismas declaraciones", () => {
    expect(sinPar(leerArchivo("app/globals.css"))).toEqual([]);
  });

  it("el detector ve una regla sin su par, una con otras declaraciones y una con las dos", () => {
    const sola = "@media (prefers-reduced-motion: reduce) { .a { animation: none !important; } }";
    const distinta = `${sola} ${conAlcance(".a")} { animation: none; }`;
    const completa = `${sola} ${conAlcance(".a")} { animation: none !important; }`;
    const sinAlcance = `${sola} ${SELECTOR_DEL_ESTILO} .a { animation: none !important; }`;

    expect(sinPar(sola)).toEqual([".a { animation: none !important; }"]);
    expect(sinPar(distinta)).toEqual([".a { animation: none !important; }"]);
    expect(sinPar(completa)).toEqual([]);
    // Sin excluir lo que está dentro de un proveedor de otro estilo, el de afuera apagaría el movimiento del de adentro.
    expect(sinPar(sinAlcance)).toEqual([".a { animation: none !important; }"]);
  });

  it("el selector de cada par deja afuera lo que está dentro de un proveedor de otro estilo (gana el más cercano)", () => {
    expect(conAlcance("*")).toBe(`${SELECTOR_DEL_ESTILO} *${FUERA_DE_OTRO_ESTILO}`);
    expect(conAlcance("*::before")).toBe(`${SELECTOR_DEL_ESTILO} *${FUERA_DE_OTRO_ESTILO}::before`);
    const { fuera } = separarMenosMovimiento(leerArchivo("app/globals.css"));
    const pares = fuera.flatMap((regla) => regla.selectores).filter((selector) => selector.startsWith(SELECTOR_DEL_ESTILO));
    expect(pares.length).toBe(3);
    for (const par of pares) expect(par).toContain(FUERA_DE_OTRO_ESTILO);
  });
});

describe("el sitio monta el estilo", () => {
  it("el layout envuelve la página con el estilo de animación del sitio, por encima de Lenis (tests/lenis.test.tsx prueba que Lenis lo respeta)", () => {
    const layout = leerArchivo("app/(sitio)/layout.tsx");

    expect(layout).toMatch(/<ProveedorDeMovimiento estilo=\{ajustes\.estiloDeAnimacion\}>\s*<LenisProvider>/);
  });

  it("la vista al costado monta su scroll suave dentro de su propio proveedor: sigue al estilo que se está eligiendo, no a un layout", () => {
    const vista = leerArchivo("components/VistaDelBorrador.tsx");

    expect(vista).toMatch(/<ProveedorDeMovimiento estilo=\{contenido\.ajustes\.estiloDeAnimacion\}>\s*<LenisProvider>/);
    expect(leerArchivo("app/(vista-previa)/layout.tsx")).not.toContain("LenisProvider");
  });
});
