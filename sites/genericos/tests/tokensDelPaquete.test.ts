import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOKENS_QUE_PONE_EL_SITIO } from "@axs/secciones";
import { describe, expect, it } from "vitest";

/**
 * Lo que la aplicación le pone a `@axs/secciones` (`packages/secciones/README.md`): cada variable de
 * `TOKENS_QUE_PONE_EL_SITIO` está definida acá. Las fuentes las deja `next/font` en `lib/tipografias.ts` (su `variable`); los
 * radios y el alto de la cabecera, `globals.css` en `:root`. A diferencia de Sabrina, sus valores no son los del respaldo
 * de las secciones: el molde de marca personal tiene los suyos (D41), así que solo se exige que estén.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const TIPOGRAFIAS = readFileSync(join(RAIZ, "lib", "tipografias.ts"), "utf8");
const GLOBALS = readFileSync(join(RAIZ, "app", "globals.css"), "utf8");

describe("las variables que la aplicación le pone al paquete", () => {
  it("cada token de la lista está definido, por next/font o en :root", () => {
    const sinDefinir = TOKENS_QUE_PONE_EL_SITIO.filter(
      (token) => !TIPOGRAFIAS.includes(`variable: "${token}"`) && !new RegExp(`^\\s*${token}:`, "m").test(GLOBALS),
    );

    expect(sinDefinir).toEqual([]);
  });

  it("los valores de partida del molde de marca personal (D41)", () => {
    expect(GLOBALS).toMatch(/^\s*--radio-sm:\s*6px;/m);
    expect(GLOBALS).toMatch(/^\s*--radio-lg:\s*14px;/m);
    expect(GLOBALS).toMatch(/^\s*--radio-pill:\s*999px;/m);
    expect(GLOBALS).toMatch(/^\s*--alto-de-cabecera:\s*2rem;/m);
  });
});
