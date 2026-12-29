import { describe, expect, it } from "vitest";
import { RUTA_DE_ALTAS, RUTA_DE_LA_FICHA_DEL_ALTA, RUTA_DE_PRIMEROS_PASOS, rutaDeLaFichaDelAlta, rutaDelPanel } from "@/panel/rutas";

/** Las direcciones del panel que enlazan los correos del alta, declaradas antes que sus vistas (D74). */

describe("las rutas del alta en el panel", () => {
  it("son las del diseño: la lista, la ficha y «Primeros pasos»", () => {
    expect(RUTA_DE_ALTAS).toBe("/altas");
    expect(RUTA_DE_LA_FICHA_DEL_ALTA).toBe("/altas/:id");
    expect(RUTA_DE_PRIMEROS_PASOS).toBe("/primeros-pasos");
  });

  it("la ficha de un alta cuelga de la lista, con su número", () => {
    expect(rutaDeLaFichaDelAlta(12)).toBe("/altas/12");
    expect(rutaDelPanel("/admin", rutaDeLaFichaDelAlta(12))).toBe("/admin/altas/12");
  });
});
