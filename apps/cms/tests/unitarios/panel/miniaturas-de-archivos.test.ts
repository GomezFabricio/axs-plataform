import { describe, expect, it } from "vitest";
import { Medios } from "@/collections/Medios";
import { Videos } from "@/collections/Videos";

/**
 * Al elegir una foto ya subida, el listado tiene que mostrar su miniatura: sin ella la persona ve
 * solo títulos y no sabe qué foto elige. Payload dibuja la miniatura en la columna `filename` (y solo
 * si la vista previa está permitida), y esa columna no está entre las primeras cuatro que muestra por
 * defecto cuando la colección tiene `useAsTitle`.
 */
describe("el listado de fotos", () => {
  it("permite la vista previa del archivo", () => {
    expect(typeof Medios.upload === "object" && Medios.upload.displayPreview).toBe(true);
  });

  it("muestra la miniatura en la primera columna", () => {
    expect(Medios.admin?.defaultColumns?.[0]).toBe("filename");
  });
});

/**
 * Los videos tampoco tienen miniatura de Payload (no genera una imagen de un MP4: su columna `filename` mostraría un
 * ícono de archivo igual en todas las filas), así que la lleva un campo propio, `miniatura`, que toma el navegador
 * (tarea 18b, DP27). En el listado va primero, con su propia celda.
 */
describe("el listado de videos", () => {
  it("muestra la miniatura en la primera columna", () => {
    expect(Videos.admin?.defaultColumns?.[0]).toBe("miniatura");
  });

  it("dibuja esa columna con la celda de la miniatura", () => {
    const campo = Videos.fields.find((candidato) => "name" in candidato && candidato.name === "miniatura");
    expect(campo?.admin?.components?.Cell).toBe("/src/panel/campos/CeldaDeMiniatura#CeldaDeMiniatura");
  });
});
