import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOKENS_QUE_PONE_EL_SITIO } from "@axs/secciones";
import { describe, expect, it } from "vitest";

/**
 * Lo que el sitio le pone a `@axs/secciones` (`packages/secciones/README.md`), para que el proyecto 7 pueda usar secciones de la
 * biblioteca: cada variable de `TOKENS_QUE_PONE_EL_SITIO` está definida, las fuentes por `next/font` (`lib/fuentes.ts`) y los radios y
 * el alto de la cabecera en `:root` de `app/globals.css`. Y el movimiento colapsa con `prefers-reduced-motion`.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FUENTES = readFileSync(join(RAIZ, "lib", "fuentes.ts"), "utf8");
const GLOBALS = readFileSync(join(RAIZ, "app", "globals.css"), "utf8");

describe("las variables que el sitio le pone al paquete", () => {
  it("cada token de la lista está definido, por next/font o en :root", () => {
    const sinDefinir = TOKENS_QUE_PONE_EL_SITIO.filter(
      (token) => !FUENTES.includes(`variable: "${token}"`) && !new RegExp(`^\\s*${token}:`, "m").test(GLOBALS),
    );

    expect(sinDefinir).toEqual([]);
  });
});

describe("el movimiento", () => {
  it("prefers-reduced-motion apaga animaciones y transiciones", () => {
    const bloque = /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?animation:\s*none !important;[\s\S]*?transition:\s*none !important;/;

    expect(GLOBALS).toMatch(bloque);
  });
});
