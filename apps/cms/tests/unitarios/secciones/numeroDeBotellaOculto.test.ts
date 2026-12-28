import { describe, expect, it } from "vitest";
import type { Field } from "payload";
import { Productos } from "@/collections/Productos";

/**
 * El número de botella (D29 del rediseño de los sitios): ningún sitio lo dibuja, así que el panel no lo ofrece. El campo sigue en la
 * colección (sin migración) y la API lo acepta como antes: eso lo prueban `productos-de-decants.test.ts` y los de las migraciones.
 */
describe("el campo «número de botella» del producto", () => {
  const campo = Productos.fields.find((candidato): candidato is Field & { name: string; admin?: { hidden?: boolean } } => "name" in candidato && candidato.name === "numeroDeBotella");

  it("sigue en la colección, escondido en el panel", () => {
    expect(campo).toBeDefined();
    expect(campo?.admin?.hidden).toBe(true);
  });
});
