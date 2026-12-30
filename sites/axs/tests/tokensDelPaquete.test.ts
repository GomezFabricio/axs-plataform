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

/**
 * Lo único que se anima (docs/anti-ia-principios.md): `transform` y `opacity`. `visibility` también puede ir en una transición porque no se
 * interpola: cambia de una vez, y la transición solo dice cuándo (el muestrario la oculta al terminar el fundido de opacidad, D114).
 */
const ANIMABLES = new Set(["transform", "opacity", "visibility", "none"]);

/**
 * La utilidad de una clase de Tailwind: lo que queda después del último `:` que no está dentro de `[...]` ni de `(...)` (las variantes
 * van delante: `hover:`, `@md:`, `*:`, `@container/main:hover:`, `[&_a]:`), sin el `!` de adelante ni el de atrás. No se enumera la
 * sintaxis de las variantes: se corta por el último separador.
 */
function utilidadDe(clase: string): string {
  let profundidad = 0;
  let inicio = 0;
  for (let i = 0; i < clase.length; i++) {
    const letra = clase[i];
    if (letra === "[" || letra === "(") profundidad++;
    else if (letra === "]" || letra === ")") profundidad = Math.max(0, profundidad - 1);
    else if (letra === ":" && profundidad === 0) inicio = i + 1;
  }
  return clase.slice(inicio).replace(/^!/, "").replace(/!$/, "");
}

/** Si la utilidad anima algo que no es `transform` ni `opacity`: `transition`, `-all`, `-colors`, `-shadow` o una propiedad arbitraria. */
function esUnaTransicionProhibida(utilidad: string): boolean {
  if (["transition", "transition-all", "transition-colors", "transition-shadow"].includes(utilidad)) return true;
  const arbitraria = /^transition-[[(](.*)[\])]$/.exec(utilidad);
  return arbitraria !== null && !arbitraria[1]!.split(",").every((propiedad) => propiedad === "transform" || propiedad === "opacity");
}

/**
 * Las transiciones de un código que animan algo que no es `transform` ni `opacity`:
 * - una clase de Tailwind `transition` sola (que anima colores, bordes y sombras), `transition-colors`, `transition-all`,
 *   `transition-shadow`, etc.: solo valen `transition-transform`, `transition-opacity` y `transition-none`;
 * - una declaración `transition:` o `transition-property:` (en una hoja o en un `style`) con otra propiedad, o `all`.
 */
function transicionesProhibidasEn(codigo: string): string[] {
  const limpio = sinComentarios(codigo);
  const clases = limpio.split(/[\s"'`]+/).filter((clase) => esUnaTransicionProhibida(utilidadDe(clase)));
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
      "@md:transition-all",
      "*:transition-colors",
      "@container/main:hover:transition-colors",
      "[&_a]:transition-colors",
      "transition-[color,opacity]",
      "hover:transition-(--propiedades)",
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
