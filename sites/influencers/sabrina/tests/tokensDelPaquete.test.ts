import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { RESPALDO_DE_LOS_RADIOS, RESPALDO_DEL_ALTO_DE_CABECERA, TOKENS_QUE_PONE_EL_SITIO } from "@axs/secciones";
import { describe, expect, it } from "vitest";

/**
 * Lo que el sitio le pone a `@axs/secciones` (`packages/secciones/README.md`): cada variable de
 * `TOKENS_QUE_PONE_EL_SITIO` está definida acá. Las fuentes las deja `next/font` en `lib/fuentes.ts` (su `variable`), que usan los dos layouts; los
 * radios y el alto de la cabecera, `globals.css` en `:root`, con el mismo valor que el respaldo que llevan las
 * secciones: así Sabrina se ve igual con o sin el respaldo.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FUENTES = readFileSync(join(RAIZ, "lib", "fuentes.ts"), "utf8");
const GLOBALS = readFileSync(join(RAIZ, "app", "globals.css"), "utf8");

describe("las variables que el sitio le pone al paquete", () => {
  it("cada token de la lista está definido, por next/font o en :root", () => {
    const sinDefinir = TOKENS_QUE_PONE_EL_SITIO.filter((token) => !FUENTES.includes(`variable: "${token}"`) && !new RegExp(`^\\s*${token}:`, "m").test(GLOBALS));

    expect(sinDefinir).toEqual([]);
  });

  it("los radios valen lo que el respaldo de las secciones", () => {
    for (const [token, valor] of Object.entries(RESPALDO_DE_LOS_RADIOS)) {
      expect(GLOBALS, token).toMatch(new RegExp(`^\\s*${token}:\\s*${valor};`, "m"));
    }
  });

  it("el alto de la cabecera vale lo que el respaldo de las secciones", () => {
    expect(GLOBALS).toMatch(new RegExp(`^\\s*--alto-de-cabecera:\\s*${RESPALDO_DEL_ALTO_DE_CABECERA.replace(".", "\\.")};`, "m"));
  });
});
