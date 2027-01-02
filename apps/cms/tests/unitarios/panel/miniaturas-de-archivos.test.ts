import { describe, expect, it } from "vitest";
import { Medios } from "@/collections/Medios";

/**
 * Al elegir una foto ya subida, el listado tiene que mostrar su miniatura: sin ella la persona ve
 * solo títulos y no sabe qué foto elige. Payload dibuja la miniatura en la columna `filename` (y solo
 * si la vista previa está permitida), y esa columna no está entre las primeras cuatro que muestra por
 * defecto cuando la colección tiene `useAsTitle`.
 *
 * Los videos no la llevan: Payload no genera una imagen de un MP4 y la columna solo mostraría un ícono
 * de archivo igual en todas las filas.
 */
describe("el listado de fotos", () => {
  it("permite la vista previa del archivo", () => {
    expect(typeof Medios.upload === "object" && Medios.upload.displayPreview).toBe(true);
  });

  it("muestra la miniatura en la primera columna", () => {
    expect(Medios.admin?.defaultColumns?.[0]).toBe("filename");
  });
});
