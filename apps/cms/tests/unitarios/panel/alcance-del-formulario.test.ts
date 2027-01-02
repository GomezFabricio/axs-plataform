import type { Option, PayloadRequest, SelectField } from "payload";
import { describe, expect, it } from "vitest";
import { Usuarios } from "@/collections/Usuarios";

/**
 * Las opciones de alcance que ofrece el formulario de una persona: quien es de un cliente nunca
 * puede tener alcance «todas» (lo rechaza el servidor), así que el formulario no lo ofrece.
 */

const campo = Usuarios.fields.find((f): f is SelectField => "name" in f && f.name === "alcance" && f.type === "select");

function valoresOfrecidos(tipo: unknown): unknown[] {
  const opciones = campo?.filterOptions?.({
    data: { tipo },
    siblingData: { tipo },
    options: campo.options,
    req: {} as PayloadRequest,
  }) as Option[] | undefined;
  return (opciones ?? campo?.options ?? []).map((o) => (typeof o === "string" ? o : o.value));
}

describe("opciones de alcance según el tipo de la persona", () => {
  it("quien es de un cliente no tiene la opción «todas»", () => {
    expect(valoresOfrecidos("clienta")).toEqual(["asignadas"]);
  });

  it("quien es de Axs conserva las dos opciones", () => {
    expect(valoresOfrecidos("axs")).toEqual(["todas", "asignadas"]);
  });

  it("sin un tipo conocido ofrece las dos y deja que decida el servidor", () => {
    expect(valoresOfrecidos(undefined)).toEqual(["todas", "asignadas"]);
  });
});
