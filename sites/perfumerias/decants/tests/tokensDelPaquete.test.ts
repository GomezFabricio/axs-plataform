import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOKENS_QUE_PONE_EL_SITIO } from "@axs/secciones";
import { describe, expect, it } from "vitest";

/**
 * Copiado de `sites/perfumerias/casa-benitez/tests/tokensDelPaquete.test.ts` (D18, D36), con los valores propios del sitio de decants.
 *
 * Lo que el sitio le pone a `@axs/secciones` (`packages/secciones/README.md`): cada variable de `TOKENS_QUE_PONE_EL_SITIO` está
 * definida acá. Las fuentes las deja `next/font` en `lib/fuentes.ts` (su `variable`), que usan los dos layouts; los radios y el alto
 * de la cabecera, `globals.css` en `:root`. Como en la aplicación genérica, los valores no son los del respaldo de las secciones (12, 20 y
 * 999 px): el sitio tiene esquinas suaves y botones apenas redondeados, no en píldora.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FUENTES = readFileSync(join(RAIZ, "lib", "fuentes.ts"), "utf8");
const GLOBALS = readFileSync(join(RAIZ, "app", "globals.css"), "utf8");

describe("las variables que el sitio le pone al paquete", () => {
  it("cada token de la lista está definido, por next/font o en :root", () => {
    const sinDefinir = TOKENS_QUE_PONE_EL_SITIO.filter((token) => !FUENTES.includes(`variable: "${token}"`) && !new RegExp(`^\\s*${token}:`, "m").test(GLOBALS));

    expect(sinDefinir).toEqual([]);
  });

  it("los radios del sitio (suaves, sin píldora) y el alto de la cabecera pegada arriba (76 px, la de la maqueta v5)", () => {
    expect(GLOBALS).toMatch(/^\s*--radio-sm:\s*4px;/m);
    expect(GLOBALS).toMatch(/^\s*--radio-lg:\s*12px;/m);
    expect(GLOBALS).toMatch(/^\s*--radio-pill:\s*6px;/m);
    expect(GLOBALS).toMatch(/^\s*--alto-minimo-de-cabecera:\s*76px;/m);
    expect(GLOBALS).toMatch(/^\s*--alto-de-cabecera:\s*var\(--alto-minimo-de-cabecera\);/m);
  });
});
