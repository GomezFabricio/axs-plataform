import path from "node:path";
import { describe, expect, it } from "vitest";
import { carpetaProvisoriaDelEntorno, VARIABLE_DE_LA_CARPETA_PROVISORIA } from "@/seed/decants";

/**
 * `cms:seed` toma la carpeta provisoria de decants de una variable de entorno (D26, ronda 1): desde otra copia del repositorio, que no
 * tiene `.superpowers/`, se le pasa la de la copia principal sin un enlace. Sin la variable, la carga usa la carpeta por omisión.
 */
describe("la carpeta provisoria de cms:seed", () => {
  it("sin la variable, o vacía, no la elige: la carga usa la carpeta por omisión", () => {
    expect(carpetaProvisoriaDelEntorno({})).toBeUndefined();
    expect(carpetaProvisoriaDelEntorno({ [VARIABLE_DE_LA_CARPETA_PROVISORIA]: "  " })).toBeUndefined();
  });

  it("una ruta absoluta queda igual, y una relativa se lee desde donde se escribió el comando", () => {
    expect(carpetaProvisoriaDelEntorno({ [VARIABLE_DE_LA_CARPETA_PROVISORIA]: "/otra/copia/decants-provisorio" })).toBe("/otra/copia/decants-provisorio");
    // Con `pnpm --filter`, el comando corre en `apps/cms`: `INIT_CWD` es la carpeta donde se escribió.
    expect(carpetaProvisoriaDelEntorno({ [VARIABLE_DE_LA_CARPETA_PROVISORIA]: "../material/provisorio", INIT_CWD: "/repo" })).toBe(path.resolve("/repo", "../material/provisorio"));
  });

  it("la variable se llama como dice el runner", () => {
    expect(VARIABLE_DE_LA_CARPETA_PROVISORIA).toBe("CARPETA_PROVISORIA_DE_DECANTS");
  });
});
