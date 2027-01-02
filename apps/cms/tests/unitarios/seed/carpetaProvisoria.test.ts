import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { carpetaProvisoriaDelEntorno, VARIABLE_DE_LA_CARPETA_PROVISORIA } from "@/seed/decants";

/**
 * `cms:seed` toma la carpeta provisoria de decants de una variable de entorno (D26, ronda 1): desde otra copia del repositorio, que no
 * tiene `.superpowers/`, se le pasa la de la copia principal sin un enlace. Sin la variable, la carga usa la carpeta por omisión (y si
 * esa no está, los perfumes de prueba, como siempre). Una carpeta pedida que no sirve frena antes de cargar nada: una ruta mal escrita
 * no puede cambiar el catálogo real por los perfumes de prueba.
 */

const temporales: string[] = [];
afterEach(() => {
  for (const carpeta of temporales.splice(0)) rmSync(carpeta, { recursive: true, force: true });
});

/** Una carpeta temporal, con `catalogo.json` o sin él. */
function carpeta({ conCatalogo }: { conCatalogo: boolean }): string {
  const creada = mkdtempSync(path.join(tmpdir(), "decants-provisorio-"));
  temporales.push(creada);
  if (conCatalogo) writeFileSync(path.join(creada, "catalogo.json"), "[]");
  return creada;
}

describe("la carpeta provisoria de cms:seed", () => {
  it("sin la variable, o vacía, no la elige: la carga usa la carpeta por omisión", () => {
    expect(carpetaProvisoriaDelEntorno({})).toBeUndefined();
    expect(carpetaProvisoriaDelEntorno({ [VARIABLE_DE_LA_CARPETA_PROVISORIA]: "  " })).toBeUndefined();
  });

  it("una ruta absoluta queda igual, y una relativa se lee desde donde se escribió el comando", () => {
    const absoluta = carpeta({ conCatalogo: true });
    expect(carpetaProvisoriaDelEntorno({ [VARIABLE_DE_LA_CARPETA_PROVISORIA]: absoluta })).toBe(absoluta);
    // Con `pnpm --filter`, el comando corre en `apps/cms`: `INIT_CWD` es la carpeta donde se escribió.
    const base = carpeta({ conCatalogo: false });
    mkdirSync(path.join(base, "material", "provisorio"), { recursive: true });
    writeFileSync(path.join(base, "material", "provisorio", "catalogo.json"), "[]");
    expect(carpetaProvisoriaDelEntorno({ [VARIABLE_DE_LA_CARPETA_PROVISORIA]: "material/provisorio", INIT_CWD: base })).toBe(path.join(base, "material", "provisorio"));
  });

  it("una carpeta pedida que no existe, o que no tiene catalogo.json, frena con un error que dice cuál y qué hacer", () => {
    const inexistente = path.join(carpeta({ conCatalogo: false }), "no-existe");
    expect(() => carpetaProvisoriaDelEntorno({ [VARIABLE_DE_LA_CARPETA_PROVISORIA]: inexistente })).toThrow(
      `${VARIABLE_DE_LA_CARPETA_PROVISORIA} pide ${inexistente}, que no existe. Corregí la ruta, o sacá la variable para usar la carpeta por omisión.`,
    );
    const sinCatalogo = carpeta({ conCatalogo: false });
    expect(() => carpetaProvisoriaDelEntorno({ [VARIABLE_DE_LA_CARPETA_PROVISORIA]: sinCatalogo })).toThrow(
      `${VARIABLE_DE_LA_CARPETA_PROVISORIA} pide ${sinCatalogo}, que no tiene catalogo.json. Corregí la ruta, o sacá la variable para usar la carpeta por omisión.`,
    );
  });

  it("la variable se llama como dice el runner", () => {
    expect(VARIABLE_DE_LA_CARPETA_PROVISORIA).toBe("CARPETA_PROVISORIA_DE_DECANTS");
  });
});
