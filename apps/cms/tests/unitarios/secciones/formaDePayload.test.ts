import { describe, expect, it } from "vitest";
import { enFormaDePayload } from "@/secciones/formaDePayload";

/**
 * Un valor del contrato en la forma de Payload: una lista de textos sueltos pasa a filas `{ texto }`, salvo la lista de opciones de
 * un `select` de varias opciones (los grupos de filtros del catálogo), que Payload guarda como lista de textos.
 */
describe("enFormaDePayload", () => {
  it("una lista de textos sueltos pasa a filas con su texto", async () => {
    expect(await enFormaDePayload({ marcas: ["Dulces del Oeste", "Hotel Casa Grande"] })).toEqual({ marcas: [{ texto: "Dulces del Oeste" }, { texto: "Hotel Casa Grande" }] });
  });

  it("los grupos de filtros de un catálogo quedan como lista de opciones, en su orden", async () => {
    expect(await enFormaDePayload({ titulo: "Los perfumes", gruposDeFiltros: ["momento", "casa", "familia"] })).toEqual({
      titulo: "Los perfumes",
      gruposDeFiltros: ["momento", "casa", "familia"],
    });
  });
});
