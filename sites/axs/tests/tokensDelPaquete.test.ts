import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { TOKENS_QUE_PONE_EL_SITIO } from "@axs/secciones";
import { archivosDe } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";

/**
 * Lo que el sitio le pone a `@axs/secciones` (`packages/secciones/README.md`), para que el proyecto 7 pueda usar secciones de la
 * biblioteca: cada variable de `TOKENS_QUE_PONE_EL_SITIO` está definida, las fuentes por `next/font` (`lib/fuentes.ts`) y los radios y
 * el alto de la cabecera en `:root` de `app/globals.css`. Y el movimiento colapsa con `prefers-reduced-motion`.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FUENTES = readFileSync(join(RAIZ, "lib", "fuentes.ts"), "utf8");
const GLOBALS = readFileSync(join(RAIZ, "app", "globals.css"), "utf8");

/** El código sin comentarios: lo que se explica en prosa no cuenta como una transición. */
function sinComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

/** Lo único que se anima (docs/anti-ia-principios.md): `transform` y `opacity`. */
const ANIMABLES = new Set(["transform", "opacity", "none"]);

/**
 * Una clase de Tailwind de la familia `transition`, en el límite de una clase y tras cualquier cadena de variantes (`hover:`, `md:`,
 * `group-hover/nombre:`, `min-[400px]:`, `data-[x=y]:`, `[&>*]:`) y un `!` opcional (adelante o atrás): el grupo 1 es la utilidad.
 */
const VARIANTE = String.raw`(?:[\w-]+(?:/[\w-]+)?(?:-?\[[^\]\s]*\])?|\[[^\]\s]*\]):`;
const CLASE_DE_TRANSICION = new RegExp(String.raw`(?<=["'\x60\s])(?:${VARIANTE})*!?(transition(?:-[^\s"'\x60:;]+)?)(?=["'\x60\s])(?!\s*:)`, "g");

/**
 * Las transiciones de un código que animan algo que no es `transform` ni `opacity`:
 * - una clase de Tailwind `transition` sola (que anima colores, bordes y sombras), `transition-colors`, `transition-all`,
 *   `transition-shadow`, etc.: solo valen `transition-transform`, `transition-opacity` y `transition-none`;
 * - una declaración `transition:` o `transition-property:` (en una hoja o en un `style`) con otra propiedad, o `all`.
 */
function transicionesProhibidasEn(codigo: string): string[] {
  const limpio = sinComentarios(codigo);
  const clases = [...limpio.matchAll(CLASE_DE_TRANSICION)]
    .filter((coincidencia) => {
      const utilidad = coincidencia[1]!.replace(/!$/, "");
      return !["transition-transform", "transition-opacity", "transition-none"].includes(utilidad) && !/^transition-\[(?:transform|opacity)(?:,(?:transform|opacity))*\]$/.test(utilidad);
    })
    .map((coincidencia) => coincidencia[0]);
  const declaraciones = [...limpio.matchAll(/\btransition(?:-property)?["']?\s*:\s*["']?([^;}"'`\n]+)/g)].flatMap((coincidencia) => {
    const propiedades = coincidencia[1]!.split(",").map((parte) => parte.trim().split(/\s+/)[0]!.replace(/!important$/, ""));
    return propiedades.every((propiedad) => ANIMABLES.has(propiedad)) ? [] : [coincidencia[0].trim()];
  });
  return [...clases, ...declaraciones];
}

describe("las variables que el sitio le pone al paquete", () => {
  it("cada token de la lista está definido, por next/font o en :root", () => {
    const sinDefinir = TOKENS_QUE_PONE_EL_SITIO.filter(
      (token) => !FUENTES.includes(`variable: "${token}"`) && !new RegExp(`^\\s*${token}:`, "m").test(GLOBALS),
    );

    expect(sinDefinir).toEqual([]);
  });
});

describe("el movimiento", () => {
  it("solo se anima transform y opacity: ni transition-colors ni transition-all ni una transición de otra propiedad", () => {
    const hallados = ["app", "components", "lib"]
      .flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".ts", ".tsx", ".css"]))
      .flatMap((archivo) => transicionesProhibidasEn(readFileSync(archivo, "utf8")).map((transicion) => `${relative(RAIZ, archivo)}: ${transicion}`));

    expect(hallados).toEqual([]);
  });

  it("el detector distingue lo permitido de lo prohibido", () => {
    expect(transicionesProhibidasEn('className="transition-colors duration-150"')).toEqual(["transition-colors"]);
    expect(transicionesProhibidasEn('className="a transition-all"')).toEqual(["transition-all"]);
    expect(transicionesProhibidasEn('className="a transition b"')).toEqual(["transition"]);
    expect(transicionesProhibidasEn('className="transition-shadow"')).toEqual(["transition-shadow"]);
    expect(transicionesProhibidasEn(".a { transition: background-color 150ms ease-out; }")).toHaveLength(1);
    expect(transicionesProhibidasEn(".a { transition: opacity 180ms, color 1s; }")).toHaveLength(1);
    expect(transicionesProhibidasEn(".a { transition-property: all; }")).toHaveLength(1);
    expect(transicionesProhibidasEn('style={{ transition: "box-shadow 1s" }}')).toHaveLength(1);
    expect(transicionesProhibidasEn('className="transition-transform transition-opacity transition-[transform,opacity]"')).toEqual([]);
    expect(transicionesProhibidasEn(".a { transition: opacity 180ms ease-out, transform 180ms ease-out; transition: none !important; }")).toEqual([]);
    expect(transicionesProhibidasEn("/* transition-colors */ // transition-all")).toEqual([]);
  });

  it("el detector mira también las clases con variantes de Tailwind y con `!`", () => {
    for (const clase of [
      "hover:transition-colors",
      "md:transition-all",
      "group-hover:transition-colors",
      "group-hover/boton:transition-all",
      "motion-safe:transition-colors",
      "md:hover:transition-shadow",
      "focus-visible:transition",
      "[&>*]:transition-colors",
      "min-[400px]:transition-all",
      "data-[abierto=true]:transition-colors",
      "!transition-colors",
      "hover:!transition-all",
      "transition-colors!",
    ]) {
      expect(transicionesProhibidasEn(`className="p-2 ${clase} m-1"`), clase).toEqual([clase]);
    }
    for (const clase of ["transition-transform", "hover:transition-opacity", "md:hover:transition-[transform,opacity]", "motion-safe:transition-transform", "!transition-none", "transition-transform!"]) {
      expect(transicionesProhibidasEn(`className="p-2 ${clase} m-1"`), clase).toEqual([]);
    }
    expect(transicionesProhibidasEn("@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }")).toEqual([]);
  });

  it("prefers-reduced-motion apaga animaciones y transiciones", () => {
    const bloque = /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?animation:\s*none !important;[\s\S]*?transition:\s*none !important;/;

    expect(GLOBALS).toMatch(bloque);
  });
});
