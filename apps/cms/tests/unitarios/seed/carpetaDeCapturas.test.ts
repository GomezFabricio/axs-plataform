import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { CARPETA_DE_CAPTURAS_POR_OMISION, VARIABLE_DE_LA_CARPETA_DE_CAPTURAS, carpetaDeCapturasDelEntorno } from "@/seed/sitioDeAxs";

/**
 * `cms:seed` toma la carpeta de capturas del sitio de Axs de una variable de entorno, como la de decants (`carpetaProvisoria.test.ts`): desde otra
 * copia del repositorio, que no tiene la salida del script de la tarea 8, se le pasa la de la copia principal. Sin la variable, la carga usa la
 * carpeta por omisión si existe y, si no, las fotos de prueba. Una carpeta pedida que no existe frena antes de conectarse a la base: una ruta
 * mal escrita no puede cambiar en silencio las capturas reales por las de prueba.
 */

const temporales: string[] = [];
afterEach(() => {
  for (const carpeta of temporales.splice(0)) rmSync(carpeta, { recursive: true, force: true });
});

function carpetaTemporal(): string {
  const creada = mkdtempSync(path.join(tmpdir(), "capturas-de-axs-"));
  temporales.push(creada);
  return creada;
}

describe("la carpeta de capturas de cms:seed", () => {
  it("sin la variable, o vacía, es la carpeta por omisión si existe y, si no, ninguna", () => {
    const esperada = existsSync(CARPETA_DE_CAPTURAS_POR_OMISION) ? CARPETA_DE_CAPTURAS_POR_OMISION : undefined;
    expect(carpetaDeCapturasDelEntorno({})).toBe(esperada);
    expect(carpetaDeCapturasDelEntorno({ [VARIABLE_DE_LA_CARPETA_DE_CAPTURAS]: "  " })).toBe(esperada);
  });

  it("una ruta absoluta queda igual, y una relativa se lee desde donde se escribió el comando", () => {
    const absoluta = carpetaTemporal();
    expect(carpetaDeCapturasDelEntorno({ [VARIABLE_DE_LA_CARPETA_DE_CAPTURAS]: absoluta })).toBe(absoluta);
    // Con `pnpm --filter`, el comando corre en `apps/cms`: `INIT_CWD` es la carpeta donde se escribió.
    const base = carpetaTemporal();
    mkdirSync(path.join(base, "material", "capturas"), { recursive: true });
    expect(carpetaDeCapturasDelEntorno({ [VARIABLE_DE_LA_CARPETA_DE_CAPTURAS]: "material/capturas", INIT_CWD: base })).toBe(path.join(base, "material", "capturas"));
  });

  it("una carpeta pedida que no existe frena con un error que dice cuál y qué hacer", () => {
    const inexistente = path.join(carpetaTemporal(), "no-existe");
    expect(() => carpetaDeCapturasDelEntorno({ [VARIABLE_DE_LA_CARPETA_DE_CAPTURAS]: inexistente })).toThrow(
      `${VARIABLE_DE_LA_CARPETA_DE_CAPTURAS} pide ${inexistente}, que no existe. Corregí la ruta, o sacá la variable para usar la carpeta por omisión.`,
    );
  });

  it("la variable se llama como dice el runner", () => {
    expect(VARIABLE_DE_LA_CARPETA_DE_CAPTURAS).toBe("CARPETA_DE_CAPTURAS_DE_AXS");
  });
});
