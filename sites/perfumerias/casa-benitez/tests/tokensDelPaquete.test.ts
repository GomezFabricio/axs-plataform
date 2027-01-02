import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOKENS_QUE_PONE_EL_SITIO } from "@axs/secciones";
import { describe, expect, it } from "vitest";

/**
 * Copiado de `sites/influencers/sabrina/tests/tokensDelPaquete.test.ts` (D36), con los valores propios de la demo.
 *
 * Lo que el sitio le pone a `@axs/secciones` (`packages/secciones/README.md`): cada variable de `TOKENS_QUE_PONE_EL_SITIO` está
 * definida acá. Las fuentes las deja `next/font` en `lib/fuentes.ts` (su `variable`), que usan los dos layouts; los radios y el alto
 * de la cabecera, `globals.css` en `:root`. Como en la aplicación genérica, los valores no son los del respaldo de las secciones: la
 * demo tiene esquinas secas, que acompañan al Caslon de los títulos (D67).
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FUENTES = readFileSync(join(RAIZ, "lib", "fuentes.ts"), "utf8");
const GLOBALS = readFileSync(join(RAIZ, "app", "globals.css"), "utf8");

describe("las variables que el sitio le pone al paquete", () => {
  it("cada token de la lista está definido, por next/font o en :root", () => {
    const sinDefinir = TOKENS_QUE_PONE_EL_SITIO.filter((token) => !FUENTES.includes(`variable: "${token}"`) && !new RegExp(`^\\s*${token}:`, "m").test(GLOBALS));

    expect(sinDefinir).toEqual([]);
  });

  it("los radios de la demo y la cabecera en el flujo de la página", () => {
    expect(GLOBALS).toMatch(/^\s*--radio-sm:\s*2px;/m);
    expect(GLOBALS).toMatch(/^\s*--radio-lg:\s*2px;/m);
    expect(GLOBALS).toMatch(/^\s*--radio-pill:\s*2px;/m);
    expect(GLOBALS).toMatch(/^\s*--alto-de-cabecera:\s*2rem;/m);
  });
});
