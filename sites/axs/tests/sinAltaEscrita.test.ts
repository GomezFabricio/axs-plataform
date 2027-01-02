import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { describe, expect, it } from "vitest";
import { LIB_DE_LA_VIDRIERA, RAIZ_DEL_SITIO, archivosDeLaVidriera } from "./soporte/vidriera";

/**
 * Ninguna dirección del alta escrita en la vidriera (sección 9, restricción global): todo botón la arma con `direccionDelAlta` y un
 * pedido de `PEDIDOS_DE_LA_VIDRIERA`. Mira los archivos del 7, no el pie del 6 (escribe `/alta/condiciones`) ni `lib/alta/` (D56).
 * Importar un módulo de `lib/alta/` no es una dirección: el camino del módulo no empieza con `/alta`.
 */

const ALTA_ESCRITA = /(?<![\w.@-])\/alta(?![\w-])/;

describe("ningún /alta escrito", () => {
  it("ningún /alta escrito en los archivos del 7", () => {
    const hallados = archivosDeLaVidriera().flatMap((archivo) =>
      readFileSync(archivo, "utf8")
        .split("\n")
        .filter((linea) => ALTA_ESCRITA.test(linea))
        .map((linea) => `${relative(RAIZ_DEL_SITIO, archivo)}: ${linea.trim()}`),
    );

    expect(hallados).toEqual([]);
  });

  it("el detector encuentra una dirección del alta y deja pasar los módulos de lib/alta", () => {
    for (const linea of ['href="/alta"', 'href="/alta?plan=generico"', "`/alta/condiciones`", "const a = '/alta/x';"]) expect(ALTA_ESCRITA.test(linea), linea).toBe(true);
    for (const linea of ['import { x } from "@/lib/alta/direccion";', 'import { y } from "./alta/opciones";', "leerLasOpcionesDelAlta", "/altas/opciones"]) {
      expect(ALTA_ESCRITA.test(linea), linea).toBe(false);
    }
  });

  it("mira los archivos que suma el 7", () => {
    const archivos = archivosDeLaVidriera().map((archivo) => relative(RAIZ_DEL_SITIO, archivo));

    expect(archivos).toEqual(expect.arrayContaining(["app/(vidriera)/layout.tsx", "components/vidriera/BotonAlAlta.tsx", ...LIB_DE_LA_VIDRIERA.map((nombre) => `lib/${nombre}.ts`)]));
  });
});
