import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { RAIZ_DEL_SITIO, archivosDeLaVidriera } from "./soporte/vidriera";

/**
 * Ningún precio escrito en la vidriera (restricción global, D7): todo monto sale de `obtenerPrecios()`. Se busca un signo de pesos
 * seguido de un número (no `$` a secas, que encuentra cada `${` de una plantilla, D47), los precios de la lista de partida y cualquier
 * número de cinco cifras o más, o con puntos de miles. Mira los archivos del proyecto 7 y los textos de `lib/textos.ts`.
 */

const MONTO_CON_SIGNO = /\$\s?\d/;
const PRECIOS_DE_LA_LISTA = /29\.?900|49\.?900|300\.?000|287\.?040|479\.?040/;
const CINCO_CIFRAS_O_MAS = /(?<![\w#-])\d{5,}(?![\w-])/;
const CON_PUNTOS_DE_MILES = /(?<![\w.])\d{1,3}(?:\.\d{3})+(?![\w.])/;

function montosEn(fuente: string, patrones: readonly RegExp[]): string[] {
  return fuente.split("\n").filter((linea) => patrones.some((patron) => patron.test(linea)));
}

describe("ningún precio escrito en la vidriera", () => {
  it("ningún monto escrito en los archivos del 7", () => {
    const hallados = archivosDeLaVidriera().flatMap((archivo) =>
      montosEn(readFileSync(archivo, "utf8"), [MONTO_CON_SIGNO, PRECIOS_DE_LA_LISTA, CINCO_CIFRAS_O_MAS, CON_PUNTOS_DE_MILES]).map(
        (linea) => `${relative(RAIZ_DEL_SITIO, archivo)}: ${linea.trim()}`,
      ),
    );

    expect(hallados).toEqual([]);
  });

  it("ningún monto en los textos del sitio", () => {
    // El teléfono de ejemplo del alta tiene siete cifras: acá se buscan solo los montos.
    expect(montosEn(readFileSync(join(RAIZ_DEL_SITIO, "lib", "textos.ts"), "utf8"), [MONTO_CON_SIGNO, PRECIOS_DE_LA_LISTA])).toEqual([]);
  });

  it("el detector encuentra lo que busca", () => {
    const patrones = [MONTO_CON_SIGNO, PRECIOS_DE_LA_LISTA, CINCO_CIFRAS_O_MAS, CON_PUNTOS_DE_MILES];
    for (const linea of ["Cuesta $ 18.000", "cuesta $18", "precio: 29900", "mensual: 25000,", "{ monto: 1.500 }", "Desde 1.200.000"]) {
      expect(montosEn(linea, patrones), linea).toHaveLength(1);
    }
    for (const linea of ["`${monto} por mes`", "transition: 260ms", "#1C3AA0", "max-[760px]:hidden", "60_000", "version 1.2.3"]) {
      expect(montosEn(linea, patrones), linea).toEqual([]);
    }
  });
});
