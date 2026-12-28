import type { GroupField, TextField } from "payload";
import { describe, expect, it } from "vitest";
import { CAMPOS_DE_AJUSTES } from "@/secciones/ajustes";

/**
 * Los textos de las fotos ilustrativas en el panel y al publicar (D8 y D11 del rediseño): en todo molde con productos se ven
 * obligatorios, con su asterisco, y se piden al publicar; solo el molde que acepta las ilustrativas en todo el sitio (decants) los
 * deja vacíos. Lo que se prueba es la configuración del campo y su validación, la misma que corre en el panel y en el servidor.
 */

const grupo = CAMPOS_DE_AJUSTES.find((campo) => "name" in campo && campo.name === "textosDeFotos") as GroupField;
const campos = grupo.fields as TextField[];

/** Lo mínimo que el validador de texto de Payload lee de la petición: la traducción devuelve la clave. */
const REQ = { payload: { config: {} }, t: (clave: string) => clave };

function validar(campo: TextField, valor: unknown, molde: string): true | string {
  const validacion = campo.validate as (valor: unknown, opciones: Record<string, unknown>) => true | string;
  return validacion(valor, { data: { molde }, siblingData: {}, req: REQ, required: campo.required, maxLength: campo.maxLength });
}

describe("los textos de las fotos ilustrativas", () => {
  it("se ven obligatorios en el panel: los dos campos son `required`, con su asterisco también en Acosta", () => {
    expect(campos.map((campo) => [campo.name, campo.required])).toEqual([
      ["ilustrativa", true],
      ["ilustrativaDetalle", true],
    ]);
  });

  it.each(campos.map((campo) => [campo.name, campo] as const))("%s vacío no se publica en perfumes (Acosta) y sí en decants", (_nombre, campo) => {
    for (const vacio of ["", null, undefined]) {
      expect(validar(campo, vacio, "perfumes")).toBe("validation:required");
      expect(validar(campo, vacio, "decants")).toBe(true);
    }
  });

  it.each(campos.map((campo) => [campo.name, campo] as const))("%s pasado de largo no se guarda en ningún molde", (_nombre, campo) => {
    const largo = "x".repeat((campo.maxLength ?? 0) + 1);

    expect(validar(campo, largo, "perfumes")).toBe("validation:shorterThanMax");
    expect(validar(campo, largo, "decants")).toBe("validation:shorterThanMax");
  });
});
