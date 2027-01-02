import { CLAVES_DE_MOLDE_GENERICO, COLORES_DE_LAS_PALETAS_DEL_ALTA, PALETAS_DEL_ALTA } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { PALETAS } from "../src/paletas";

/**
 * El alta elige la paleta más cercana con el fondo y el acento de cada una, que repite en `@axs/cms-client` porque este paquete
 * depende de aquel y no al revés (D70). Esta comparación es lo que impide que las copias se queden atrás de la paleta.
 */
describe("los colores de las paletas del alta", () => {
  it("son los de la paleta de cada una, fondo y acento", () => {
    for (const [clave, colores] of Object.entries(COLORES_DE_LAS_PALETAS_DEL_ALTA)) {
      const paleta = PALETAS[clave as keyof typeof COLORES_DE_LAS_PALETAS_DEL_ALTA];
      expect(paleta, `la paleta «${clave}» existe`).toBeDefined();
      expect(colores, `la paleta «${clave}»`).toEqual({ fondo: paleta!.fondo, acento: paleta!.acento });
    }
  });

  it("cubren cada paleta que ofrece un molde genérico", () => {
    // Cada molde genérico tiene sus paletas en el alta, comercios incluido.
    expect(Object.keys(PALETAS_DEL_ALTA)).toEqual([...CLAVES_DE_MOLDE_GENERICO]);
    for (const paletas of Object.values(PALETAS_DEL_ALTA)) {
      for (const clave of paletas) expect(Object.keys(COLORES_DE_LAS_PALETAS_DEL_ALTA)).toContain(clave);
    }
  });
});
