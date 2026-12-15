import { describe, expect, it } from "vitest";
import { Medios } from "@/collections/Medios";
import { Videos } from "@/collections/Videos";

/**
 * Al elegir un archivo ya subido, el listado tiene que mostrar su miniatura: sin ella la persona ve
 * solo títulos y no sabe qué foto o qué video elige. Payload dibuja la miniatura en la columna
 * `filename` (y solo si la vista previa está permitida), y esa columna no está entre las primeras
 * cuatro que muestra por defecto cuando la colección tiene `useAsTitle`.
 */
describe.each([
  ["fotos", Medios],
  ["videos", Videos],
])("el listado de %s", (_nombre, coleccion) => {
  it("permite la vista previa del archivo", () => {
    expect(typeof coleccion.upload === "object" && coleccion.upload.displayPreview).toBe(true);
  });

  it("muestra la miniatura en la primera columna", () => {
    expect(coleccion.admin?.defaultColumns?.[0]).toBe("filename");
  });
});
